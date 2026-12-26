export type GameSlug = "fortnite" | "rust" | "r6";
export type Platform = "pc" | "psn" | "xbl";
export type Region = "EU" | "NA" | "APAC" | "SA";

export type Cell = string | number | null;

export interface StatTable {
  id: string;
  title: string;
  subtitle?: string;
  columns: string[];
  rows: { label: string; cells: Cell[] }[];
}

export interface Overview {
  kd: number | null;
  winRate: number | null;
  matches: number | null;
  wins: number | null;
  kills: number | null;
  deaths: number | null;
  minutesPlayed: number | null;
  headshotRate: number | null;
}

export interface PlayerProfile {
  game: GameSlug;
  platform: Platform;
  /** canonical identifier used in URLs and as DB key (name, or SteamID64 for Rust) */
  slug: string;
  name: string;
  accountId: string | null;
  avatarUrl: string | null;
  region: Region | null;
  level: number | null;
  rankLabel: string | null;
  rankScore: number | null;
  overview: Overview;
  highlights: { label: string; value: string }[];
  tables: StatTable[];
  source: string;
  isMock: boolean;
  fetchedAt: string;
}

export interface HistoryPoint {
  day: string; // YYYY-MM-DD
  kd: number | null;
  wins: number | null;
  rank: number | null;
}

export interface LeaderboardQuery {
  region: Region | "ALL";
  platform: Platform | "ALL";
  limit: number;
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  slug: string;
  platform: Platform;
  region: Region | null;
  kd: number | null;
  winRate: number | null;
  score: number | null;
}

export interface StatsProvider {
  readonly game: GameSlug;
  readonly source: string;
  readonly isMock: boolean;
  getProfile(name: string, platform: Platform): Promise<PlayerProfile>;
  getHistory(slug: string, platform: Platform, days: number): Promise<HistoryPoint[]>;
  /** null = this provider has no leaderboard, the service falls back to tracked players in the DB */
  getLeaderboard(query: LeaderboardQuery): Promise<LeaderboardEntry[] | null>;
}
