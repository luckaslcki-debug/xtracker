import { z } from "zod";
import { env } from "../env";
import { ProviderError } from "../errors";
import { fmtKd, fmtPct } from "../format";
import { httpGet } from "../http";
import { num, percent, ratio, round } from "../math";
import type { Cell, HistoryPoint, LeaderboardEntry, Platform, PlayerProfile, StatsProvider, StatTable } from "../types";

// Endpoint and response shape per the public fortnite-api.com v2 docs (stats/br/v2).
// [source: provider docs, written from memory | not verified against a live response in this build]
// Every field is optional so a schema drift empties cells instead of crashing the page.
const n = z.number().nullish();
const modeSchema = z.object({
  matches: n, wins: n, top3: n, top5: n, top10: n, top12: n, top25: n, kills: n, deaths: n, kd: n, minutesPlayed: n,
});
const responseSchema = z.object({
  data: z.object({
    account: z.object({ id: z.string(), name: z.string() }),
    battlePass: z.object({ level: n }).nullish(),
    stats: z
      .object({
        all: z
          .object({
            overall: modeSchema.nullish(),
            solo: modeSchema.nullish(),
            duo: modeSchema.nullish(),
            squad: modeSchema.nullish(),
          })
          .nullish(),
      })
      .nullish(),
  }),
});

type Mode = z.infer<typeof modeSchema>;
const ACCOUNT_TYPE: Record<Platform, string> = { pc: "epic", psn: "psn", xbl: "xbl" };

function modeKd(m: Mode | null | undefined): number | null {
  if (!m) return null;
  return round(ratio(num(m.kills), num(m.deaths)) ?? num(m.kd));
}

function row(label: string, m: Mode | null | undefined): { label: string; cells: Cell[] } {
  const matches = num(m?.matches);
  const wins = num(m?.wins);
  const kd = modeKd(m);
  const wr = percent(wins, matches);
  return {
    label,
    cells: [
      matches, wins, num(m?.top3), num(m?.top5), num(m?.top10), num(m?.top12), num(m?.top25), num(m?.kills),
      kd === null ? null : fmtKd(kd),
      wr === null ? null : fmtPct(wr),
    ],
  };
}

export const fortniteProvider: StatsProvider = {
  game: "fortnite",
  source: "fortnite-api.com",
  isMock: false,

  async getProfile(name, platform) {
    const key = env().FORTNITE_API_KEY;
    if (!key) throw new ProviderError("NOT_CONFIGURED", "FORTNITE_API_KEY ist nicht gesetzt.");
    const url = `https://fortnite-api.com/v2/stats/br/v2?name=${encodeURIComponent(name)}&accountType=${ACCOUNT_TYPE[platform]}&timeWindow=lifetime`;
    const { status, body } = await httpGet(url, { Authorization: key, Accept: "application/json" });
    if (status === 404) throw new ProviderError("NOT_FOUND", "Spieler nicht gefunden.");
    if (status === 403) throw new ProviderError("PRIVATE", "Dieses Profil ist privat.");
    if (status === 429) throw new ProviderError("RATE_LIMITED", "Die Datenquelle drosselt gerade. Gleich nochmal versuchen.");
    if (status === 401) throw new ProviderError("NOT_CONFIGURED", "Die Datenquelle hat den API-Key abgelehnt.");
    if (status < 200 || status >= 300) throw new ProviderError("UNAVAILABLE", `Datenquelle antwortet mit Status ${status}.`);
    const parsed = responseSchema.safeParse(body);
    if (!parsed.success) throw new ProviderError("UNAVAILABLE", "Unerwartete Antwort der Datenquelle.");

    const d = parsed.data.data;
    const all = d.stats?.all;
    const overall = all?.overall;
    if (!overall) throw new ProviderError("PRIVATE", "Für dieses Profil sind keine öffentlichen Stats vorhanden.");

    const matches = num(overall.matches);
    const wins = num(overall.wins);
    const kills = num(overall.kills);
    const deaths = num(overall.deaths);
    const level = num(d.battlePass?.level);

    const tables: StatTable[] = [
      {
        id: "modes",
        title: "Kills und Platzierungen pro Modus",
        subtitle: "Lifetime, Battle Royale",
        columns: ["Matches", "Siege", "Top 3", "Top 5", "Top 10", "Top 12", "Top 25", "Kills", "K/D", "Win-Rate"],
        rows: [row("Gesamt", overall), row("Solo", all?.solo), row("Duo", all?.duo), row("Squad", all?.squad)],
      },
    ];

    const profile: PlayerProfile = {
      game: "fortnite",
      platform,
      slug: d.account.name,
      name: d.account.name,
      accountId: d.account.id,
      avatarUrl: null,
      region: null,
      level,
      rankLabel: level === null ? null : `Level ${Math.round(level)}`,
      rankScore: level,
      overview: {
        kd: round(ratio(kills, deaths) ?? num(overall.kd)),
        winRate: round(percent(wins, matches)),
        matches,
        wins,
        kills,
        deaths,
        minutesPlayed: num(overall.minutesPlayed),
        headshotRate: null,
      },
      highlights: [
        { label: "Top 10", value: String(num(overall.top10) ?? "–") },
        { label: "Top 25", value: String(num(overall.top25) ?? "–") },
      ],
      tables,
      source: "fortnite-api.com",
      isMock: false,
      fetchedAt: new Date().toISOString(),
    };
    return profile;
  },

  async getHistory(): Promise<HistoryPoint[]> {
    return []; // the API only serves lifetime totals, history comes from our daily snapshots
  },

  async getLeaderboard(): Promise<LeaderboardEntry[] | null> {
    return null;
  },
};
