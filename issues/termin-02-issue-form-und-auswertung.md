# Issue Form zur Terminerfassung mit robuster Auswertung bereitstellen

**Parent-Issue:** [#20 – Termine über GitHub Issue Form erfassen und automatisch in Termine.json übernehmen](https://github.com/tanjakruegerbgt/website-svog-pyrbaum/issues/20)  
**Vorgeschlagenes Label:** `enhancement`  
**Abhängigkeiten:** [termin-01-datenstruktur-und-optionale-angaben.md](termin-01-datenstruktur-und-optionale-angaben.md)

## Ziel

Ein verständliches GitHub Issue Form soll die Angaben für einen neuen Vereinstermin erfassen. Eine testbare Auswertung soll dessen Inhalt in den mit Issue #20 vereinbarten Datensatz überführen.

## Anforderungen

- Das Formular wird unter `.github/ISSUE_TEMPLATE/termin.yml` angelegt und heißt „Termin hinzufügen“.
- Der Issue-Titel wird mit `[Termin]` vorbelegt; das Formular weist das Label `termin` zu.
- Es enthält die Felder:
  - Titel: Pflichtfeld
  - Datum: Pflichtfeld mit Formatvorgabe `DD.MM.YYYY`
  - Uhrzeit: optional, mit eindeutigem Formatbeispiel `HH:MM`
  - Veranstaltungsort: optional
  - Beschreibung: optional
- Feldüberschriften und Auswertung sind aufeinander abgestimmt. Fehlende optionale Antworten und von GitHub eingefügte Leerwertmarkierungen werden normalisiert.
- Für den Veranstaltungstitel wird das Formularfeld verwendet, nicht der frei editierbare Issue-Titel.
- Die Auswertung wird in testbarem JavaScript und möglichst ohne zusätzliche Abhängigkeiten umgesetzt.
- Der Formularhinweis macht deutlich, dass die Angaben nach Freigabe öffentlich auf der Vereins-Homepage erscheinen können und keine vertraulichen Daten eingetragen werden sollen.

## Akzeptanzkriterien

- [ ] Das Formular enthält alle fünf Felder mit passenden Pflichtfeldkennzeichnungen und verständlichen Beispielen.
- [ ] Das Label `termin` ist im Repository verfügbar und wird beim Erstellen des Formular-Issues zugewiesen.
- [ ] Gültige Eingaben ergeben genau einen Datensatz gemäß der in Issue #20 und dem abhängigen Datenstruktur-Issue festgelegten Zuordnung.
- [ ] Fehlende oder leere Pflichtangaben sowie ungültige Datums- und Uhrzeitwerte werden mit feldbezogenen, verständlichen Fehlern zurückgewiesen.
- [ ] Fehlende optionale Felder werden korrekt behandelt.
- [ ] Mehrzeilige Beschreibungen, Umlaute und Sonderzeichen sind durch Tests abgedeckt.
- [ ] Nicht erkannte oder mehrdeutige Formularabschnitte führen nicht dazu, dass falsche Werte als Termindaten übernommen werden.
- [ ] Issue-Inhalte werden ausschließlich als Daten verarbeitet und nicht als ausführbarer Code behandelt.

## Betroffene Bereiche

`.github/ISSUE_TEMPLATE/termin.yml`, die JavaScript-Auswertung und passende Tests.
