import { z } from "zod";
import { env } from "../env";
import { ProviderError } from "../errors";
import { fmtInt } from "../format";
import { httpGet } from "../http";
import { num, percent, ratio, round } from "../math";
import type { HistoryPoint, LeaderboardEntry, PlayerProfile, StatsProvider, StatTable } from "../types";

const RUST_APPID = 252490; // Steam store appid of Rust

// Stat names used for the headline numbers.
// [hypothesis | names recalled from Steam's Rust stats, not confirmed against a live response]
// A wrong name empties exactly one number; the raw table below always lists every stat Steam returns.
const STAT = {
  kills: "kill_player",
  deaths: "deaths",
  headshots: "headshot",
  shotsFired: "bullet_fired",
  shotsHitPlayer: "bullet_hit_player",
  harvestPrefix: "harvest",
} as const;

const STEAM = "https://api.steampowered.com";
const summarySchema = z.object({
  response: z.object({
    players: z.array(
      z.object({
        steamid: z.string(),
        personaname: z.string(),
        avatarfull: z.string().optional(),
        communityvisibilitystate: z.number().optional(),
      }),
    ),
  }),
});
const statsSchema = z.object({
  playerstats: z.object({
    stats: z.array(z.object({ name: z.string(), value: z.number() })).optional(),
  }),
});
const ownedSchema = z.object({
  response: z.object({ games: z.array(z.object({ appid: z.number(), playtime_forever: z.number().optional() })).optional() }),
});
const vanitySchema = z.object({ response: z.object({ success: z.number(), steamid: z.string().optional() }) });

function steamKey(): string {
  const k = env().STEAM_API_KEY;
  if (!k) throw new ProviderError("NOT_CONFIGURED", "STEAM_API_KEY ist nicht gesetzt.");
  return k;
}

function mapStatus(status: number, what: string): never {
  if (status === 403) throw new ProviderError("PRIVATE", "Dieses Steam-Profil oder seine Spieldetails sind privat.");
  if (status === 429) throw new ProviderError("RATE_LIMITED", "Steam drosselt gerade. Gleich nochmal versuchen.");
  throw new ProviderError("UNAVAILABLE", `${what}: Steam antwortet mit Status ${status}.`);
}

async function resolveSteamId(input: string, key: string): Promise<string> {
  const q = input.trim();
  const fromUrl = q.replace(/^https?:\/\/steamcommunity\.com\/(id|profiles)\//i, "").replace(/\/+$/, "");
  if (/^\d{17}$/.test(fromUrl)) return fromUrl;
  if (!/^[A-Za-z0-9_-]{2,64}$/.test(fromUrl)) throw new ProviderError("INVALID", "Bitte SteamID64 oder Vanity-Namen angeben.");
  const { status, body } = await httpGet(`${STEAM}/ISteamUser/ResolveVanityURL/v1/?key=${encodeURIComponent(key)}&vanityurl=${encodeURIComponent(fromUrl)}`);
  if (status !== 200) mapStatus(status, "Vanity-Auflösung");
  const parsed = vanitySchema.safeParse(body);
  if (!parsed.success) throw new ProviderError("UNAVAILABLE", "Unerwartete Antwort von Steam.");
  const id = parsed.data.response.steamid;
  if (parsed.data.response.success !== 1 || !id || !/^\d{17}$/.test(id)) throw new ProviderError("NOT_FOUND", "Spieler nicht gefunden.");
  return id;
}

export const rustProvider: StatsProvider = {
  game: "rust",
  source: "Steam Web API",
  isMock: false,

  async getProfile(name, platform) {
    const key = steamKey();
    const k = encodeURIComponent(key);
    const steamId = await resolveSteamId(name, key);

    const [sumRes, statRes, ownRes] = await Promise.all([
      httpGet(`${STEAM}/ISteamUser/GetPlayerSummaries/v2/?key=${k}&steamids=${steamId}`),
      httpGet(`${STEAM}/ISteamUserStats/GetUserStatsForGame/v2/?key=${k}&appid=${RUST_APPID}&steamid=${steamId}`),
      httpGet(
        `${STEAM}/IPlayerService/GetOwnedGames/v1/?key=${k}&input_json=${encodeURIComponent(
          JSON.stringify({ steamid: steamId, include_played_free_games: true, appids_filter: [RUST_APPID] }),
        )}`,
      ),
    ]);

    if (sumRes.status !== 200) mapStatus(sumRes.status, "Profil");
    const sum = summarySchema.safeParse(sumRes.body);
    const player = sum.success ? sum.data.response.players[0] : undefined;
    if (!player) throw new ProviderError("NOT_FOUND", "Spieler nicht gefunden.");
    if (player.communityvisibilitystate !== undefined && player.communityvisibilitystate !== 3) {
      throw new ProviderError("PRIVATE", "Dieses Steam-Profil ist privat.");
    }

    if (statRes.status === 400 || statRes.status === 500) {
      throw new ProviderError("PRIVATE", "Keine Rust-Stats verfügbar. Spieldetails sind vermutlich privat.");
    }
    if (statRes.status !== 200) mapStatus(statRes.status, "Stats");
    const st = statsSchema.safeParse(statRes.body);
    if (!st.success) throw new ProviderError("UNAVAILABLE", "Unerwartete Antwort von Steam.");

    const raw: Record<string, number> = {};
    for (const s of st.data.playerstats.stats ?? []) if (Number.isFinite(s.value)) raw[s.name] = s.value;
    if (Object.keys(raw).length === 0) throw new ProviderError("PRIVATE", "Keine Rust-Stats verfügbar. Spieldetails sind vermutlich privat.");
    const g = (stat: string): number | null => (Object.prototype.hasOwnProperty.call(raw, stat) ? (raw[stat] ?? null) : null);

    const kills = g(STAT.kills);
    const deaths = g(STAT.deaths);
    const headshots = g(STAT.headshots);
    const fired = g(STAT.shotsFired);
    const hitPlayer = g(STAT.shotsHitPlayer);

    let minutes: number | null = null;
    if (ownRes.status === 200) {
      const own = ownedSchema.safeParse(ownRes.body);
      const game = own.success ? own.data.response.games?.find((x) => x.appid === RUST_APPID) : undefined;
      minutes = num(game?.playtime_forever);
    }

    const resources = Object.entries(raw)
      .filter(([nm]) => nm.toLowerCase().startsWith(STAT.harvestPrefix))
      .sort((a, b) => b[1] - a[1]);

    const tables: StatTable[] = [];
    if (resources.length > 0) {
      tables.push({
        id: "resources",
        title: "Gesammelte Ressourcen",
        subtitle: "Alle Steam-Stats mit Präfix „harvest“",
        columns: ["Menge"],
        rows: resources.map(([nm, v]) => ({ label: nm, cells: [v] })),
      });
    }
    tables.push({
      id: "raw",
      title: "Alle Rust-Stats",
      subtitle: "Rohdaten von Steam, alphabetisch",
      columns: ["Wert"],
      rows: Object.entries(raw)
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([nm, v]) => ({ label: nm, cells: [v] })),
    });

    const profile: PlayerProfile = {
      game: "rust",
      platform,
      slug: steamId,
      name: player.personaname,
      accountId: steamId,
      avatarUrl: player.avatarfull && /^https:\/\//.test(player.avatarfull) ? player.avatarfull : null,
      region: null,
      level: null,
      rankLabel: null,
      rankScore: null,
      overview: {
        kd: round(ratio(kills, deaths)),
        winRate: null,
        matches: null,
        wins: null,
        kills,
        deaths,
        minutesPlayed: minutes,
        headshotRate: round(percent(headshots, hitPlayer), 1),
      },
      highlights: [
        { label: "Kopftreffer", value: fmtInt(headshots) },
        { label: "Schüsse", value: fmtInt(fired) },
      ],
      tables,
      source: "Steam Web API",
      isMock: false,
      fetchedAt: new Date().toISOString(),
    };
    return profile;
  },

  async getHistory(): Promise<HistoryPoint[]> {
    return [];
  },

  async getLeaderboard(): Promise<LeaderboardEntry[] | null> {
    return null;
  },
};
