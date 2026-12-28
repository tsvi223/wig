import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import type { Db } from "mongodb";
import { createRequireAuth } from "./auth";
import type { AppConfig } from "./config";
import { HttpError, asyncHandler } from "./http";
import { createAuthRouter } from "./routes/auth-routes";
import { createSalonRouter } from "./routes/salon-routes";
import { createTeamRouter } from "./routes/team-routes";

export interface CreateAppOptions {
  db: Db;
  config: AppConfig;
}

function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, "");
}

export function createApp({ db, config }: CreateAppOptions): express.Express {
  const app = express();
  app.disable("x-powered-by");

  const allowedOrigins = new Set(config.corsOrigins.map(normalizeOrigin));
  const allowAllOrigins = allowedOrigins.has("*");
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (allowAllOrigins || allowedOrigins.has(normalizeOrigin(origin))) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
      maxAge: 86400,
    }),
  );

  app.use(express.json({ limit: "1mb" }));

  app.get(
    "/api/health",
    asyncHandler(async (_req, res) => {
      await db.command({ ping: 1 });
      res.json({ ok: true, db: "up", time: new Date().toISOString() });
    }),
  );

  const requireAuth = createRequireAuth(db, config);
  app.use("/api/auth", createAuthRouter(db, config, requireAuth));
  app.use("/api/users", createTeamRouter(db, config, requireAuth));
  app.use("/api", createSalonRouter(db, requireAuth));

  app.use((_req, _res, next) => {
    next(new HttpError(404, "הנתיב המבוקש לא נמצא"));
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (res.headersSent) return;

    if (err instanceof HttpError) {
      res.status(err.status).json({
        error: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      });
      return;
    }

    // Body parser errors (invalid JSON or payload too large)
    if (typeof err === "object" && err !== null) {
      const e = err as { type?: string; status?: number; code?: number };
      if (e.type === "entity.parse.failed" || e.type === "entity.too.large") {
        res.status(400).json({ error: "גוף הבקשה אינו תקין" });
        return;
      }
      if (e.code === 11000) {
        res.status(409).json({ error: "הרשומה כבר קיימת" });
        return;
      }
    }

    console.error("[api] unhandled error:", err);
    res.status(500).json({ error: "שגיאת שרת פנימית" });
  });

  return app;
}
