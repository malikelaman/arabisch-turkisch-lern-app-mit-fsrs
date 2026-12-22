# Wurzel

Lern-App für Koranarabisch, Hocharabisch und türkische Schriftsprache. Alle Erklärungen sind auf Deutsch. Sie läuft im Browser, lässt sich auf dem iPhone installieren und funktioniert ohne Internet. Der Fortschritt bleibt auf dem Gerät.

## Veröffentlichen (einmalig)

1. Im Repository auf GitHub **Settings → Pages** öffnen.
2. Unter **Build and deployment → Source** den Eintrag **GitHub Actions** wählen.
3. Unter **Actions** den Ablauf „Prüfen und veröffentlichen“ starten (**Run workflow**). Danach läuft er bei jeder Änderung auf `main` von selbst.

Die Adresse lautet dann `https://<name>.github.io/<repository>/`.

## Auf dem iPhone installieren

1. Die Adresse in **Safari** öffnen.
2. **Teilen → Zum Home-Bildschirm** wählen.
3. Die App einmal über das neue Symbol öffnen, solange Internet da ist. Danach geht sie auch offline.

Safari und die installierte App haben getrennten Speicher. Lerne also immer in der installierten App. Der Fortschritt hängt an der Adresse: Beim Umbenennen des Repositorys vorher ein Backup exportieren.

## Entwickeln

| Befehl | Zweck |
|---|---|
| `npm install`, `npm run dev` | lokal starten |
| `npm test` | Tests |
| `npm run build` | Inhalte prüfen, Typen prüfen, bauen |
| `npm run content` | `content/generated/quran.json` neu erzeugen, wenn neue Verse verwendet werden |
| `npm run e2e` | Tageseinheit offline durchspielen (braucht Playwright und vorher `npm run build`) |

- `content/*.json`: Lerninhalte. Koranverse stehen dort nur als Verweis, nie als Text.
- `src/content/schema.ts`: Schema der Inhalte.
- `src/lib/`: Lernlogik ohne Oberfläche.
- `src/lib/db.ts`: Speicherung. Beim Ändern die Hinweise zu Versionen beachten, sonst geht Fortschritt verloren.
- `REVIEW.md`: Inhalte, die noch jemand prüfen sollte.

## Quellen und Lizenzen

- Programm: GPL-3.0-or-later, siehe `LICENSE`.
- Korantext: [quran-json](https://github.com/risan/quran-json) 3.1.2, CC BY-SA 4.0. Textquelle: [The Noble Qur'an Encyclopedia](https://quranenc.com). `package.json` des Pakets nennt CC BY 4.0, die Lizenzdatei CC BY-SA 4.0; hier gilt die strengere.
- Wortanalyse: [quran-morphology](https://github.com/mustafa0x/quran-morphology), bearbeitete Fassung des [Quranic Arabic Corpus](http://corpus.quran.com). Das Repository nennt selbst keine Lizenz. Hinweis des Originals: *Quranic Arabic Corpus (morphology, version 0.4), Copyright (C) 2011 Kais Dukes, License: GNU General Public License.* Das Original erlaubt die Nutzung in Apps mit Quellenangabe und Link, untersagt aber Änderungen an der Datei. Der Corpus baut auf dem Text des [Tanzil-Projekts](https://tanzil.net) auf.
- Schrift: abgeleitet von Amiri Quran, SIL Open Font License 1.1, siehe `public/fonts/OFL.txt` und `scripts/build-font.py`.
- Deutsche Bedeutungen: eigene, sinngemäße Texte, keine anerkannte Koranübersetzung.
