import type { Metadata } from "next";
import { headers } from "next/headers";
import ErrorPanel from "@/components/ErrorPanel";
import Reveal from "@/components/Reveal";
import { ProviderError } from "@/lib/errors";
import { fmtHours, fmtInt, fmtKd, fmtPct } from "@/lib/format";
import { GAME_LIST, GAMES, PLATFORM_LABEL } from "@/lib/games";
import { clientIp } from "@/lib/ratelimit";
import type { PlayerProfile } from "@/lib/types";
import { GAME_SLUGS, one, profileQuerySchema } from "@/lib/validation";
import { loadProfile } from "@/services/profile";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Spieler vergleichen" };
type Props = { searchParams: Record<string, string | string[] | undefined> };

type Side = { ok: true; profile: PlayerProfile } | { ok: false; code: ProviderError["code"]; message: string } | null;

async function side(game: string, platform: string, name: string, ip: string): Promise<Side> {
  if (!name.trim()) return null;
  const p = game === "rust" ? "pc" : platform;
  const q = profileQuerySchema.safeParse({ game, platform: p, name });
  if (!q.success) return { ok: false, code: "INVALID", message: q.error.issues[0]?.message ?? "Ungültige Eingabe." };
  try {
    return { ok: true, profile: await loadProfile(q.data.game, q.data.platform, q.data.name, { ip }) };
  } catch (e) {
    if (e instanceof ProviderError) return { ok: false, code: e.code, message: e.message };
    throw e;
  }
}

interface Metric {
  label: string;
  get: (p: PlayerProfile) => number | null;
  fmt: (v: number | null) => string;
}

const METRICS: Metric[] = [
  { label: "K/D", get: (p) => p.overview.kd, fmt: fmtKd },
  { label: "Win-Rate", get: (p) => p.overview.winRate, fmt: fmtPct },
  { label: "Matches / Runden", get: (p) => p.overview.matches, fmt: fmtInt },
  { label: "Siege", get: (p) => p.overview.wins, fmt: fmtInt },
  { label: "Kills", get: (p) => p.overview.kills, fmt: fmtInt },
  { label: "Spielzeit", get: (p) => p.overview.minutesPlayed, fmt: fmtHours },
  { label: "Headshot-Rate", get: (p) => p.overview.headshotRate, fmt: fmtPct },
  { label: "Rang-Wert (MMR / Level)", get: (p) => p.rankScore, fmt: fmtInt },
];

export default async function ComparePage({ searchParams }: Props) {
  const g = GAME_SLUGS.includes(one(searchParams.g) as never) ? one(searchParams.g) : "fortnite";
  const ap = one(searchParams.ap) || "pc";
  const bp = one(searchParams.bp) || "pc";
  const an = one(searchParams.an);
  const bn = one(searchParams.bn);
  const ip = clientIp(headers());
  const [a, b] = await Promise.all([side(g, ap, an, ip), side(g, bp, bn, ip)]);
  const info = GAMES[g as keyof typeof GAMES];

  return (
    <div className="page-in space-y-8">
      <h1 className="text-3xl font-extrabold tracking-tight">Spieler <span className="grad-text">vergleichen</span></h1>

      <form method="get" className="card grid gap-4 p-5 md:grid-cols-[1fr_1.2fr_1.2fr_auto] md:items-end">
        <div>
          <label className="label" htmlFor="g">Spiel</label>
          <select id="g" name="g" defaultValue={g} className="input">
            {GAME_LIST.map((x) => <option key={x.slug} value={x.slug}>{x.name}</option>)}
          </select>
        </div>
        {([["a", an, ap], ["b", bn, bp]] as const).map(([k, name, plat]) => (
          <div key={k} className="grid grid-cols-[auto_1fr] gap-2">
            <div>
              <label className="label" htmlFor={`${k}p`}>Plattform {k.toUpperCase()}</label>
              <select id={`${k}p`} name={`${k}p`} defaultValue={plat} className="input">
                {Object.entries(PLATFORM_LABEL).map(([id, l]) => <option key={id} value={id}>{l}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor={`${k}n`}>Spieler {k.toUpperCase()}</label>
              <input id={`${k}n`} name={`${k}n`} defaultValue={name} maxLength={64} className="input" placeholder={g === "rust" ? "SteamID64 / Vanity" : "Name"} />
            </div>
          </div>
        ))}
        <button className="btn-primary">Vergleichen</button>
      </form>
      <p className="-mt-4 text-xs text-dim">Rust gibt es nur für PC, die Plattformauswahl wird dort ignoriert.</p>

      {!a && !b && <p className="text-center text-dim">Gib zwei Spieler ein, um sie nebeneinander zu sehen.</p>}

      {(a || b) && (
        <div className="grid gap-5 md:grid-cols-2">
          {[a, b].map((s, i) =>
            !s ? (
              <div key={i} className="card p-8 text-center text-dim">Kein Spieler gewählt.</div>
            ) : !s.ok ? (
              <ErrorPanel key={i} code={s.code} message={s.message} />
            ) : (
              <Reveal key={i} delay={i * 120}>
                <div className="card p-6 text-center">
                  <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand to-brand2 text-xl font-bold text-white">
                    {s.profile.name.slice(0, 2).toUpperCase()}
                  </div>
                  <h2 className="truncate text-xl font-bold">{s.profile.name}</h2>
                  <p className="text-xs text-dim">{info?.name} · {PLATFORM_LABEL[s.profile.platform]}{s.profile.rankLabel ? ` · ${s.profile.rankLabel}` : ""}</p>
                </div>
              </Reveal>
            ),
          )}
        </div>
      )}

      {a?.ok && b?.ok && (
        <Reveal>
          <div className="card overflow-hidden">
            {METRICS.map((m) => {
              const va = m.get(a.profile);
              const vb = m.get(b.profile);
              if (va === null && vb === null) return null;
              const win = va !== null && vb !== null && va !== vb ? (va > vb ? 0 : 1) : -1;
              const total = (va ?? 0) + (vb ?? 0);
              const shareA = total > 0 ? ((va ?? 0) / total) * 100 : 50;
              return (
                <div key={m.label} className="border-b border-line/50 px-5 py-4 last:border-0">
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-sm">
                    <span className={`text-right text-lg font-bold tabular-nums ${win === 0 ? "text-brand" : ""}`}>{m.fmt(va)}</span>
                    <span className="text-xs uppercase tracking-wider text-dim">{m.label}</span>
                    <span className={`text-lg font-bold tabular-nums ${win === 1 ? "text-brand" : ""}`}>{m.fmt(vb)}</span>
                  </div>
                  <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-line/60">
                    <div className="tick-bar animate-bar-grow bg-gradient-to-r from-brand to-brand2" style={{ width: `${shareA}%` }} />
                    <div className="tick-bar flex-1 animate-bar-grow bg-[#7c5cff]/70" />
                  </div>
                </div>
              );
            })}
          </div>
        </Reveal>
      )}
    </div>
  );
}
