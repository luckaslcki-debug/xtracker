# xtracker: Plan und Architektur

## 1. Worüber die Seite läuft

| Schicht | Technik | Aufgabe |
|---|---|---|
| Frontend + Backend | Next.js 14 (App Router), TypeScript, Tailwind | Server Components rendern Profile, Ranglisten, Vergleich. Route Handlers liefern `/api/*`. |
| Datenbank | PostgreSQL 16 über Prisma | Nutzer, Favoriten, Spieler, tägliche Snapshots, Spiele |
| Cache + Rate-Limit | Redis 7 (ioredis) | Antworten 5 Min, Negativ-Cache 1 Min, Fixed-Window-Zähler. Ohne Redis läuft ein In-Memory-Fallback (nur eine Instanz). |
| Auth | NextAuth (Credentials, JWT-Session) | Registrierung, Login, bcrypt (Kosten 12) |
| Charts | Recharts | 30-Tage-Verlauf |
| Datenquellen | Provider-Schicht (`StatsProvider`) | Fortnite: fortnite-api.com. Rust: Steam Web API. R6: Mock, später echter Anbieter. |
| Zeitplan | Route `/api/cron/snapshots` | Täglicher Snapshot der Favoriten und verknüpften Profile |
| Betrieb | Docker Compose: app, postgres, redis, cron (+ optional caddy) | Ein Befehl startet alles |

```
Browser
  │  HTTPS
  ▼
Caddy (optional, TLS)  ───►  Next.js "app"  ──►  PostgreSQL   (User, Player, Favorite, StatSnapshot)
                                │   │
                                │   └──────────►  Redis        (Cache, Rate-Limit)
                                ▼
                        Provider-Schicht
                   ┌──────────┼──────────────┐
             fortnite-api.com  Steam Web API  R6-Mock (später echter Anbieter)

cron-Sidecar ──(täglich, Bearer CRON_SECRET)──►  /api/cron/snapshots
```

## 2. Ablauf einer Suche

1. Formular ruft `GET /api/search`. Dort: IP-Rate-Limit (20 pro Minute), zod-Validierung, Plattform-Prüfung.
2. `loadProfile()` schaut in Redis (Key `profile:<spiel>:<plattform>:<name>`). Treffer: fertig.
3. Kein Treffer: pro IP (30/min) und pro Spiel (global) begrenzen, dann den Provider fragen.
4. Erfolg wird 5 Minuten gecacht. „Nicht gefunden“ und „Privat“ werden 1 Minute gecacht, damit niemand die Datenquelle mit falschen Namen belasten kann.
5. Profilseite rendert, schreibt Spieler und heutigen Snapshot in Postgres und liest die letzten 30 Tage für die Diagramme.

Der Verlauf kommt aus unseren eigenen Snapshots, weil weder fortnite-api.com noch Steam eine Historie liefern. Eine Kurve entsteht deshalb erst ab dem zweiten Tag. Favoriten werden täglich per Cron nachgezogen, auch ohne Besuch.

## 3. Hosting-Optionen

**A) Ein eigener Server (empfohlen für den Start)**
- Ein kleiner Linux-VPS mit Docker, `docker compose --profile prod up -d --build`.
- Caddy holt automatisch Zertifikate (Domain auf den Server zeigen lassen, `SITE_DOMAIN` setzen).
- Der Cron-Sidecar im Compose-File übernimmt den Tagesjob.
- Postgres-Backup: `docker compose exec postgres pg_dump -U xtracker xtracker > backup.sql`, per Host-Cron täglich.
- Port 3000 des App-Containers nur lokal binden (`APP_PORT` plus Firewall), damit niemand Caddy umgeht. Die Rate-Limits lesen `X-Forwarded-For`, und das ist nur hinter einem Proxy vertrauenswürdig.

**B) Serverless**
- Vercel für die App (`vercel.json` enthält den Cron-Eintrag, `CRON_SECRET` setzen, Vercel sendet ihn als Bearer-Token).
- Postgres bei einem Managed-Anbieter (Neon, Supabase), Redis bei Upstash (`REDIS_URL` im `rediss://`-Format).
- Achtung: Die Cron-Route läuft bis zu 300 Sekunden. Der Hobby-Tarif von Vercel erlaubt weniger, dort `MAX_PLAYERS_PER_RUN` in der Route senken.

## 4. Skalierung und Grenzen

- App ist zustandslos (JWT-Sessions, Cache in Redis), also lassen sich mehrere Instanzen hinter einem Proxy betreiben.
- Upstream-Limits stehen pro Spiel in `src/lib/games.ts` (`upstreamPerMinute`). Die Werte sind vorsichtige Annahmen. Gegen die echten Limits des eigenen API-Keys prüfen.
- Der Tagesjob schafft ca. 200 Spieler pro Lauf (1,1 s Abstand). Bei mehr Favoriten rotiert er: der am längsten nicht erfasste Spieler kommt zuerst.
- Ranglisten für Fortnite und Rust bestehen aus den bei uns erfassten Spielern, weil beide Quellen keine globale Rangliste anbieten. Sie wachsen mit der Nutzung. Region ist dort leer.

## 5. Sicherheit

- Eingaben per zod validiert, Datenbankzugriff nur über Prisma (parametrisiert), Ausgaben durch React escaped.
- Mutierende Routen prüfen den `Origin`-Header (CSRF) und die Session.
- Passwörter: bcrypt, Mindestlänge 10, Login-Rate-Limit pro IP und E-Mail, Dummy-Hash gegen Timing-Unterschiede.
- API-Keys liegen nur in `.env`, nie im Browser-Bundle.
- Cron-Route nur mit `Authorization: Bearer <CRON_SECRET>` (zeitkonstanter Vergleich).
- „Als mein Profil“ ist eine Selbstangabe und nicht gegen den Spiel-Account verifiziert.

## 6. Design und Animation

Dunkel als Standard mit Umschalter (kein Flackern dank Inline-Skript vor dem ersten Paint). Farben laufen über CSS-Variablen.

- Hintergrund: Raster plus driftende Aurora-Flächen.
- Startseite: gestaffelter Einflug der Überschrift, rotierender Farbverlauf um die Suchleiste, Marquee-Band.
- Karten: 3D-Tilt mit Lichtfleck unter dem Mauszeiger, Hover-Anhebung mit Glow.
- Zahlen zählen beim Einblenden hoch (`CountUp`), Elemente erscheinen per Scroll-Reveal (`IntersectionObserver`).
- Charts zeichnen sich ein, Tabellenzeilen laden gestaffelt, Vergleichsbalken wachsen.
- Skeleton-Shimmer beim Laden, Seitenübergang mit leichtem Blur.
- Alles respektiert `prefers-reduced-motion`.

## 7. Offene Punkte (bewusst nicht erfunden)

- R6-Datenquelle: aktuell Mock. Der echte Anbieter wird als weitere `StatsProvider`-Datei ergänzt.
- Rust-Stat-Namen (`kill_player`, `deaths`, `headshot`, `bullet_fired`, `bullet_hit_player`, Präfix `harvest`) stammen aus dem Gedächtnis und sind gegen eine echte Steam-Antwort zu prüfen. Die Rohdaten-Tabelle zeigt immer alle echten Namen.
- Das Fortnite-Antwortformat folgt der öffentlichen Doku von fortnite-api.com, ebenfalls nicht gegen einen Live-Key geprüft.
