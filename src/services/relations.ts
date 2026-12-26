import { prisma } from "@/lib/db";
import type { GameSlug, Platform } from "@/lib/types";
import { ensureGame } from "./profile";

export async function relationFlags(userId: string | null, game: GameSlug, platform: Platform, slug: string) {
  if (!userId) return { favorite: false, linked: false };
  try {
    const g = await ensureGame(game);
    const player = await prisma.player.findUnique({
      where: { gameId_platform_slugLower: { gameId: g.id, platform, slugLower: slug.toLowerCase() } },
      select: { id: true },
    });
    if (!player) return { favorite: false, linked: false };
    const [fav, link] = await Promise.all([
      prisma.favorite.findUnique({ where: { userId_playerId: { userId, playerId: player.id } }, select: { id: true } }),
      prisma.profileLink.findUnique({ where: { userId_gameId: { userId, gameId: g.id } }, select: { playerId: true } }),
    ]);
    return { favorite: !!fav, linked: link?.playerId === player.id };
  } catch {
    return { favorite: false, linked: false };
  }
}
