import { timingSafeEqual } from "node:crypto";
import { fail, json, unauthorized } from "@/lib/api";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { loadProfile, recordSnapshot } from "@/services/profile";
import type { GameSlug, Platform } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const MAX_PLAYERS_PER_RUN = 200;
const SPACING_MS = 1100; // keeps us below ~55 upstream calls per minute

function authorised(req: Request): boolean {
  const secret = env().CRON_SECRET;
  if (!secret) return false;
  const given = req.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(req: Request) {
  if (!env().CRON_SECRET) return fail("NOT_CONFIGURED", "CRON_SECRET ist nicht gesetzt.");
  if (!authorised(req)) return unauthorized("Nicht autorisiert.");

  // oldest-snapshotted first, so a capped run rotates through everybody over several days
  const players = await prisma.player.findMany({
    where: { OR: [{ favorites: { some: {} } }, { links: { some: {} } }] },
    include: { game: true, snapshots: { orderBy: { day: "desc" }, take: 1, select: { day: true } } },
    take: 1000,
  });
  players.sort((a, b) => (a.snapshots[0]?.day.getTime() ?? 0) - (b.snapshots[0]?.day.getTime() ?? 0));

  let ok = 0;
  const failed: { player: string; reason: string }[] = [];
  for (const p of players.slice(0, MAX_PLAYERS_PER_RUN)) {
    try {
      const profile = await loadProfile(p.game.slug as GameSlug, p.platform as Platform, p.slug, { fresh: true });
      await recordSnapshot(profile);
      ok += 1;
    } catch (e) {
      failed.push({ player: `${p.game.slug}/${p.platform}/${p.slug}`, reason: e instanceof Error ? e.message : "unknown" });
    }
    await new Promise((r) => setTimeout(r, SPACING_MS));
  }
  return json({ ok: true, tracked: players.length, snapshotted: ok, failed });
}
