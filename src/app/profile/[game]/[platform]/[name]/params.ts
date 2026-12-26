import { profileQuerySchema, safeDecode } from "@/lib/validation";

export function parseParams(p: { game: string; platform: string; name: string }) {
  return profileQuerySchema.safeParse({ game: p.game, platform: p.platform, name: safeDecode(p.name) });
}
