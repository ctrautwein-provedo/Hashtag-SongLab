# 🎸 #Hashtag SongLab

Kollaborative Songwriting-Webanwendung für die Gemeindeband **#Hashtag** der Marienkirche Leipzig-Stötteritz.

## Funktionen im Überblick

* **Song-Board & Lebenszyklus:** Songs wandern von **💡 Funke** → **✍️ Im Bau** → **🎸 Probenreif** → **🎤 Live-Ready**, inkl. Suche, Status-Filter, Aktivitäts-Feed und 1-Klick-Teilen-Link für eure Bandgruppe.
* **Baustein-Texteditor mit Versionierung:** Intro, Strophe, Pre-Chorus, Refrain, Bridge, Outro & Instrumental – jede Bearbeitung speichert automatisch eine Version mit Autor, Zeitstempel, Änderungsnotiz, **farblicher Diff-Ansicht** und **1-Klick-Wiederherstellen**.
* **Optionales ChordPro & Transponieren:** Einfach normalen Text schreiben oder Akkorde in eckigen Klammern (`[G]`, `[Am]`) einfügen – inklusive Transponier-Steuerung und Schnell-Button **🎷 Klarinette in B (+2)**.
* **Kommentare & Text-Alternativen:** Feedback direkt an einzelnen Bausteinen hinterlassen oder eine Text-Alternative vorschlagen, die mit einem Klick übernommen werden kann.
* **Medien-Hub:** Upload von **MP3 / M4A / WAV**, **PDF**, **Text** und **MusicXML (.xml / .musicxml)** plus **Mikrofon-Direktaufnahme im Browser**, **Audio-Wellenform mit Zeitstempel-Kommentaren**, **MusicXML-Notenviewer** und PDF-Vorschau.
* **Kooperative Gamification:** Gemeinsames Band-Level, offene Band-Quests (*„Gesucht: 2. Strophe“*), Abzeichen (*Funken-Zünder*, *Brückenbauer*, *Sprachmemo-Held*, …), Kudos/Props (*🔥*, *🎸*, *🎻*) und automatische Album-Credits.
* **Hell- & Dunkelmodus** und **Mobile-First** für Proberaum & unterwegs.

---

## 1. Sofort lokal ausprobieren (Demo-Modus)

Ohne jede Konfiguration startet die App automatisch im **interaktiven Demo-Modus** (Daten werden lokal im Browser gespeichert, oben rechts kannst du zwischen Bandmitgliedern wechseln):

```bash
npm install
npm run dev
```

Danach im Browser `http://localhost:3000` öffnen.

---

## 2. Live-Betrieb mit Supabase + Vercel (kostenlos im Free Tier)

### Schritt A: Supabase einrichten
1. Auf [supabase.com](https://supabase.com) ein neues Projekt erstellen (Region **EU Central / Frankfurt** empfohlen).
2. Im Supabase Dashboard unter **SQL Editor** nacheinander `supabase/migrations/001_initial_schema.sql`, `supabase/migrations/002_backups.sql` und `supabase/migrations/003_profile_signup_trigger.sql` ausführen.
   - Das legt alle Tabellen, Row-Level-Security-Regeln, die Einladungscode-Prüfung, den automatischen Profil-Trigger bei Registrierung, den Storage-Bucket `song-media` sowie die Admin-Backup-Tabelle und den privaten Bucket `song-backups` an.
3. Unter **Project Settings → API** die `Project URL` und den `anon public` Key kopieren.
4. Optional: Erste Admin-Accounts nach der Registrierung in der Tabelle `profiles` auf `role = 'admin'` setzen (danach können Admins weitere Rollen & den Einladungscode direkt in der App unter **Profil & Band** verwalten).

### Schritt B: E-Mail-Benachrichtigungen (optional mit Resend)
1. Kostenlosen Account bei [resend.com](https://resend.com) anlegen und API-Key erstellen.
2. `RESEND_API_KEY` und `RESEND_FROM_EMAIL` in den Umgebungsvariablen hinterlegen.

### Schritt C: Auf Vercel deployen
1. Repository zu GitHub pushen und bei [vercel.com](https://vercel.com) importieren.
2. Umgebungsvariablen aus `.env.example` in Vercel eintragen:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_APP_URL` (z. B. `https://hashtag-songlab.vercel.app`)
   - optional `RESEND_API_KEY` & `RESEND_FROM_EMAIL`
3. Deploy klicken – fertig!
