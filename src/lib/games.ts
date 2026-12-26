import type { GameSlug, Platform, Region } from "./types";

export interface GameInfo {
  slug: GameSlug;
  name: string;
  short: string;
  tagline: string;
  platforms: Platform[];
  scoreLabel: string;
  /** upstream calls per minute across all visitors */
  upstreamPerMinute: number;
  hue: string;
}

export const GAMES: Record<GameSlug, GameInfo> = {
  fortnite: {
    slug: "fortnite",
    name: "Fortnite",
    short: "FN",
    tagline: "Wins, Top-10/25 und Kills pro Modus",
    platforms: ["pc", "psn", "xbl"],
    scoreLabel: "Siege",
    upstreamPerMinute: 60,
    hue: "#7c5cff",
  },
  rust: {
    slug: "rust",
    name: "Rust",
    short: "RS",
    tagline: "Kills, Headshots, Spielzeit und Ressourcen",
    platforms: ["pc"],
    scoreLabel: "Kills",
    upstreamPerMinute: 60,
    hue: "#ff7a30",
  },
  r6: {
    slug: "r6",
    name: "Rainbow Six Siege",
    short: "R6",
    tagline: "Rang, MMR und Stats pro Operator",
    platforms: ["pc", "psn", "xbl"],
    scoreLabel: "MMR",
    upstreamPerMinute: 600,
    hue: "#22d3ee",
  },
};

export const GAME_LIST = Object.values(GAMES);
export const PLATFORM_LABEL: Record<Platform, string> = { pc: "PC", psn: "PlayStation", xbl: "Xbox" };
export const REGIONS: Region[] = ["EU", "NA", "APAC", "SA"];
export const REGION_LABEL: Record<Region, string> = {
  EU: "Europa",
  NA: "Nordamerika",
  APAC: "Asien-Pazifik",
  SA: "Südamerika",
};
export const SITE_NAME = "xtracker";
