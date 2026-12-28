import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { ZodTypeAny, z } from "zod";

export class HttpError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.details = details;
  }
}

/** Wrap an async route handler so rejected promises reach the error middleware. */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/** Validate a request payload against a zod schema, throwing a 400 on failure. */
export function parseBody<S extends ZodTypeAny>(schema: S, body: unknown): z.output<S> {
  const result = schema.safeParse(body);
  if (!result.success) {
    const first = result.error.issues[0];
    const path = first?.path?.join(".") ?? "";
    throw new HttpError(
      400,
      "הנתונים שנשלחו אינם תקינים",
      first ? { path, message: first.message } : undefined,
    );
  }
  return result.data;
}

/** Convert explicit `null` values in patch objects back to `undefined` (JSON cannot carry undefined). */
export function nullsToUndefined<T extends Record<string, unknown>>(patch: T): T {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(patch)) {
    if (value === null) continue;
    out[key] = value;
  }
  return out as T;
}

/** Very small in-memory rate limiter (per IP + bucket) for auth endpoints. */
export function createRateLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, { count: number; resetAt: number }>();
  return function rateLimit(key: string): void {
    const now = Date.now();
    const entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      if (hits.size > 5000) {
        for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
      }
      return;
    }
    entry.count += 1;
    if (entry.count > limit) {
      const seconds = Math.ceil((entry.resetAt - now) / 1000);
      throw new HttpError(429, `יותר מדי ניסיונות. נסי שוב בעוד ${seconds} שניות`);
    }
  };
}
