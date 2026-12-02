# Termin-Datenübernahme mit optionalen Angaben kompatibel machen

**Parent-Issue:** [#20 – Termine über GitHub Issue Form erfassen und automatisch in Termine.json übernehmen](https://github.com/tanjakruegerbgt/website-svog-pyrbaum/issues/20)  
**Vorgeschlagenes Label:** `enhancement`  
**Abhängigkeiten:** Keine

## Ziel

Neue Einzelveranstaltungen sollen in der bestehenden `termine.json` gespeichert und von der Website verarbeitet werden können, ohne die vorhandene JSON-Struktur oder bestehende Termine zu verändern. Uhrzeit, Beschreibung und Veranstaltungsort müssen optional bleiben können.

## Anforderungen

- Die bestehende kleingeschriebene Datei `termine.json` ist der verbindliche Speicherort.
- Die vorhandene Struktur mit `training` und `events` bleibt unverändert. Ein Termin wird als Eintrag in `events` ergänzt.
- Die vorhandenen Felder werden weiterverwendet:
  - Titel → `title`
  - Datum → `date` im vorhandenen ISO-Format `YYYY-MM-DD`
  - Uhrzeit und Beschreibung → `details`
  - Veranstaltungsort → `location`
- Die Umsetzung legt eine konsistente Darstellung für Uhrzeit und Beschreibung in `details` fest. Vorgeschlagene Konvention: `HH:MM Uhr` und Beschreibung werden lesbar miteinander verbunden.
- Fehlende optionale Angaben erzeugen keine erfundenen Standardwerte oder leeren Absätze auf der Website.
- Ungültige Kalenderdaten werden abgewiesen; gültige Schaltjahresdaten werden akzeptiert.
- Die bestehende HTML-Ausgabe und ihr Escaping bleiben sicher.

## Akzeptanzkriterien

- [ ] Ein Termin mit nur Titel und Datum lässt sich in der vorhandenen Struktur speichern und rendern.
- [ ] Alle Kombinationen aus optionaler Uhrzeit, Beschreibung und Veranstaltungsort werden einheitlich dargestellt.
- [ ] Datumswerte werden korrekt in `YYYY-MM-DD` überführt; unmögliche Kalenderdaten werden abgewiesen.
- [ ] Die Veranstaltungsvalidierung akzeptiert fehlende optionale Werte, ohne ungültige Pflichtwerte durchzulassen.
- [ ] Beim Ergänzen eines Termins bleiben `training` und alle vorhandenen Veranstaltungen unverändert.
- [ ] Die aktualisierte Datei ist gültiges JSON und kann vom bestehenden Build verarbeitet werden.
- [ ] Automatisierte Tests decken Feldzuordnung, optionale Angaben, Datumsgrenzen und sichere Textausgabe ab.

## Betroffene Bereiche

`termine.json`, `scripts/events.js`, `tests/events.test.js`, `scripts/build.js` und gegebenenfalls `README.md`.
