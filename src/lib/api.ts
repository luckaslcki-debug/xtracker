import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "./auth";
import { HTTP_STATUS, ProviderError } from "./errors";

export function json(data: unknown, status = 200, headers?: Record<string, string>) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

export function fail(code: keyof typeof HTTP_STATUS, message: string, headers?: Record<string, string>) {
  return json({ ok: false, code, message }, HTTP_STATUS[code], headers);
}

export function failFrom(e: unknown) {
  if (e instanceof ProviderError) return fail(e.code, e.message);
  console.error("[xtracker] unhandled", e);
  return fail("UNAVAILABLE", "Unerwarteter Fehler.");
}

export function unauthorized(message = "Nicht angemeldet.") {
  return json({ ok: false, code: "UNAUTHORIZED", message }, 401, { "WWW-Authenticate": "Bearer" });
}

/** Mutating requests must come from our own origin (CSRF guard on top of SameSite cookies). */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function currentUserId(): Promise<string | null> {
  const s = await getServerSession(authOptions);
  return s?.user?.id ?? null;
}
