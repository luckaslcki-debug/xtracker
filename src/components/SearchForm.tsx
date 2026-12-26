"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { GAME_LIST, GAMES, PLATFORM_LABEL } from "@/lib/games";
import type { GameSlug, Platform } from "@/lib/types";

export default function SearchForm({ initialGame = "fortnite" }: { initialGame?: GameSlug }) {
  const router = useRouter();
  const [game, setGame] = useState<GameSlug>(initialGame);
  const [platform, setPlatform] = useState<Platform>("pc");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(0);

  const info = GAMES[game];

  function pickGame(g: GameSlug) {
    setGame(g);
    if (!GAMES[g].platforms.includes(platform)) setPlatform(GAMES[g].platforms[0] ?? "pc");
    setError(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ game, platform, name: name.trim() });
      const res = await fetch(`/api/search?${qs.toString()}`);
      const body = (await res.json().catch(() => null)) as { ok: boolean; url?: string; message?: string } | null;
      if (res.ok && body?.ok && body.url) {
        router.push(body.url);
        return;
      }
      setError(body?.message ?? `Fehler ${res.status}`);
      setShake((s) => s + 1);
    } catch {
      setError("Server nicht erreichbar.");
      setShake((s) => s + 1);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div role="tablist" aria-label="Spiel wählen" className="mb-3 flex flex-wrap justify-center gap-2">
        {GAME_LIST.map((g) => {
          const active = g.slug === game;
          return (
            <button
              key={g.slug}
              role="tab"
              aria-selected={active}
              onClick={() => pickGame(g.slug)}
              className={`relative rounded-full border px-4 py-1.5 text-sm font-medium transition duration-300 ${
                active ? "border-transparent text-white" : "border-line bg-panel/60 text-dim hover:border-brand/50 hover:text-ink"
              }`}
              style={active ? { background: `linear-gradient(120deg, ${g.hue}, rgb(var(--brand2)))`, boxShadow: `0 10px 30px -10px ${g.hue}` } : undefined}
            >
              {g.name}
            </button>
          );
        })}
      </div>

      <div className="spin-border" key={shake} style={shake ? { animation: "pop-in .35s ease" } : undefined}>
        <form onSubmit={submit} className="flex flex-col gap-2 bg-panel p-2.5 sm:flex-row">
          {info.platforms.length > 1 && (
            <select
              aria-label="Plattform"
              value={platform}
              onChange={(e) => setPlatform(e.target.value as Platform)}
              className="input !w-auto sm:min-w-[9.5rem]"
            >
              {info.platforms.map((p) => <option key={p} value={p}>{PLATFORM_LABEL[p]}</option>)}
            </select>
          )}
          <input
            aria-label="Spielername"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={2}
            maxLength={64}
            autoComplete="off"
            spellCheck={false}
            placeholder={game === "rust" ? "SteamID64 oder Steam-Vanity-Name" : "Spielername"}
            className="input flex-1"
          />
          <button className="btn-primary sm:min-w-[7.5rem]" disabled={busy}>
            {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : "Suchen"}
          </button>
        </form>
      </div>
      <p role="alert" className={`mt-3 min-h-[1.4rem] text-center text-sm transition-opacity duration-300 ${error ? "text-bad opacity-100" : "opacity-0"}`}>
        {error ?? "·"}
      </p>
    </div>
  );
}
