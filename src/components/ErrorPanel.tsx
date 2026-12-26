import Link from "next/link";
import type { ErrorCode } from "@/lib/errors";

const COPY: Record<ErrorCode, { icon: string; title: string }> = {
  NOT_FOUND: { icon: "?", title: "Spieler nicht gefunden" },
  PRIVATE: { icon: "🔒", title: "Profil privat" },
  RATE_LIMITED: { icon: "⏱", title: "Kurze Pause" },
  UNAVAILABLE: { icon: "⚡", title: "Datenquelle nicht erreichbar" },
  NOT_CONFIGURED: { icon: "⚙", title: "Noch nicht eingerichtet" },
  INVALID: { icon: "!", title: "Ungültige Eingabe" },
};

export default function ErrorPanel({ code, message }: { code: ErrorCode; message: string }) {
  const c = COPY[code];
  return (
    <div className="card page-in mx-auto max-w-xl p-10 text-center">
      <div className="mx-auto mb-5 flex h-16 w-16 animate-float items-center justify-center rounded-2xl bg-gradient-to-br from-brand to-brand2 text-2xl text-white shadow-lg shadow-brand/30">
        {c.icon}
      </div>
      <h1 className="text-2xl font-bold">{c.title}</h1>
      <p className="mt-2 text-dim">{message}</p>
      <Link href="/" className="btn-primary mt-6">Zur Suche</Link>
    </div>
  );
}
