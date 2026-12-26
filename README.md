# xtracker

Game-Stats-Tracker für Fortnite, Rust und Rainbow Six Siege. Next.js 14, TypeScript, Tailwind, Prisma/PostgreSQL, Redis, Recharts.
Architektur, Hosting und Sicherheit stehen in [PLAN.md](PLAN.md).

## Start mit Docker (alles in einem)

```bash
cp .env.example .env
# .env bearbeiten: NEXTAUTH_SECRET und CRON_SECRET setzen, optional API-Keys
#   openssl rand -base64 32     # NEXTAUTH_SECRET
#   openssl rand -hex 24        # CRON_SECRET
docker compose up -d --build
```

Die App läuft dann auf http://localhost:3000. Die Migrationen laufen beim Containerstart automatisch (`prisma migrate deploy`).

Öffentlicher Server mit HTTPS: `SITE_DOMAIN`, `APP_URL` und `NEXTAUTH_URL` in `.env` setzen, dann `docker compose --profile prod up -d --build`.

## Lokale Entwicklung

```bash
cp .env.example .env            # DATABASE_URL / REDIS_URL auf lokale Dienste zeigen lassen
docker compose up -d postgres redis
npm install
npx prisma migrate deploy       # oder: npx prisma migrate dev
npm run dev                     # http://localhost:3000
```

Weitere Befehle: `npm run typecheck`, `npm run build`, `npm start`.

## Was du selbst eintragen musst

| Variable | Wofür | Woher |
|---|---|---|
| `NEXTAUTH_SECRET` | Login-Sessions (Pflicht) | `openssl rand -base64 32` |
| `CRON_SECRET` | Schutz der Snapshot-Route (Pflicht) | `openssl rand -hex 24` |
| `FORTNITE_API_KEY` | Fortnite-Stats | Key im Dashboard von fortnite-api.com |
| `STEAM_API_KEY` | Rust-Stats | https://steamcommunity.com/dev/apikey |
| `POSTGRES_PASSWORD` | Datenbankpasswort | frei wählen, vor dem ersten Start setzen |
| `APP_URL`, `NEXTAUTH_URL` | öffentliche Adresse | deine Domain |
| R6-Anbieter | Rainbow Six Siege | später: neue Datei `src/lib/providers/r6-<name>.ts`, in `src/lib/providers/index.ts` zurückgeben |

Ohne Keys startet die App trotzdem. Die betroffene Suche meldet dann „Noch nicht eingerichtet“, R6 zeigt Demo-Daten.

## Tagesjob für Verlaufsdiagramme

- Docker: erledigt der `cron`-Container (erster Lauf 2 Minuten nach Start, danach alle 24 h).
- Vercel: `vercel.json` ruft `/api/cron/snapshots` täglich um 03:00 UTC auf.
- Manuell: `curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/snapshots`

Gespeichert werden Favoriten und verknüpfte Profile. Besuchte Profile bekommen zusätzlich beim Aufruf den Snapshot des Tages.

## Projektstruktur

```
prisma/              schema.prisma, migrations/
src/app/             Seiten (Start, Profil, Rangliste, Vergleich, Konto, Login) und api/*
src/components/      UI inkl. Animationen (Reveal, CountUp, Tilt, Aurora)
src/lib/providers/   fortnite.ts, rust.ts, r6-mock.ts, index.ts
src/lib/             Cache, Rate-Limit, Auth, Validierung, Formatierung
src/services/        Profil laden und speichern, Ranglisten, Favoriten-Status
```

## Teststand

Gebaut und geprüft in einer Umgebung mit lokalem PostgreSQL 16 und Redis (ohne Docker): `tsc` und `next build` sauber, Migration eingespielt, Registrierung, Login, Favoriten, Profilverknüpfung, Cron-Lauf, Rate-Limit (429 nach 20 Suchen pro Minute), CSRF-Schutz und die Seiten per HTTP und Screenshot geprüft, R6 mit Mock-Daten.
Nicht geprüft: `docker compose` (hier kein Docker-Daemon), echte Antworten von fortnite-api.com und Steam (keine Keys).
