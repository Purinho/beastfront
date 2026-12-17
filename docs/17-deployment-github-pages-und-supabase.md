[← Zurück zur Übersicht](./README.md) | **Status:** Aktiv (Stand: 2026-12-17)

# 17 – Deployment auf GitHub Pages & Supabase-Einrichtung

Diese Anleitung beschreibt den Go-Live von **Beastfront** unter **`https://purinho.github.io/beastfront/`** inklusive Live-PvP über das vorhandene Supabase-Projekt.

---

## 1. GitHub Repository einrichten

1. **GitHub Pages aktivieren**:
   - Im Repository `Purinho/beastfront` öffnen: **Settings → Pages**
   - Unter **Build and deployment → Source** auswählen: **GitHub Actions**
2. **Supabase-Variablen hinterlegen** *(öffentliche Client-Werte, niemals den `service_role`-Key eintragen)*:
   - Öffnen: **Settings → Secrets and variables → Actions → Variables**
   - Zwei Repository-Variables anlegen:
     - `VITE_SUPABASE_URL` → deine Supabase Project URL (z. B. `https://<project-ref>.supabase.co`)
     - `VITE_SUPABASE_ANON_KEY` → dein Supabase `anon` / `publishable` Key

---

## 2. Vorhandenes Supabase-Projekt vorbereiten

1. **Anonymous Sign-Ins aktivieren**:
   - Im Supabase Dashboard: **Authentication → Providers → Anonymous Sign-Ins** aktivieren und speichern.
   - *(Ohne diese Option schlägt `ensureAnonymousSession()` beim Live-PvP fehl.)*
2. **Datenbank-Migrationen ausführen**:
   - Entweder per Supabase CLI im Projekt-Root:
     ```bash
     supabase link --project-ref <DEIN_PROJECT_REF>
     supabase db push
     ```
   - Oder manuell im Supabase **SQL Editor** nacheinander ausführen:
     1. `supabase/migrations/0001_phase7_pvp.sql`
     2. `supabase/migrations/0002_live_pvp.sql`
3. **Edge Functions für Live-PvP deployen**:
   ```bash
   supabase functions deploy live-create-room
   supabase functions deploy live-join-room
   supabase functions deploy live-matchmake
   supabase functions deploy live-submit-turn
   ```
   *(Hinweis: `SUPABASE_URL`, `SUPABASE_ANON_KEY` und `SUPABASE_SERVICE_ROLE_KEY` stehen Edge Functions in Supabase automatisch zur Verfügung.)*

---

## 3. Veröffentlichen & Verifizieren

1. Änderungen prüfen (inkl. Pre-Push-Prüfung auf Secrets/lokale Pfade), committen und nach `main` pushen (oder den Workflow **Deploy Beastfront to GitHub Pages** unter **Actions** manuell über *Run workflow* starten).
2. Nach grünem Workflow-Lauf öffnen:
   - `https://purinho.github.io/beastfront/`
3. Kurzcheck nach dem Deployment:
   - Startseite, Karten-Artworks, PWA-Manifest und Service Worker laden ohne 404-Fehler im Subpfad `/beastfront/`.
   - Im **Kolosseum (PvP-Arena)** ist der **Live-PvP-Status online** (kein Offline-Fallback-Hinweis).
   - Ein **Freundes-Duell-Einladungslink** (`https://purinho.github.io/beastfront/?room=BAER-42`) öffnet direkt den Beitritt.

---

## 4. Aktueller Funktionsumfang vs. nächster Ausbauschritt

- **Direkt live nach diesem Setup:**
  - Vollständige Web-App + PWA auf GitHub Pages (`/beastfront/`)
  - **1vs1 Live-PvP** (Online-Matchmaking mit 25-s-Zündschnur & 6 Tier-Emotes, **Freundes-Duell** per Tiercode) über **Supabase Anonymous Auth + Realtime + 4 Edge Functions**
- **Nächster Ausbauschritt (Phase 7 Cloud-Save & Online-Seasons):**
  - Serverseitig gesteuerte **Seasons & BGE-Rotation** aus `public.seasons` (aktuell liest der Client noch `ACTIVE_PVP_SEASON` statisch aus `src/data/pvpSeason.ts`)
  - **Cloud-Save-Sync** (`profiles.save_data`) sowie **echte Online-Async-PvP-Gegner & Rangliste** über Edge Functions (`start-pvp-match` / `submit-pvp-replay` gegen `defense_decks` und `leaderboard_public`)
