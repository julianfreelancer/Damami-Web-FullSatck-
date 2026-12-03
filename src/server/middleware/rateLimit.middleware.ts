import { env } from "../config/env";
import type { NextFunction, Request, RequestHandler, Response } from "../http/types";

interface LimiterOptions {
  windowMs: number;
  limit: number;
}

interface Bucket {
  count: number;
  resetAt: number;
}

/**
 * Small fixed-window, in-memory limiter (replaces express-rate-limit).
 * NOTE: state is per server instance. On multi-instance / serverless deployments use a
 * shared store (e.g. Upstash Redis) if you need strict global limits.
 */
const createLimiter = (name: string, { windowMs, limit }: LimiterOptions): RequestHandler => {
  const buckets = new Map<string, Bucket>();

  return (req: Request, res: Response, next: NextFunction) => {
    if (env.NODE_ENV === "test") return next();

    const now = Date.now();
    const key = `${name}:${req.ip || "unknown"}`;
    let bucket = buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
      // opportunistic cleanup so the map cannot grow forever
      if (buckets.size > 5_000) {
        for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
      }
    }

    bucket.count += 1;
    const remaining = Math.max(0, limit - bucket.count);
    res.setHeader("RateLimit-Limit", String(limit));
    res.setHeader("RateLimit-Remaining", String(remaining));
    res.setHeader("RateLimit-Reset", String(Math.ceil((bucket.resetAt - now) / 1000)));

    if (bucket.count > limit) {
      res.setHeader("Retry-After", String(Math.ceil((bucket.resetAt - now) / 1000)));
      res.status(429).json({
        success: false,
        message: "Too many requests. Please try again later.",
      });
      return;
    }
    next();
  };
};

export const authLimiter = createLimiter("auth", { windowMs: 15 * 60 * 1_000, limit: 100 });
export const sensitiveAuthLimiter = createLimiter("sensitive-auth", {
  windowMs: 15 * 60 * 1_000,
  limit: 50,
});
