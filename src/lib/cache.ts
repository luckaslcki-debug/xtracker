import { withRedis } from "./redis";

interface Entry {
  v: string;
  exp: number;
}
const MEM_MAX = 2000;
const mem = new Map<string, Entry>();

function memSweep(now: number) {
  if (mem.size <= MEM_MAX) return;
  for (const [k, e] of mem) if (e.exp <= now) mem.delete(k);
  while (mem.size > MEM_MAX) {
    const first = mem.keys().next().value;
    if (first === undefined) break;
    mem.delete(first);
  }
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const k = `xt:c:${key}`;
  const viaRedis = await withRedis((r) => r.get(k));
  let raw: string | null | undefined = viaRedis;
  if (raw === undefined) {
    const e = mem.get(k);
    raw = e && e.exp > Date.now() ? e.v : null;
  }
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function cacheSet(key: string, value: unknown, ttlSec: number): Promise<void> {
  const k = `xt:c:${key}`;
  const raw = JSON.stringify(value);
  const ok = await withRedis((r) => r.set(k, raw, "EX", ttlSec));
  if (ok === undefined) {
    const now = Date.now();
    mem.set(k, { v: raw, exp: now + ttlSec * 1000 });
    memSweep(now);
  }
}

export async function withCache<T>(key: string, ttlSec: number, fn: () => Promise<T>): Promise<T> {
  const hit = await cacheGet<T>(key);
  if (hit !== null) return hit;
  const val = await fn();
  await cacheSet(key, val, ttlSec);
  return val;
}
