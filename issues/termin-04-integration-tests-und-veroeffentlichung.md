# Termin-Ablauf, Website-Verträglichkeit und Pages-Veröffentlichung absichern

**Parent-Issue:** [#20 – Termine über GitHub Issue Form erfassen und automatisch in Termine.json übernehmen](https://github.com/tanjakruegerbgt/website-svog-pyrbaum/issues/20)  
**Vorgeschlagenes Label:** `enhancement`  
**Abhängigkeiten:** [termin-01-datenstruktur-und-optionale-angaben.md](termin-01-datenstruktur-und-optionale-angaben.md), [termin-02-issue-form-und-auswertung.md](termin-02-issue-form-und-auswertung.md), [termin-03-workflow-branch-und-pull-request.md](termin-03-workflow-branch-und-pull-request.md)

## Ziel

Der vollständige Ablauf vom Formular bis zum veröffentlichten Termin soll getestet und dokumentiert werden. Bestehende Terminansichten, Trainingsdaten und der GitHub-Pages-Veröffentlichungsweg müssen unverändert funktionieren.

## Anforderungen

- Bestehende Tests werden um Integrationsfälle für die Terminverarbeitung erweitert. GitHub-Schreiboperationen werden in automatisierten Tests simuliert.
- Der Termin-PR wird nur nach erfolgreichem Test- und Build-Lauf erstellt.
- Die produktive Veröffentlichung bleibt beim bestehenden GitHub-Pages-Workflow. Es wird kein zweiter produktiver Veröffentlichungsweg angelegt.
- Die README dokumentiert das Formular, die Bearbeitung ungültiger Eingaben, Wiederholungsläufe, PR-Prüfung und Fehlerbehandlung.
- Der vollständige Ablauf wird kontrolliert mit einem Test-Issue geprüft.

## Akzeptanzkriterien

- [ ] `npm test` und `npm run build` laufen sowohl mit einem neuen Termin als auch mit ausschließlich ausgefüllten Pflichtfeldern erfolgreich.
- [ ] Tests decken ungültige Eingaben, Wiederholungsläufe, Teilfehler und zwischenzeitliche Änderungen auf `main` ab.
- [ ] Mehrere Termin-PRs können ohne Datenverlust zusammengeführt werden; Konflikte werden nicht durch Überschreiben bestehender Termine aufgelöst.
- [ ] Sortierung, Vergangenheitsfilter, Zeitzone Europa/Berlin, Startseitenlimit und nächste Veranstaltung funktionieren weiterhin.
- [ ] Training und Trainingspausen bleiben unverändert funktionsfähig.
- [ ] Optionale Angaben und Sonderzeichen sind auf Startseite, Terminübersicht und im Termin-Dialog lesbar; die Ansicht ohne JavaScript bleibt nutzbar.
- [ ] Die Darstellung wurde auf Smartphone- und Desktopgröße geprüft.
- [ ] Vor dem Merge erfolgt keine produktive Veröffentlichung des neuen Termins.
- [ ] Nach einem kontrollierten Merge startet der bestehende Pages-Workflow und der Termin erscheint entsprechend der vorhandenen Datums- und Anzeigelogik auf der Website.
- [ ] Das separate Dev-Deployment bleibt unverändert.

## Betroffene Bereiche

`tests/events.test.js`, `tests/build.test.js`, `README.md`, `scripts/build.js`, `js/events.js`, `index.html`, `termine/index.html` sowie bestehende und neue Workflows.
