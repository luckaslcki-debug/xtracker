import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { fail, json, sameOrigin } from "@/lib/api";
import { prisma } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { registerSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("INVALID", "Ungültige Herkunft.");
  const rl = await rateLimit(`register:${clientIp(req.headers)}`, 5, 3600);
  if (!rl.ok) return fail("RATE_LIMITED", "Zu viele Registrierungen. Bitte später erneut versuchen.", { "Retry-After": String(rl.retryAfter) });

  const body = await req.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) return fail("INVALID", parsed.error.issues[0]?.message ?? "Ungültige Eingabe.");

  const exists = await prisma.user.findUnique({ where: { email: parsed.data.email }, select: { id: true } });
  if (exists) return fail("INVALID", "Diese E-Mail ist bereits registriert.");

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  try {
    const user = await prisma.user.create({
      data: { email: parsed.data.email, name: parsed.data.name || null, passwordHash },
      select: { id: true },
    });
    return json({ ok: true, id: user.id }, 201);
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return fail("INVALID", "Diese E-Mail ist bereits registriert.");
    }
    console.error("[xtracker] register failed", e);
    return fail("UNAVAILABLE", "Registrierung fehlgeschlagen.");
  }
}
