import { prisma } from "@/lib/db";
import { cacheGet, cacheSet } from "@/lib/cache";
import { ProviderError, type ErrorCode } from "@/lib/errors";
import { GAMES } from "@/lib/games";
import { getProvider } from "@/lib/providers";
import { rateLimit } from "@/lib/ratelimit";
import type { GameSlug, HistoryPoint, Platform, PlayerProfile } from "@/lib/types";

const PROFILE_TTL = 300; // 5 minutes
const NEGATIVE_TTL = 60;
const HISTORY_DAYS = 30;

type CacheEntry = { ok: true; profile: PlayerProfile } | { ok: false; code: ErrorCode; message: string };

export function utcDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export async function ensureGame(slug: GameSlug) {
  return prisma.game.upsert({ where: { slug }, create: { slug, name: GAMES[slug].name }, update: {} });
}

export async function loadProfile(
  game: GameSlug,
  platform: Platform,
  name: string,
  opts: { ip?: string; fresh?: boolean } = {},
): Promise<PlayerProfile> {
  const key = `profile:${game}:${platform}:${name.toLowerCase()}`;
  if (!opts.fresh) {
    const hit = await cacheGet<CacheEntry>(key);
    if (hit) {
      if (hit.ok) return hit.profile;
      throw new ProviderError(hit.code, hit.message);
    }
  }

  if (opts.ip) {
    const perIp = await rateLimit(`up:ip:${opts.ip}`, 30, 60);
    if (!perIp.ok) throw new ProviderError("RATE_LIMITED", `Zu viele Anfragen. Bitte in ${perIp.retryAfter}s erneut versuchen.`);
  }
  const global = await rateLimit(`up:${game}`, GAMES[game].upstreamPerMinute, 60);
  if (!global.ok) throw new ProviderError("RATE_LIMITED", "Die Datenquelle ist gerade ausgelastet. Gleich nochmal versuchen.");

  try {
    const profile = await getProvider(game).getProfile(name, platform);
    await cacheSet(key, { ok: true, profile } satisfies CacheEntry, PROFILE_TTL);
    return profile;
  } catch (e) {
    if (e instanceof ProviderError && (e.code === "NOT_FOUND" || e.code === "PRIVATE")) {
      await cacheSet(key, { ok: false, code: e.code, message: e.message } satisfies CacheEntry, NEGATIVE_TTL);
    }
    throw e;
  }
}

export async function recordSnapshot(profile: PlayerProfile) {
  const g = await ensureGame(profile.game);
  const slugLower = profile.slug.toLowerCase();
  const player = await prisma.player.upsert({
    where: { gameId_platform_slugLower: { gameId: g.id, platform: profile.platform, slugLower } },
    create: {
      gameId: g.id, platform: profile.platform, slug: profile.slug, slugLower, name: profile.name,
      region: profile.region, avatarUrl: profile.avatarUrl,
    },
    update: { name: profile.name, region: profile.region, avatarUrl: profile.avatarUrl, lastSeenAt: new Date() },
  });
  const data = {
    kd: profile.overview.kd,
    winRate: profile.overview.winRate,
    wins: profile.overview.wins === null ? null : Math.round(profile.overview.wins),
    matches: profile.overview.matches === null ? null : Math.round(profile.overview.matches),
    kills: profile.overview.kills === null ? null : Math.round(profile.overview.kills),
    rankScore: profile.rankScore,
    rankLabel: profile.rankLabel,
  };
  await prisma.statSnapshot.upsert({
    where: { playerId_day: { playerId: player.id, day: utcDay(new Date()) } },
    create: { playerId: player.id, day: utcDay(new Date()), ...data },
    update: data,
  });
  return player;
}

export async function loadHistory(profile: PlayerProfile, playerId: string | null): Promise<HistoryPoint[]> {
  try {
    const fromProvider = await getProvider(profile.game).getHistory(profile.slug, profile.platform, HISTORY_DAYS);
    if (fromProvider.length >= 2) return fromProvider;
  } catch {
    /* fall through to our own snapshots */
  }
  if (!playerId) return [];
  try {
    const since = utcDay(new Date(Date.now() - HISTORY_DAYS * 86_400_000));
    const rows = await prisma.statSnapshot.findMany({
      where: { playerId, day: { gte: since } },
      orderBy: { day: "asc" },
    });
    return rows.map((r) => ({ day: r.day.toISOString().slice(0, 10), kd: r.kd, wins: r.wins, rank: r.rankScore }));
  } catch {
    return [];
  }
}
