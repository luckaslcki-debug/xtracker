import { fmtKd, fmtPct } from "../format";
import { percent, ratio, round } from "../math";
import type {
  Cell, HistoryPoint, LeaderboardEntry, LeaderboardQuery, Platform, PlayerProfile, Region, StatsProvider, StatTable,
} from "../types";

// Deterministic demo data: the same name always yields the same numbers. Nothing here is real player data.

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const OPERATORS = [
  "Ash", "Thermite", "Jäger", "Bandit", "Mute", "Rook", "Doc", "Sledge", "Thatcher", "Smoke",
  "Caveira", "Ela", "Mira", "Vigil", "Jackal", "Ace", "Kapkan", "Frost", "Valkyrie", "Buck",
] as const;

const RANKS: { min: number; label: string }[] = [
  { min: 4500, label: "Champion" },
  { min: 4000, label: "Diamant" },
  { min: 3500, label: "Smaragd" },
  { min: 3000, label: "Platin" },
  { min: 2500, label: "Gold" },
  { min: 2000, label: "Silber" },
  { min: 1500, label: "Bronze" },
  { min: 0, label: "Kupfer" },
];

function rankLabel(mmr: number): string {
  return (RANKS.find((r) => mmr >= r.min) ?? RANKS[RANKS.length - 1]!).label;
}

function regionFor(seed: number): Region {
  const all: Region[] = ["EU", "NA", "APAC", "SA"];
  return all[seed % all.length]!;
}

interface Base {
  mmr: number;
  kd: number;
  wr: number;
  rounds: number;
  region: Region;
}

function base(name: string, platform: Platform): Base {
  const seed = hash(`${name.toLowerCase()}|${platform}`);
  const r = rng(seed);
  return {
    mmr: Math.round(1200 + r() * 3600),
    kd: 0.7 + r() * 1.6,
    wr: 42 + r() * 20,
    rounds: Math.round(800 + r() * 9000),
    region: regionFor(seed >>> 3),
  };
}

const SYLL = ["nova", "kron", "vex", "ryu", "zed", "hawk", "mint", "ash", "volt", "pine", "drift", "echo", "blitz", "fang", "moss", "quartz"];

function boardName(i: number): string {
  const r = rng(9000 + i);
  const a = SYLL[Math.floor(r() * SYLL.length)]!;
  const b = SYLL[Math.floor(r() * SYLL.length)]!;
  return `${a}${b}${Math.floor(r() * 90 + 10)}`;
}

export const r6MockProvider: StatsProvider = {
  game: "r6",
  source: "Demo-Daten (Mock-Provider)",
  isMock: true,

  async getProfile(name, platform) {
    const b = base(name, platform);
    const r = rng(hash(`${name.toLowerCase()}|ops`));
    const rounds = b.rounds;
    const wins = Math.round(rounds * (b.wr / 100));
    const kills = Math.round(rounds * 0.82 * b.kd);
    const deaths = Math.max(1, Math.round(kills / b.kd));
    const minutes = Math.round(rounds * 3.1);

    const ops = OPERATORS.map((op) => {
      const share = 0.2 + r();
      return { op, share };
    });
    const total = ops.reduce((s, o) => s + o.share, 0);
    const opRows = ops
      .map(({ op, share }) => {
        const opRounds = Math.max(1, Math.round((share / total) * rounds));
        const opKd = Math.max(0.3, b.kd + (r() - 0.5) * 0.9);
        const opWr = Math.min(80, Math.max(30, b.wr + (r() - 0.5) * 14));
        const opKills = Math.round(opRounds * 0.82 * opKd);
        return { op, opRounds, opKd, opWr, opKills };
      })
      .sort((x, y) => y.opRounds - x.opRounds);

    const cells = (o: (typeof opRows)[number]): Cell[] => [o.opRounds, o.opKills, fmtKd(o.opKd), fmtPct(o.opWr)];
    const table: StatTable = {
      id: "operators",
      title: "Stats pro Operator",
      subtitle: "Demo-Daten, sortiert nach gespielten Runden",
      columns: ["Runden", "Kills", "K/D", "Win-Rate"],
      rows: opRows.map((o) => ({ label: o.op, cells: cells(o) })),
    };
    const top = opRows[0]!;

    const profile: PlayerProfile = {
      game: "r6",
      platform,
      slug: name,
      name,
      accountId: null,
      avatarUrl: null,
      region: b.region,
      level: null,
      rankLabel: rankLabel(b.mmr),
      rankScore: b.mmr,
      overview: {
        kd: round(ratio(kills, deaths)),
        winRate: round(percent(wins, rounds)),
        matches: rounds,
        wins,
        kills,
        deaths,
        minutesPlayed: minutes,
        headshotRate: null,
      },
      highlights: [
        { label: "Top-Operator", value: top.op },
        { label: "MMR", value: String(b.mmr) },
      ],
      tables: [table],
      source: "Demo-Daten (Mock-Provider)",
      isMock: true,
      fetchedAt: new Date().toISOString(),
    };
    return profile;
  },

  async getHistory(slug, platform, days) {
    const b = base(slug, platform);
    const r = rng(hash(`${slug.toLowerCase()}|hist`));
    const out: HistoryPoint[] = [];
    let mmr = b.mmr - 150 + r() * 80;
    let kd = b.kd - 0.1;
    let wins = Math.round(b.rounds * (b.wr / 100)) - days * 2;
    const today = new Date();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - i));
      mmr += (r() - 0.42) * 45;
      kd = Math.max(0.2, kd + (r() - 0.48) * 0.05);
      wins += Math.round(r() * 4);
      out.push({ day: d.toISOString().slice(0, 10), kd: round(kd), wins, rank: Math.round(mmr) });
    }
    return out;
  },

  async getLeaderboard(q: LeaderboardQuery): Promise<LeaderboardEntry[] | null> {
    const platforms: Platform[] = ["pc", "psn", "xbl"];
    const all: Omit<LeaderboardEntry, "rank">[] = [];
    for (let i = 0; i < 400; i++) {
      const r = rng(5000 + i);
      const name = boardName(i);
      all.push({
        name,
        slug: name,
        platform: platforms[Math.floor(r() * 3)]!,
        region: regionFor(Math.floor(r() * 1000)),
        kd: round(0.9 + r() * 1.9),
        winRate: round(48 + r() * 18, 1),
        score: Math.round(5400 - i * 7 + r() * 40),
      });
    }
    return all
      .filter((e) => (q.region === "ALL" || e.region === q.region) && (q.platform === "ALL" || e.platform === q.platform))
      .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
      .slice(0, q.limit)
      .map((e, i) => ({ ...e, rank: i + 1 }));
  },
};
