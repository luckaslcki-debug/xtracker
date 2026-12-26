import { fail, failFrom, currentUserId, json, sameOrigin, unauthorized } from "@/lib/api";
import { prisma } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { profileQuerySchema } from "@/lib/validation";
import { ensureGame, loadProfile, recordSnapshot } from "@/services/profile";

export const dynamic = "force-dynamic";

async function guard(req: Request) {
  if (!sameOrigin(req)) return { err: fail("INVALID", "Ungültige Herkunft.") };
  const userId = await currentUserId();
  if (!userId) return { err: unauthorized("Bitte zuerst anmelden.") };
  const rl = await rateLimit(`link:${userId}`, 20, 60);
  if (!rl.ok) return { err: fail("RATE_LIMITED", "Zu viele Aktionen. Kurz warten.") };
  const parsed = profileQuerySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return { err: fail("INVALID", parsed.error.issues[0]?.message ?? "Ungültige Eingabe.") };
  return { userId, q: parsed.data };
}

// A link is a self-declared "this is my profile". It is not verified against the game account.
export async function POST(req: Request) {
  const g = await guard(req);
  if ("err" in g) return g.err;
  try {
    const profile = await loadProfile(g.q.game, g.q.platform, g.q.name, { ip: clientIp(req.headers) });
    const player = await recordSnapshot(profile);
    const game = await ensureGame(profile.game);
    await prisma.profileLink.upsert({
      where: { userId_gameId: { userId: g.userId, gameId: game.id } },
      create: { userId: g.userId, gameId: game.id, playerId: player.id },
      update: { playerId: player.id },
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
    const game = await prisma.game.findUnique({ where: { slug: g.q.game } });
    if (game) await prisma.profileLink.deleteMany({ where: { userId: g.userId, gameId: game.id } });
    return json({ ok: true });
  } catch (e) {
    return failFrom(e);
  }
}
