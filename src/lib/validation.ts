import { z } from "zod";
import { GAMES } from "./games";

export const GAME_SLUGS = ["fortnite", "rust", "r6"] as const;
export const PLATFORM_IDS = ["pc", "psn", "xbl"] as const;
export const REGION_IDS = ["EU", "NA", "APAC", "SA"] as const;

export const nameSchema = z
  .string()
  .trim()
  .min(2, "Mindestens 2 Zeichen")
  .max(64, "Maximal 64 Zeichen")
  .regex(/^[\p{L}\p{N} _.\-\[\]]+$/u, "Ungültige Zeichen im Namen");

export const profileQuerySchema = z
  .object({
    game: z.enum(GAME_SLUGS),
    platform: z.enum(PLATFORM_IDS),
    name: nameSchema,
  })
  .superRefine((v, ctx) => {
    if (!GAMES[v.game].platforms.includes(v.platform)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["platform"], message: "Plattform für dieses Spiel nicht unterstützt" });
    }
  });

export type ProfileQuery = z.infer<typeof profileQuerySchema>;

export const leaderboardQuerySchema = z.object({
  game: z.enum(GAME_SLUGS),
  region: z.enum(["ALL", ...REGION_IDS]).default("ALL"),
  platform: z.enum(["ALL", ...PLATFORM_IDS]).default("ALL"),
});

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  name: z.string().trim().max(40).optional(),
  password: z.string().min(10, "Mindestens 10 Zeichen").max(72, "Maximal 72 Zeichen"),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(72),
});

export function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

export function one(v: string | string[] | undefined): string {
  return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
}
