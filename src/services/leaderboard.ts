import { prisma } from "@/lib/db";
import { withCache } from "@/lib/cache";
import { getProvider } from "@/lib/providers";
import type { GameSlug, LeaderboardEntry, LeaderboardQuery, Platform, Region } from "@/lib/types";
import { ensureGame } from "./profile";

const LIMIT = 100;

export interface LeaderboardResult {
  entries: LeaderboardEntry[];
  origin: "provider" | "tracked";
  isMock: boolean;
}

async function fromDb(game: GameSlug, q: LeaderboardQuery): Promise<LeaderboardEntry[]> {
  const g = await ensureGame(game);
  const players = await prisma.player.findMany({
    where: {
      gameId: g.id,
      ...(q.platform === "ALL" ? {} : { platform: q.platform }),
      ...(q.region === "ALL" ? {} : { region: q.region }),
    },
    include: { snapshots: { orderBy: { day: "desc" }, take: 1 } },
    take: 2000,
  });
  const metric = (s: { wins: number | null; kills: number | null; rankScore: number | null }): number | null =>
    game === "fortnite" ? s.wins : game === "rust" ? s.kills : s.rankScore;
  return players
    .flatMap((p) => {
      const s = p.snapshots[0];
      if (!s) return [];
      return [{
        name: p.name, slug: p.slug, platform: p.platform as Platform, region: (p.region as Region | null) ?? null,
        kd: s.kd, winRate: s.winRate, score: metric(s),
      }];
    })
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1))
    .slice(0, LIMIT)
    .map((e, i) => ({ ...e, rank: i + 1 }));
}

export async function getLeaderboard(game: GameSlug, q: Omit<LeaderboardQuery, "limit">): Promise<LeaderboardResult> {
  const query: LeaderboardQuery = { ...q, limit: LIMIT };
  return withCache(`lb:${game}:${q.region}:${q.platform}`, 300, async () => {
    const provider = getProvider(game);
    const viaProvider = await provider.getLeaderboard(query);
    if (viaProvider) return { entries: viaProvider, origin: "provider" as const, isMock: provider.isMock };
    return { entries: await fromDb(game, query), origin: "tracked" as const, isMock: false };
  });
}
