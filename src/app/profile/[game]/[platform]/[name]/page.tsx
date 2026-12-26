import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import ActionButton from "@/components/ActionButton";
import ErrorPanel from "@/components/ErrorPanel";
import HistoryChart from "@/components/HistoryChart";
import Reveal from "@/components/Reveal";
import StatCard from "@/components/StatCard";
import StatTableView from "@/components/StatTableView";
import { authOptions } from "@/lib/auth";
import { ProviderError } from "@/lib/errors";
import { fmtHours, fmtInt, fmtKd, fmtPct } from "@/lib/format";
import { GAMES, PLATFORM_LABEL, REGION_LABEL } from "@/lib/games";
import { clientIp } from "@/lib/ratelimit";
import type { PlayerProfile } from "@/lib/types";
import { loadHistory, loadProfile, recordSnapshot } from "@/services/profile";
import { relationFlags } from "@/services/relations";
import { parseParams } from "./params";

export const dynamic = "force-dynamic";
type Props = { params: { game: string; platform: string; name: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const q = parseParams(params);
  if (!q.success) return { title: "Spieler nicht gefunden", robots: { index: false } };
  try {
    const p = await loadProfile(q.data.game, q.data.platform, q.data.name);
    const kd = p.overview.kd === null ? "" : `K/D ${fmtKd(p.overview.kd)} · `;
    const description = `${kd}${p.rankLabel ? `${p.rankLabel} · ` : ""}${GAMES[p.game].name} Stats von ${p.name} auf ${PLATFORM_LABEL[p.platform]}.`;
    const title = `${p.name} – ${GAMES[p.game].name} Stats`;
    return {
      title,
      description,
      alternates: { canonical: `/profile/${p.game}/${p.platform}/${encodeURIComponent(p.slug)}` },
      openGraph: { title, description, type: "profile" },
      twitter: { card: "summary_large_image", title, description },
      robots: p.isMock ? { index: false } : undefined,
    };
  } catch {
    return { title: "Profil nicht verfügbar", robots: { index: false } };
  }
}

export default async function ProfilePage({ params }: Props) {
  const q = parseParams(params);
  if (!q.success) notFound();

  let profile: PlayerProfile;
  try {
    profile = await loadProfile(q.data.game, q.data.platform, q.data.name, { ip: clientIp(headers()) });
  } catch (e) {
    if (e instanceof ProviderError) {
      if (e.code === "NOT_FOUND") notFound();
      return <ErrorPanel code={e.code} message={e.message} />;
    }
    throw e;
  }

  const player = await recordSnapshot(profile).catch((e) => {
    console.error("[xtracker] snapshot failed", e);
    return null;
  });
  const [history, session] = await Promise.all([loadHistory(profile, player?.id ?? null), getServerSession(authOptions)]);
  const flags = await relationFlags(session?.user?.id ?? null, profile.game, profile.platform, profile.slug);

  const game = GAMES[profile.game];
  const o = profile.overview;
  const body = { game: profile.game, platform: profile.platform, name: profile.slug };

  const cards: { label: string; text: string; value: number | null; decimals?: number; suffix?: string; hint?: string }[] = [
    { label: "K/D", text: fmtKd(o.kd), value: o.kd, decimals: 2 },
    ...(o.winRate !== null ? [{ label: "Win-Rate", text: fmtPct(o.winRate), value: o.winRate, decimals: 1, suffix: " %" }] : []),
    ...(o.matches !== null ? [{ label: profile.game === "r6" ? "Runden" : "Matches", text: fmtInt(o.matches), value: o.matches }] : []),
    { label: "Spielzeit", text: fmtHours(o.minutesPlayed), value: o.minutesPlayed === null ? null : o.minutesPlayed / 60, suffix: " h" },
    ...(profile.rankLabel ? [{ label: profile.game === "fortnite" ? "Level" : "Rang", text: profile.rankLabel, value: null, hint: profile.game === "r6" && profile.rankScore !== null ? `${fmtInt(profile.rankScore)} MMR` : undefined }] : []),
    ...(o.wins !== null ? [{ label: "Siege", text: fmtInt(o.wins), value: o.wins }] : []),
    ...(o.kills !== null ? [{ label: "Kills", text: fmtInt(o.kills), value: o.kills }] : []),
    ...(o.deaths !== null && profile.game === "rust" ? [{ label: "Deaths", text: fmtInt(o.deaths), value: o.deaths }] : []),
    ...(o.headshotRate !== null ? [{ label: "Headshot-Rate", text: fmtPct(o.headshotRate), value: o.headshotRate, decimals: 1, suffix: " %", hint: "Kopftreffer / Spielertreffer" }] : []),
  ];

  return (
    <div className="page-in space-y-8">
      {profile.isMock && (
        <div className="rounded-xl border border-brand/40 bg-brand/10 px-4 py-2.5 text-sm">
          Demo-Daten: Für Rainbow Six Siege ist noch keine echte Datenquelle angebunden.
        </div>
      )}

      <section className="card relative overflow-hidden p-5 sm:p-6">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full opacity-30 blur-3xl" style={{ background: game.hue }} />
        <div className="relative flex flex-wrap items-center gap-5">
          {profile.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.avatarUrl} alt="" width={84} height={84} referrerPolicy="no-referrer" className="h-[84px] w-[84px] animate-pop-in rounded-2xl border border-line object-cover" />
          ) : (
            <div className="flex h-[84px] w-[84px] animate-pop-in items-center justify-center rounded-2xl text-2xl font-bold text-white" style={{ background: `linear-gradient(135deg, ${game.hue}, rgb(var(--brand2)))` }}>
              {profile.name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex flex-wrap gap-2">
              <span className="chip">{game.name}</span>
              <span className="chip">{PLATFORM_LABEL[profile.platform]}</span>
              {profile.region && <span className="chip">{REGION_LABEL[profile.region]}</span>}
            </div>
            <h1 className="truncate text-3xl font-extrabold tracking-tight">{profile.name}</h1>
            <p className="mt-1 text-xs text-dim">Quelle: {profile.source} · Stand {new Date(profile.fetchedAt).toLocaleString("de-DE")}</p>
          </div>
          <div className="flex flex-wrap items-start gap-2">
            {session?.user ? (
              <>
                <ActionButton endpoint="/api/favorites" method={flags.favorite ? "DELETE" : "POST"} body={body} label={flags.favorite ? "★ Favorit" : "☆ Favorit"} variant={flags.favorite ? "primary" : "ghost"} />
                <ActionButton endpoint="/api/links" method={flags.linked ? "DELETE" : "POST"} body={body} label={flags.linked ? "Mein Profil ✓" : "Als mein Profil"} variant={flags.linked ? "primary" : "ghost"} />
              </>
            ) : (
              <a href="/login" className="btn-ghost">Anmelden für Favoriten</a>
            )}
            <a href={`/compare?g=${profile.game}&ap=${profile.platform}&an=${encodeURIComponent(profile.slug)}`} className="btn-ghost">Vergleichen</a>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {cards.map((c, i) => <StatCard key={c.label} {...c} delay={(i % 4) * 90} />)}
      </section>

      {profile.highlights.length > 0 && (
        <Reveal>
          <div className="flex flex-wrap gap-3">
            {profile.highlights.map((h) => (
              <div key={h.label} className="chip !px-4 !py-1.5 text-sm">
                <span className="mr-2 text-dim">{h.label}</span><span className="font-semibold text-ink">{h.value}</span>
              </div>
            ))}
          </div>
        </Reveal>
      )}

      <section>
        <Reveal><h2 className="mb-3 text-lg font-semibold">Verlauf, letzte 30 Tage</h2></Reveal>
        <div className="grid gap-4 md:grid-cols-3">
          <Reveal delay={0}><HistoryChart title="K/D" data={history} dataKey="kd" color="rgb(255 122 48)" /></Reveal>
          <Reveal delay={100}><HistoryChart title={profile.game === "r6" ? "Siege (Runden)" : "Siege"} data={history} dataKey="wins" color="rgb(255 45 117)" /></Reveal>
          <Reveal delay={200}><HistoryChart title={profile.game === "r6" ? "MMR" : profile.game === "fortnite" ? "Level" : "Rang"} data={history} dataKey="rank" color="rgb(124 92 255)" /></Reveal>
        </div>
      </section>

      <section className="space-y-4">
        {profile.tables.map((t) => <StatTableView key={t.id} table={t} collapsed={t.id === "raw"} />)}
      </section>
    </div>
  );
}
