import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { GAME_LIST, SITE_NAME } from "@/lib/games";
import Logo from "./Logo";
import SignOutButton from "./SignOutButton";
import ThemeToggle from "./ThemeToggle";

export default async function Header() {
  const session = await getServerSession(authOptions);
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-bg/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/" className="group flex items-center gap-2.5 text-lg font-bold tracking-tight">
          <Logo />
          <span>
            <span className="grad-text">x</span>tracker
          </span>
        </Link>
        <nav className="order-3 flex w-full items-center gap-1 overflow-x-auto text-sm sm:order-none sm:w-auto" aria-label="Hauptnavigation">
          {GAME_LIST.map((g) => (
            <Link key={g.slug} href={`/leaderboard/${g.slug}`} className="group relative rounded-lg px-3 py-1.5 text-dim transition hover:text-ink">
              {g.short} Ranking
              <span className="absolute inset-x-3 -bottom-0.5 h-px origin-left scale-x-0 bg-gradient-to-r from-brand to-brand2 transition-transform duration-300 group-hover:scale-x-100" />
            </Link>
          ))}
          <Link href="/compare" className="group relative rounded-lg px-3 py-1.5 text-dim transition hover:text-ink">
            Vergleichen
            <span className="absolute inset-x-3 -bottom-0.5 h-px origin-left scale-x-0 bg-gradient-to-r from-brand to-brand2 transition-transform duration-300 group-hover:scale-x-100" />
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          {session?.user ? (
            <>
              <Link href="/account" className="btn-ghost">{session.user.name || "Konto"}</Link>
              <SignOutButton />
            </>
          ) : (
            <>
              <Link href="/login" className="btn-ghost">Anmelden</Link>
              <Link href="/register" className="btn-primary">Registrieren</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line/70 py-8 text-center text-xs text-dim">
      <p>
        {SITE_NAME} ist ein unabhängiges Projekt und steht in keiner Verbindung zu den Spieleherstellern. Alle Spielenamen gehören ihren Inhabern.
      </p>
    </footer>
  );
}
