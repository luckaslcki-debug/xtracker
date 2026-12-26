import Redis from "ioredis";
import { env } from "./env";

const g = globalThis as unknown as { redis?: Redis | null; redisWarned?: boolean };

function warnOnce(msg: string) {
  if (!g.redisWarned) {
    g.redisWarned = true;
    console.warn(`[xtracker] ${msg}`);
  }
}

export function getRedis(): Redis | null {
  if (g.redis !== undefined) return g.redis;
  const url = env().REDIS_URL;
  if (!url) {
    warnOnce("REDIS_URL not set: using in-memory cache and rate limiting (single instance only)");
    g.redis = null;
    return null;
  }
  const client = new Redis(url, {
    maxRetriesPerRequest: 1,
    connectTimeout: 2000,
    retryStrategy: (times) => Math.min(times * 500, 5000),
  });
  client.on("error", () => warnOnce("Redis unreachable: falling back to in-memory cache"));
  g.redis = client;
  return client;
}

export async function withRedis<T>(fn: (r: Redis) => Promise<T>): Promise<T | undefined> {
  const r = getRedis();
  if (!r) return undefined;
  try {
    return await Promise.race([
      fn(r),
      new Promise<never>((_, rej) => setTimeout(() => rej(new Error("redis timeout")), 1500)),
    ]);
  } catch {
    return undefined;
  }
}
