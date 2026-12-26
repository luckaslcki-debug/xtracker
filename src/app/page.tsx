import Link from "next/link";
import Reveal from "@/components/Reveal";
import SearchForm from "@/components/SearchForm";
import Tilt from "@/components/Tilt";
import { GAME_LIST } from "@/lib/games";

const FEATURES = [
  "Tägliche Snapshots", "K/D & Win-Rate", "Top-Operator", "Ressourcen-Stats", "30-Tage-Verlauf",
  "Ranglisten", "Spieler-Vergleich", "Favoriten", "Dark Mode",
];

export default function Home() {
  return (
    <div className="page-in">
      <section className="relative pb-14 pt-10 text-center sm:pt-16">
        <p className="chip mx-auto animate-fade-up">
          <span className="mr-2 h-1.5 w-1.5 animate-glow-pulse rounded-full bg-good" /> Fortnite · Rust · Rainbow Six Siege
        </p>
        <h1 className="mx-auto mt-6 max-w-3xl animate-fade-up text-5xl font-extrabold leading-[1.05] tracking-tight [animation-delay:120ms] sm:text-7xl">
          Deine Stats.<br />
          <span className="grad-text">Kein Rauschen.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl animate-fade-up text-dim [animation-delay:240ms] sm:text-lg">
          Suche einen Spieler, sieh K/D, Win-Rate und Verlauf der letzten 30 Tage und vergleiche zwei Profile direkt nebeneinander.
        </p>
        <div className="mt-10 animate-fade-up [animation-delay:360ms]">
          <SearchForm />
        </div>
      </section>

      <div className="relative -mx-4 overflow-hidden border-y border-line/70 bg-panel/40 py-3" aria-hidden>
        <div className="flex w-max animate-marquee gap-10 whitespace-nowrap text-sm text-dim">
          {[...FEATURES, ...FEATURES].map((f, i) => (
            <span key={i} className="flex items-center gap-10">{f}<span className="text-brand">✕</span></span>
          ))}
        </div>
      </div>

      <section className="mt-16 grid gap-5 md:grid-cols-3">
        {GAME_LIST.map((g, i) => (
          <Reveal key={g.slug} delay={i * 120}>
            <Tilt className="card card-hover h-full p-6">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl text-sm font-bold text-white" style={{ background: `linear-gradient(135deg, ${g.hue}, rgb(var(--brand2)))` }}>
                {g.short}
              </div>
              <h2 className="text-xl font-bold">{g.name}</h2>
              <p className="mt-1 text-sm text-dim">{g.tagline}</p>
              <Link href={`/leaderboard/${g.slug}`} className="group mt-5 inline-flex items-center gap-1 text-sm font-medium text-brand">
                Rangliste ansehen <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
              </Link>
            </Tilt>
          </Reveal>
        ))}
      </section>

      <section className="mt-20 grid gap-5 md:grid-cols-3">
        {[
          ["Verlauf, der wächst", "xtracker legt täglich einen Snapshot der Spieler an, die du als Favorit markierst. So entstehen echte Kurven statt Momentaufnahmen."],
          ["Fair zur Datenquelle", "Antworten werden 5 Minuten gecacht und Rate-Limits strikt eingehalten. Kein Scraping, nur offizielle oder freigegebene APIs."],
          ["Direkter Vergleich", "Zwei Profile nebeneinander, die bessere Zahl leuchtet auf. Ohne Tabs, ohne Rechnen."],
        ].map(([t, d], i) => (
          <Reveal key={t} delay={i * 120}>
            <div className="h-full border-l-2 border-brand/60 pl-5">
              <h3 className="text-lg font-semibold">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-dim">{d}</p>
            </div>
          </Reveal>
        ))}
      </section>

      <Reveal className="mt-20">
        <div className="card relative overflow-hidden p-10 text-center">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 animate-spin-slow rounded-full bg-gradient-to-br from-brand/30 to-brand2/30 blur-3xl" />
          <h2 className="relative text-3xl font-bold">Spieler im Blick behalten</h2>
          <p className="relative mx-auto mt-2 max-w-md text-dim">Konto erstellen, Favoriten speichern und das eigene Profil verknüpfen.</p>
          <Link href="/register" className="btn-primary relative mt-6">Kostenlos registrieren</Link>
        </div>
      </Reveal>
    </div>
  );
}
