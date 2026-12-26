import type { GameSlug, StatsProvider } from "../types";
import { fortniteProvider } from "./fortnite";
import { r6MockProvider } from "./r6-mock";
import { rustProvider } from "./rust";

// To plug in a real Rainbow Six Siege provider: implement StatsProvider in its own file
// (src/lib/providers/r6-<name>.ts), add its id to R6_PROVIDER in src/lib/env.ts and return it below.
export function getProvider(game: GameSlug): StatsProvider {
  switch (game) {
    case "fortnite":
      return fortniteProvider;
    case "rust":
      return rustProvider;
    case "r6":
      return r6MockProvider;
  }
}
