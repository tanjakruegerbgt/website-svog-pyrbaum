# Termin-Issue sicher und idempotent als Pull Request verarbeiten

**Parent-Issue:** [#20 – Termine über GitHub Issue Form erfassen und automatisch in Termine.json übernehmen](https://github.com/tanjakruegerbgt/website-svog-pyrbaum/issues/20)  
**Vorgeschlagenes Label:** `enhancement`  
**Abhängigkeiten:** [termin-01-datenstruktur-und-optionale-angaben.md](termin-01-datenstruktur-und-optionale-angaben.md), [termin-02-issue-form-und-auswertung.md](termin-02-issue-form-und-auswertung.md)

## Ziel

Ein gültiges Termin-Formular-Issue soll automatisch zu einem überprüfbaren Pull Request gegen `main` führen. Ungültige oder wiederholt verarbeitete Eingaben dürfen weder einen falschen Termin noch zusätzliche Branches oder Pull Requests verursachen.

## Anforderungen

- Ein neuer Workflow unter `.github/workflows/` verarbeitet neu erstellte Termin-Issues. Andere Issues werden ohne Schreiboperation übersprungen.
- Formularfelder, Pflichtwerte und Datenformate werden vor jeder Branch-Erstellung validiert.
- Issue-Inhalte werden über Eventdaten beziehungsweise die GitHub-API als nicht vertrauenswürdige Daten gelesen. Sie dürfen nicht in Shell-Befehle oder ausführbaren Skriptcode eingebettet werden.
- Die Verarbeitung erfolgt möglichst mit JavaScript beziehungsweise `actions/github-script` und ohne unnötige neue Abhängigkeiten.
- Workflow- und Job-Berechtigungen werden explizit sowie auf das notwendige Minimum beschränkt. Es erfolgt kein direkter Commit auf `main` und kein automatisches Mergen.
- Erst nach erfolgreicher Validierung wird ein Branch auf Basis des dann aktuellen `main` erstellt. Der Branch-Name ist aussagekräftig, sicher bereinigt und enthält die Issue-Nummer, damit gleichnamige Termine nicht kollidieren.
- Nur `termine.json` wird geändert. Der bestehende JSON-Aufbau und alle vorhandenen Einträge bleiben erhalten.
- Vor dem Commit wird die aktualisierte JSON-Datei syntaktisch und gemäß der vorhandenen Terminstruktur geprüft.
- Der Pull Request wird gegen `main` erstellt. Titel und Beschreibung nennen den Termin übersichtlich und referenzieren das Ursprungs-Issue.
- Die Issue-Nummer dient als stabile Verarbeitungsidentität, ohne neue JSON-Felder einzuführen. Wiederholte Läufe dürfen keinen doppelten Eintrag erzeugen.
- Gleichzeitige Läufe für dasselbe Issue werden serialisiert oder anderweitig zuverlässig gegen Doppelverarbeitung abgesichert.
- Erst nach erfolgreicher PR-Erstellung erhält das Issue einen Kommentar mit PR-Link und das Label `termin-in-bearbeitung`.
- Validierungs- und Verarbeitungsfehler werden nachvollziehbar im Issue kommentiert. Fehlerdetails dürfen keine Zugangsdaten oder ungeprüften Rohinhalte offenlegen.

## Akzeptanzkriterien

- [ ] Ungültige Eingaben erzeugen einen verständlichen Fehlerkommentar, aber weder Branch noch Commit oder Pull Request.
- [ ] Ein gültiger Erstlauf erstellt einen Branch vom aktuellen `main` und genau einen passenden PR gegen `main`.
- [ ] Der PR-Diff enthält ausschließlich den neuen Veranstaltungseintrag in `termine.json`; bestehende Daten bleiben unverändert.
- [ ] Gleichzeitige oder wiederholte Läufe erzeugen weder doppelte Termine noch zusätzliche Branches oder Pull Requests.
- [ ] Ein bereits gemergter PR führt bei erneutem Lauf nicht zu einem weiteren Eintrag.
- [ ] Geschlossene, nicht gemergte PRs werden nicht stillschweigend durch neue PRs ersetzt; der Zustand wird verständlich gemeldet.
- [ ] Ein bereits vorhandener gleichwertiger Termin wird nachvollziehbar behandelt. Ein gleicher Titel allein gilt nicht als ausreichender Duplikatnachweis.
- [ ] Kommentar und Statuslabel werden erst nach erfolgreicher PR-Erstellung gesetzt; Wiederholungsläufe vervielfachen Rückmeldungen nicht unnötig.
- [ ] Fehlende Berechtigungen und Fehler bei Branch-, Commit- oder PR-Erstellung werden im Issue gemeldet, soweit der Issue-Zugriff noch verfügbar ist; andernfalls bleibt der Fehler im Actions-Lauf sichtbar.
- [ ] Die erforderliche Repository-Einstellung zur PR-Erstellung durch GitHub Actions ist dokumentiert.

## Sicherheits- und Governance-Anforderungen

- Alle Schnittstelleneingaben werden unabhängig von der Formularvalidierung erneut format- und fachlich geprüft (**DR-023**).
- Angreiferkontrollierte Issue-Inhalte werden nicht dynamisch als Code oder Befehl ausgeführt (**DR-309**).
- Nicht vertrauenswürdige Texte werden vor einer HTML-Ausgabe kontextgerecht behandelt; unsichere DOM- oder HTML-Ausgabe wird vermieden (**DR-272**).

## Betroffene Bereiche

`.github/workflows/`, JavaScript-Verarbeitung und Tests; gegebenenfalls die Repository-Einstellung zum Erstellen von Pull Requests durch Actions.
