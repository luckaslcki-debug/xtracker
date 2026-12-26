import { fail, failFrom, currentUserId, json, sameOrigin, unauthorized } from "@/lib/api";
import { prisma } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { profileQuerySchema } from "@/lib/validation";
import { loadProfile, recordSnapshot } from "@/services/profile";

export const dynamic = "force-dynamic";
const MAX_FAVORITES = 50;

async function guard(req: Request) {
  if (!sameOrigin(req)) return { err: fail("INVALID", "Ungültige Herkunft.") };
  const userId = await currentUserId();
  if (!userId) return { err: unauthorized("Bitte zuerst anmelden.") };
  const rl = await rateLimit(`fav:${userId}`, 30, 60);
  if (!rl.ok) return { err: fail("RATE_LIMITED", "Zu viele Aktionen. Kurz warten.") };
  const parsed = profileQuerySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return { err: fail("INVALID", parsed.error.issues[0]?.message ?? "Ungültige Eingabe.") };
  return { userId, q: parsed.data };
}

export async function POST(req: Request) {
  const g = await guard(req);
  if ("err" in g) return g.err;
  try {
    const count = await prisma.favorite.count({ where: { userId: g.userId } });
    if (count >= MAX_FAVORITES) return fail("INVALID", `Maximal ${MAX_FAVORITES} Favoriten.`);
    const profile = await loadProfile(g.q.game, g.q.platform, g.q.name, { ip: clientIp(req.headers) });
    const player = await recordSnapshot(profile);
    await prisma.favorite.upsert({
      where: { userId_playerId: { userId: g.userId, playerId: player.id } },
      create: { userId: g.userId, playerId: player.id },
      update: {},
    });
    return json({ ok: true });
  } catch (e) {
    return failFrom(e);
  }
}

export async function DELETE(req: Request) {
  const g = await guard(req);
  if ("err" in g) return g.err;
  try {
    const profile = await loadProfile(g.q.game, g.q.platform, g.q.name, { ip: clientIp(req.headers) });
    const game = await prisma.game.findUnique({ where: { slug: profile.game } });
    if (game) {
      await prisma.favorite.deleteMany({
        where: { userId: g.userId, player: { gameId: game.id, platform: profile.platform, slugLower: profile.slug.toLowerCase() } },
      });
    }
    return json({ ok: true });
  } catch (e) {
    return failFrom(e);
  }
}
