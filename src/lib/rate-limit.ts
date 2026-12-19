import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();
const limiters = new Map<string, Ratelimit>();

function getDistributedLimiter(limit: number, windowMs: number) {
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) return undefined;
  const limiterKey = `${limit}:${windowMs}`;
  let limiter = limiters.get(limiterKey);
  if (!limiter) {
    limiter = new Ratelimit({
      redis: Redis.fromEnv(),
      limiter: Ratelimit.slidingWindow(limit, `${Math.max(1, Math.ceil(windowMs / 1000))} s`),
      analytics: true,
      prefix: `crimson-trade:rate-limit:${limiterKey}`,
    });
    limiters.set(limiterKey, limiter);
  }
  return limiter;
}

export async function allowRequest(key: string, limit: number, windowMs: number, now = Date.now()): Promise<boolean> {
  const distributedLimiter = getDistributedLimiter(limit, windowMs);
  if (distributedLimiter) {
    const result = await distributedLimiter.limit(key);
    return result.success;
  }

  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
}
