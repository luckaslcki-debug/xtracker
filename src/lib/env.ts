import { z } from "zod";

const schema = z.object({
  APP_URL: z.string().url().default("http://localhost:3000"),
  DATABASE_URL: z.string().optional(),
  REDIS_URL: z.string().optional(),
  FORTNITE_API_KEY: z.string().optional(),
  STEAM_API_KEY: z.string().optional(),
  R6_PROVIDER: z.enum(["mock"]).default("mock"),
  CRON_SECRET: z.string().min(16).optional(),
});

export type Env = z.infer<typeof schema>;
let cached: Env | undefined;

export function env(): Env {
  if (!cached) {
    const raw = Object.fromEntries(Object.entries(process.env).map(([k, v]) => [k, v === "" ? undefined : v]));
    cached = schema.parse(raw);
  }
  return cached;
}
