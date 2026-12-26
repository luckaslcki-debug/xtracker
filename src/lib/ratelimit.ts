import { withRedis } from "./redis";

const mem = new Map<string, { n: number; exp: number }>();

export interface RateResult {
  ok: boolean;
  remaining: number;
  retryAfter: number;
}

export async function rateLimit(key: string, limit: number, windowSec: number): Promise<RateResult> {
  const k = `xt:rl:${key}`;
  const viaRedis = await withRedis(async (r) => {
    const n = await r.incr(k);
    let ttl = await r.ttl(k);
    if (ttl < 0) {
      await r.expire(k, windowSec);
      ttl = windowSec;
    }
    return { n, ttl };
  });
  let n: number;
  let ttl: number;
  if (viaRedis) {
    n = viaRedis.n;
    ttl = viaRedis.ttl;
  } else {
    const now = Date.now();
    let e = mem.get(k);
    if (!e || e.exp <= now) {
      e = { n: 0, exp: now + windowSec * 1000 };
      mem.set(k, e);
    }
    e.n += 1;
    n = e.n;
    ttl = Math.max(1, Math.ceil((e.exp - now) / 1000));
    if (mem.size > 5000) for (const [mk, me] of mem) if (me.exp <= now) mem.delete(mk);
  }
  return { ok: n <= limit, remaining: Math.max(0, limit - n), retryAfter: ttl };
}

export function clientIp(h: Headers): string {
  const fwd = h.get("x-forwarded-for");
  const first = fwd ? fwd.split(",")[0]?.trim() : undefined;
  return first || h.get("x-real-ip") || "unknown";
}
