import { compare, hash } from "bcryptjs";
import type { NextFunction, Request, RequestHandler, Response } from "express";
import { SignJWT, jwtVerify } from "jose";
import { ObjectId, type Db } from "mongodb";
import type { AppConfig } from "./config";
import type { SalonDoc, UserDoc, UserRole } from "./db";
import { HttpError } from "./http";

export interface AuthContext {
  userId: ObjectId;
  salonId: ObjectId;
  role: UserRole;
  name: string;
  email: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt?: string;
}

export interface PublicSalon {
  id: string;
  name: string;
}

export interface AuthResponse {
  token: string;
  user: PublicUser;
  salon: PublicSalon;
}

export const BCRYPT_ROUNDS = 11;

export function hashPassword(password: string): Promise<string> {
  return hash(password, BCRYPT_ROUNDS);
}

export function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  return compare(password, passwordHash);
}

export function toPublicUser(user: UserDoc): PublicUser {
  return {
    id: user._id.toHexString(),
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt?.toISOString?.(),
  };
}

export function toPublicSalon(salon: SalonDoc): PublicSalon {
  return { id: salon._id.toHexString(), name: salon.name };
}

function secretKey(secret: string): Uint8Array {
  return new TextEncoder().encode(secret);
}

export async function signAuthToken(
  user: UserDoc,
  salon: SalonDoc,
  config: AppConfig,
): Promise<string> {
  return new SignJWT({
    salonId: salon._id.toHexString(),
    role: user.role,
    email: user.email,
    name: user.name,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user._id.toHexString())
    .setIssuedAt()
    .setExpirationTime(config.jwtExpiresIn)
    .sign(secretKey(config.jwtSecret));
}

export async function buildAuthResponse(
  user: UserDoc,
  salon: SalonDoc,
  config: AppConfig,
): Promise<AuthResponse> {
  return {
    token: await signAuthToken(user, salon, config),
    user: toPublicUser(user),
    salon: toPublicSalon(salon),
  };
}

export function createRequireAuth(db: Db, config: AppConfig): RequestHandler {
  const key = secretKey(config.jwtSecret);
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const header = req.headers.authorization;
      if (!header || !header.startsWith("Bearer ")) {
        throw new HttpError(401, "נדרשת התחברות");
      }
      const token = header.slice("Bearer ".length).trim();
      if (!token) throw new HttpError(401, "נדרשת התחברות");

      let subject: string | undefined;
      try {
        const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
        subject = typeof payload.sub === "string" ? payload.sub : undefined;
      } catch {
        throw new HttpError(401, "פג תוקף ההתחברות — יש להתחבר מחדש");
      }
      if (!subject || !ObjectId.isValid(subject)) {
        throw new HttpError(401, "פג תוקף ההתחברות — יש להתחבר מחדש");
      }

      const user = await db.collection<UserDoc>("users").findOne({ _id: new ObjectId(subject) });
      if (!user) {
        throw new HttpError(401, "המשתמש אינו קיים או שהוסר");
      }
      req.auth = {
        userId: user._id,
        salonId: user.salonId,
        role: user.role,
        name: user.name,
        email: user.email,
      };
      next();
    } catch (err) {
      next(err);
    }
  };
}

export function requireAuth(req: Request): AuthContext {
  if (!req.auth) throw new HttpError(401, "נדרשת התחברות");
  return req.auth;
}

export function requireOwner(req: Request): AuthContext {
  const auth = requireAuth(req);
  if (auth.role !== "owner") {
    throw new HttpError(403, "אין הרשאה — הפעולה זמינה לבעלת הסלון בלבד");
  }
  return auth;
}
