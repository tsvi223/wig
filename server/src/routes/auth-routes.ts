import { Router, type RequestHandler } from "express";
import { ObjectId, type Db } from "mongodb";
import {
  buildAuthResponse,
  hashPassword,
  requireAuth as authContext,
  toPublicSalon,
  toPublicUser,
  verifyPassword,
} from "../auth";
import type { AppConfig } from "../config";
import type { SalonDoc, UserDoc } from "../db";
import { HttpError, asyncHandler, createRateLimiter, parseBody } from "../http";
import { loginSchema, registerSchema } from "../schemas";
import { writeInitialState } from "../state-service";
import { createSeedState } from "../../../src/data/seed";

function isDuplicateKeyError(err: unknown): boolean {
  return typeof err === "object" && err !== null && "code" in err && (err as { code?: number }).code === 11000;
}

export function createAuthRouter(db: Db, config: AppConfig, requireAuth: RequestHandler): Router {
  const router = Router();
  const rateLimit = createRateLimiter(40, 10 * 60 * 1000);

  router.post(
    "/register",
    asyncHandler(async (req, res) => {
      rateLimit(`register:${req.ip ?? "unknown"}`);
      const { name, salonName, email, password } = parseBody(registerSchema, req.body);
      const users = db.collection<UserDoc>("users");
      const salons = db.collection<SalonDoc>("salons");

      if (await users.findOne({ email })) {
        throw new HttpError(409, "כתובת האימייל כבר רשומה — אפשר להתחבר איתה");
      }

      const now = new Date();
      const salonId = new ObjectId();
      const userId = new ObjectId();
      const passwordHash = await hashPassword(password);

      const salon: SalonDoc = {
        _id: salonId,
        name: salonName,
        ownerId: userId,
        rev: 0,
        createdAt: now,
        updatedAt: now,
      };
      const user: UserDoc = {
        _id: userId,
        salonId,
        email,
        passwordHash,
        name,
        role: "owner",
        createdAt: now,
      };

      try {
        await users.insertOne(user);
      } catch (err) {
        if (isDuplicateKeyError(err)) {
          throw new HttpError(409, "כתובת האימייל כבר רשומה — אפשר להתחבר איתה");
        }
        throw err;
      }

      try {
        await salons.insertOne(salon);
        await writeInitialState(db, salonId, createSeedState());
      } catch (err) {
        // Do not leave a half-created account behind.
        await salons.deleteOne({ _id: salonId }).catch(() => undefined);
        await users.deleteOne({ _id: userId }).catch(() => undefined);
        throw err;
      }

      res.status(201).json(await buildAuthResponse(user, salon, config));
    }),
  );

  router.post(
    "/login",
    asyncHandler(async (req, res) => {
      rateLimit(`login:${req.ip ?? "unknown"}`);
      const { email, password } = parseBody(loginSchema, req.body);
      const user = await db.collection<UserDoc>("users").findOne({ email });
      if (!user) throw new HttpError(401, "כתובת האימייל או הסיסמה שגויים");
      const valid = await verifyPassword(password, user.passwordHash);
      if (!valid) throw new HttpError(401, "כתובת האימייל או הסיסמה שגויים");
      const salon = await db.collection<SalonDoc>("salons").findOne({ _id: user.salonId });
      if (!salon) throw new HttpError(401, "הסלון המשויך לחשבון אינו זמין");
      res.json(await buildAuthResponse(user, salon, config));
    }),
  );

  router.get(
    "/me",
    requireAuth,
    asyncHandler(async (req, res) => {
      const auth = authContext(req);
      const [user, salon] = await Promise.all([
        db.collection<UserDoc>("users").findOne({ _id: auth.userId }),
        db.collection<SalonDoc>("salons").findOne({ _id: auth.salonId }),
      ]);
      if (!user || !salon) throw new HttpError(401, "החשבון אינו זמין");
      res.json({ user: toPublicUser(user), salon: toPublicSalon(salon) });
    }),
  );

  return router;
}
