import { Router, type RequestHandler } from "express";
import { ObjectId, type Db } from "mongodb";
import { hashPassword, requireOwner, toPublicUser } from "../auth";
import type { AppConfig } from "../config";
import type { UserDoc } from "../db";
import { HttpError, asyncHandler, parseBody } from "../http";
import { createUserSchema } from "../schemas";

export function createTeamRouter(db: Db, _config: AppConfig, requireAuth: RequestHandler): Router {
  const router = Router();
  const users = db.collection<UserDoc>("users");

  router.use(requireAuth);

  router.get(
    "/",
    asyncHandler(async (req, res) => {
      const auth = requireOwner(req);
      const docs = await users.find({ salonId: auth.salonId }).sort({ createdAt: 1 }).toArray();
      res.json({ users: docs.map(toPublicUser) });
    }),
  );

  router.post(
    "/",
    asyncHandler(async (req, res) => {
      const auth = requireOwner(req);
      const { name, email, password, role } = parseBody(createUserSchema, req.body);
      if (await users.findOne({ email })) {
        throw new HttpError(409, "כתובת האימייל כבר רשומה במערכת");
      }
      const user: UserDoc = {
        _id: new ObjectId(),
        salonId: auth.salonId,
        email,
        passwordHash: await hashPassword(password),
        name,
        role,
        createdAt: new Date(),
      };
      try {
        await users.insertOne(user);
      } catch (err) {
        if (typeof err === "object" && err !== null && (err as { code?: number }).code === 11000) {
          throw new HttpError(409, "כתובת האימייל כבר רשומה במערכת");
        }
        throw err;
      }
      res.status(201).json({ user: toPublicUser(user) });
    }),
  );

  router.delete(
    "/:id",
    asyncHandler(async (req, res) => {
      const auth = requireOwner(req);
      const id = String(req.params.id);
      if (!ObjectId.isValid(id)) throw new HttpError(404, "המשתמש לא נמצא");
      const targetId = new ObjectId(id);
      if (targetId.equals(auth.userId)) {
        throw new HttpError(400, "לא ניתן להסיר את החשבון שאיתו התחברת");
      }
      const result = await users.deleteOne({ _id: targetId, salonId: auth.salonId });
      if (result.deletedCount === 0) throw new HttpError(404, "המשתמש לא נמצא");
      res.json({ ok: true });
    }),
  );

  return router;
}
