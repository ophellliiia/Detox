# Prozess-Detox

Prototyp eines Innovationswerkzeugs (HTW Master, Kurs „Das Neue & seine Feinde“).
Mitarbeitende melden umständliche Arbeitsabläufe – anonym –, machen sie gemeinsam sichtbar,
entwickeln bessere Abläufe und verfolgen deren Umsetzung.

## Die vier Bereiche

| Nr. | Bereich | Was passiert dort |
|---|---|---|
| 01 | **Process Report** | Problematischen Prozess melden, Meldungen durchsuchen, „Betrifft mich auch“ abstimmen, kommentieren |
| 02 | **Process Mapping** | Ist-Ablauf Schritt für Schritt erfassen; Schritte als Engpass, Wartezeit, Doppelarbeit, Unklar oder Überflüssig markieren; Hotspot erkennen |
| 03 | **Process Lab** | Verbesserten Ablauf auf Basis des Ist-Ablaufs entwickeln, Live-Vorher/Nachher-Vergleich, Vorschläge unterstützen, diskutieren und weiterentwickeln |
| 04 | **Impact Tracker** | Nachvollziehbares Prioritäten-Ranking, Umsetzungs-Board, Status und Verlauf pflegen (Ansicht „Verantwortliche“) |

Alle Beiträge sind ohne Namen möglich und erscheinen dann als „Anonym“.

## Starten

**Online:** https://ophellliiia.github.io/Detox/

**Lokal:** Ordner herunterladen und `index.html` im Browser öffnen. Es muss nichts installiert werden.

Oben rechts lässt sich die Ansicht zwischen **Mitarbeitende** und **Verantwortliche** wechseln.
Unten auf der Seite setzt „Demo-Daten zurücksetzen“ alles auf den Ausgangszustand.

## Wichtig zu wissen

- **Daten:** Alles wird nur im `localStorage` des jeweiligen Browsers gespeichert. Es gibt keinen Server –
  andere Personen sehen deine Einträge nicht.
- **Beispieldaten:** Die Firma „Nordlicht GmbH“ und alle Meldungen sind ausgedacht.
- **Anonymität** ist im Prototyp ein Versprechen der Oberfläche. Für einen echten Einsatz bräuchte es ein
  Backend mit durchdachtem Datenschutzkonzept.
- Bitte keine echten Personen- oder Firmendaten eintragen.

## Aufbau

```
index.html        Seitengerüst, Navigation
css/styles.css    Gestaltung (Weiß & Dunkelblau)
js/data.js        Beispieldaten, Berechnungen (Zeitersparnis, Priorität), Speichern
js/app.js         Seiten der vier Bereiche und Bedienung
docs/             Brief und Skript für den Nutzertest
```

Reines HTML, CSS und JavaScript – keine Frameworks, keine Abhängigkeiten, kein Build-Schritt.

### Berechnungen

- **Aufwand pro Jahr** = Minuten pro Durchlauf × Durchläufe pro Jahr × Anzahl Betroffene ÷ 60
  (täglich = 220, wöchentlich = 48, monatlich = 12, quartalsweise = 4, jährlich = 1 Durchläufe)
- **Priorität (0–100)** = Nutzen (max. 50, eingesparte Stunden relativ zur besten Idee)
  \+ Zustimmung (max. 30, Stimmen relativ zum Spitzenreiter) + Aufwand (niedrig 20, mittel 12, hoch 5)
