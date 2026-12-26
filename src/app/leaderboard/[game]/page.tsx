import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Reveal from "@/components/Reveal";
import { fmtInt, fmtKd, fmtPct } from "@/lib/format";
import { GAMES, PLATFORM_LABEL, REGIONS, REGION_LABEL } from "@/lib/games";
import { leaderboardQuerySchema, one } from "@/lib/validation";
import { getLeaderboard } from "@/services/leaderboard";

export const dynamic = "force-dynamic";
type Props = { params: { game: string }; searchParams: Record<string, string | string[] | undefined> };

export function generateMetadata({ params }: Props): Metadata {
  const g = GAMES[params.game as keyof typeof GAMES];
  return g ? { title: `${g.name} Rangliste`, description: `Top 100 in ${g.name}, filterbar nach Region und Plattform.` } : { title: "Rangliste" };
}

export default async function LeaderboardPage({ params, searchParams }: Props) {
  const q = leaderboardQuerySchema.safeParse({
    game: params.game,
    region: one(searchParams.region) || undefined,
    platform: one(searchParams.platform) || undefined,
  });
  if (!q.success) notFound();
  const game = GAMES[q.data.game];
  const lb = await getLeaderboard(q.data.game, { region: q.data.region, platform: q.data.platform });

  return (
    <div className="page-in space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">{game.name} <span className="grad-text">Top 100</span></h1>
          <p className="mt-1 text-sm text-dim">
            {lb.origin === "tracked"
              ? "Rangliste aller bei xtracker erfassten Spieler. Sie wächst mit jeder Suche."
              : lb.isMock ? "Demo-Daten des Mock-Providers." : "Rangliste der Datenquelle."}
          </p>
        </div>
        <form method="get" className="flex flex-wrap items-end gap-2">
          <div>
            <label className="label" htmlFor="region">Region</label>
            <select id="region" name="region" defaultValue={q.data.region} className="input">
              <option value="ALL">Alle</option>
              {REGIONS.map((r) => <option key={r} value={r}>{REGION_LABEL[r]}</option>)}
            </select>
          </div>
          {game.platforms.length > 1 && (
            <div>
              <label className="label" htmlFor="platform">Plattform</label>
              <select id="platform" name="platform" defaultValue={q.data.platform} className="input">
                <option value="ALL">Alle</option>
                {game.platforms.map((p) => <option key={p} value={p}>{PLATFORM_LABEL[p]}</option>)}
              </select>
            </div>
          )}
          <button className="btn-primary">Filtern</button>
        </form>
      </div>

      {lb.entries.length === 0 ? (
        <div className="card p-10 text-center text-dim">
          Noch keine Einträge für diese Filter.{" "}
          {lb.origin === "tracked" && "Suche Spieler, damit sie hier erscheinen."}
          {q.data.region !== "ALL" && lb.origin === "tracked" && " Diese Datenquelle liefert keine Region, die Regionsfilter bleiben leer."}
        </div>
      ) : (
        <Reveal>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[36rem] text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs uppercase tracking-wider text-dim">
                    <th className="w-16 px-4 py-3 font-medium">#</th>
                    <th className="px-3 py-3 font-medium">Spieler</th>
                    <th className="px-3 py-3 font-medium">Plattform</th>
                    <th className="px-3 py-3 font-medium">Region</th>
                    <th className="px-3 py-3 text-right font-medium">K/D</th>
                    <th className="px-3 py-3 text-right font-medium">Win-Rate</th>
                    <th className="px-4 py-3 text-right font-medium">{game.scoreLabel}</th>
                  </tr>
                </thead>
                <tbody>
                  {lb.entries.map((e, i) => (
                    <tr key={`${e.platform}:${e.slug}`} className="border-b border-line/50 transition-colors last:border-0 hover:bg-brand/5" style={{ animation: `fade-up .5s ${Math.min(i, 20) * 30}ms both` }}>
                      <td className="px-4 py-2.5">
                        <span className={e.rank <= 3 ? "inline-flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand2 text-xs font-bold text-white" : "text-dim"}>{e.rank}</span>
                      </td>
                      <td className="px-3 py-2.5 font-medium">
                        <Link className="hover:text-brand" href={`/profile/${game.slug}/${e.platform}/${encodeURIComponent(e.slug)}`}>{e.name}</Link>
                      </td>
                      <td className="px-3 py-2.5 text-dim">{PLATFORM_LABEL[e.platform]}</td>
                      <td className="px-3 py-2.5 text-dim">{e.region ?? "–"}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{fmtKd(e.kd)}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{fmtPct(e.winRate)}</td>
                      <td className="px-4 py-2.5 text-right font-semibold tabular-nums">{fmtInt(e.score)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Reveal>
      )}
    </div>
  );
}
