import { fail, failFrom, json } from "@/lib/api";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { profileQuerySchema } from "@/lib/validation";
import { loadProfile } from "@/services/profile";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const ip = clientIp(req.headers);
  const rl = await rateLimit(`search:${ip}`, 20, 60);
  if (!rl.ok) {
    return fail("RATE_LIMITED", `Zu viele Suchanfragen. Bitte in ${rl.retryAfter}s erneut versuchen.`, {
      "Retry-After": String(rl.retryAfter),
    });
  }

  const sp = new URL(req.url).searchParams;
  const parsed = profileQuerySchema.safeParse({
    game: sp.get("game"),
    platform: sp.get("platform"),
    name: sp.get("name"),
  });
  if (!parsed.success) return fail("INVALID", parsed.error.issues[0]?.message ?? "Ungültige Eingabe.");

  try {
    const p = await loadProfile(parsed.data.game, parsed.data.platform, parsed.data.name, { ip });
    return json({ ok: true, url: `/profile/${p.game}/${p.platform}/${encodeURIComponent(p.slug)}` });
  } catch (e) {
    return failFrom(e);
  }
}
