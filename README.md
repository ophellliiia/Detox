# Prozess-Detox

Prototyp eines Innovationswerkzeugs (HTW Berlin, Master, Kurs „Das Neue & seine Feinde“) –
Konzept für den Einsatz bei KPMG. **Kein offizielles KPMG-Angebot.**

Mitarbeitende melden umständliche Arbeitsabläufe – anonym –, machen sie gemeinsam sichtbar,
entwickeln bessere Abläufe und verfolgen deren Umsetzung.

**Online:** https://ophellliiia.github.io/Detox/

## Bereiche

Navigation oben als Roadmap: **Process Report → Process Mapping → Process Lab → Impact Tracker**,
dazu Übersicht und „Meine Prozesse“. Oben rechts wählt man seinen **Fachbereich** – dann zeigen alle
Seiten nur dessen Prozesse.

| Bereich | Was passiert dort |
|---|---|
| **Übersicht** | Fachbereichs-Filter, Kennzahlen, Aktivität im Team, Erklärung der Werkzeuge, Roadmap mit Status-Legende |
| **Process Report** (hervorgehoben) | Forum der Meldungen: Daumen hoch/runter, anonym diskutieren, reagieren. Meldeformular mit Fachbereich, Themengebiet, Art des Problems, größtem Problem und Textbausteinen; bei Marketing Communications optional Bezug zu Podcast, Website, Social Media … |
| **Process Mapping** | Ist-Ablauf Schritt für Schritt; Schritte markieren (Engpass, Wartezeit, Doppelarbeit, Unklar, Überflüssig); Hotspot |
| **Process Lab** | Werkzeugkasten mit 10 Verbesserungsmethoden, Empfehlungen passend zu den Hotspots, Checkliste; Vorher/Nachher-Vergleich |
| **Impact Tracker** | Prioritäten-Ranking mit nachvollziehbarem Score, Umsetzungs-Board, Verlauf; Pflege in der Ansicht „Verantwortliche“ |
| **Meine Prozesse** | Eigene Meldungen mit Status, Fortschritt, Daumen und neuestem Update; wo man mitgemacht hat |
| **Assistent** (unten rechts) | Beantwortet Fragen zum Werkzeug und zu Prozessen (Demo-Modus, KI-Anbindung vorbereitet) |

## Starten

- **Online:** Link oben öffnen.
- **Lokal:** Ordner herunterladen und `index.html` im Browser öffnen. Nichts zu installieren.
- **Login (Demo):** jede gültige E-Mail + Passwort ab 6 Zeichen – oder „Als Gast ansehen“.
  Es wird **nichts** gespeichert oder übertragen. Bitte keine echten Zugangsdaten eingeben.

## Wichtig zu wissen

- **Daten** liegen nur im `localStorage` des jeweiligen Browsers – andere sehen deine Einträge nicht.
- **Anonymität:** Ohne Namen erscheint man mit einem zufälligen Tier-Avatar („Anonymer Panda“).
  Im Prototyp ein Versprechen der Oberfläche; echter Einsatz braucht SSO + Backend mit Datenschutzkonzept.
- **Beispieldaten** sind ausgedacht. Die Schritte des TMT-Talk-Prozesses sind **Annahmen** als Startpunkt.
- **Fachbereiche** sind an kpmg.com angelehnt (Audit, Tax, Consulting, Deal Advisory, Legal) und um interne
  Funktionen ergänzt (Marketing Communications, HR, IT, Finance, Property & Facility Management, Risk & Compliance).
- **Podcasts:** Titel, Beschreibungen und Links stammen von kpmg.com (Stand Dezember 2026). Sie erscheinen nur
  bei Meldungen aus Marketing Communications. Der Spotify-Player lädt erst nach Klick auf „Play“.
- **KI-Assistent:** antwortet derzeit lokal mit festen Regeln (kostenlos). Die Anbindung an eine KI-API
  ist in `js/assistant.js` vorbereitet (`AI_CONFIG`) – sie braucht einen eigenen Server (Proxy), damit der
  API-Schlüssel nie im Browser oder im Repository landet. Kostenbremse: max. Anfragen pro Sitzung,
  Monatslimit im Proxy; bei Ausfall antwortet der Assistent lokal.

## Aufbau

```
index.html            Gerüst: Login-Bereich, Kopfleiste mit Roadmap-Navigation, mobile Leiste, Skripte
css/tokens.css        ALLE Farben, Schriften, Abstände als CSS-Variablen (Design hier anpassen)
css/base.css          Reset, Typografie, Barrierefreiheit
css/layout.css        Login, Kopfleiste, Roadmap-Navigation, responsives Verhalten
css/components.css    Buttons, Karten, Chips, Avatare, Daumen, Legende, Kommentare, Assistent …
css/views.css         Seiten-spezifische Gestaltung
js/data.js            Beispieldaten, Podcasts, Berechnungen, Speichern
js/ui.js              Wiederverwendbare Bausteine (Avatar, Daumen, Aktivität, Legende, Zeitstrahl …)
js/auth.js            Login (Demo)
js/views/*.js         Je eine Datei pro Bereich (inkl. mine.js = Meine Prozesse)
js/actions.js         Klicks und Formulare
js/assistant.js       KI-Assistent (+ vorbereitete API-Anbindung)
js/app.js             Router und Start
fonts/                Schrift „Inter“ (SIL Open Font License), lokal eingebunden
vendor/lucide.min.js  Icon-Set Lucide (ISC-Lizenz), lokal eingebunden
docs/                 Brief und Skript für den Nutzertest
```

Reines HTML, CSS und JavaScript – kein Build-Schritt. Schrift und Icons liegen im Projekt,
es werden keine externen Server aufgerufen (außer beim Abspielen eines Podcasts).

### Berechnungen

- **Aufwand pro Jahr** = Minuten pro Durchlauf × Durchläufe pro Jahr × Betroffene ÷ 60
  (täglich 220, wöchentlich 48, monatlich 12, quartalsweise 4, jährlich 1)
- **Priorität (0–100)** = Nutzen (max. 50) + Zustimmung (max. 30, Daumen hoch minus runter) + Aufwand (niedrig 20, mittel 12, hoch 5)

### Barrierefreiheit

Tastaturbedienung mit sichtbarem Fokus, „Zum Inhalt springen“-Link, ARIA-Beschriftungen für
Icon-Buttons und Avatare, Fehlermeldungen direkt am Feld, ausreichende Kontraste, reduzierte
Animationen bei entsprechender Systemeinstellung.
