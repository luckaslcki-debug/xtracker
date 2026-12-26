import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import ActionButton from "@/components/ActionButton";
import Reveal from "@/components/Reveal";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { GAMES, PLATFORM_LABEL } from "@/lib/games";
import type { GameSlug, Platform } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mein Konto", robots: { index: false } };

export default async function AccountPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");
  const userId = session.user.id;

  const [favorites, links] = await Promise.all([
    prisma.favorite.findMany({ where: { userId }, include: { player: { include: { game: true } } }, orderBy: { createdAt: "desc" } }),
    prisma.profileLink.findMany({ where: { userId }, include: { player: true, game: true } }),
  ]);

  const href = (g: string, p: string, slug: string) => `/profile/${g}/${p}/${encodeURIComponent(slug)}`;

  return (
    <div className="page-in space-y-10">
      <div>
        <h1 className="text-3xl font-bold">Hallo, <span className="grad-text">{session.user.name || session.user.email}</span></h1>
        <p className="mt-1 text-dim">Für Favoriten und verknüpfte Profile speichert xtracker täglich einen Snapshot.</p>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Mein Profil pro Spiel</h2>
        {links.length === 0 ? (
          <p className="text-sm text-dim">Noch nichts verknüpft. Öffne ein Profil und wähle „Als mein Profil“. Die Verknüpfung ist eine Selbstangabe und wird nicht gegen den Spiel-Account geprüft.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {links.map((l, i) => (
              <Reveal key={l.id} delay={i * 80}>
                <div className="card card-hover flex items-center justify-between gap-3 p-4">
                  <Link href={href(l.game.slug, l.player.platform, l.player.slug)} className="min-w-0">
                    <p className="text-xs text-dim">{GAMES[l.game.slug as GameSlug]?.name ?? l.game.name}</p>
                    <p className="truncate font-semibold">{l.player.name}</p>
                  </Link>
                  <ActionButton endpoint="/api/links" method="DELETE" label="Lösen" body={{ game: l.game.slug, platform: l.player.platform, name: l.player.slug }} />
                </div>
              </Reveal>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Favoriten ({favorites.length})</h2>
        {favorites.length === 0 ? (
          <p className="text-sm text-dim">Keine Favoriten. Suche einen Spieler und tippe auf den Stern.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {favorites.map((f, i) => (
              <Reveal key={f.id} delay={(i % 6) * 70}>
                <div className="card card-hover flex items-center justify-between gap-3 p-4">
                  <Link href={href(f.player.game.slug, f.player.platform, f.player.slug)} className="min-w-0">
                    <p className="text-xs text-dim">{GAMES[f.player.game.slug as GameSlug]?.name ?? f.player.game.name} · {PLATFORM_LABEL[f.player.platform as Platform] ?? f.player.platform}</p>
                    <p className="truncate font-semibold">{f.player.name}</p>
                  </Link>
                  <ActionButton endpoint="/api/favorites" method="DELETE" label="Entfernen" body={{ game: f.player.game.slug, platform: f.player.platform, name: f.player.slug }} />
                </div>
              </Reveal>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
