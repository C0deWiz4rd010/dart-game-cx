# Phase S: Karriere und Freischaltungen (dart-game-cx)

## Context
Die Karrierelogik (Kneipe → Verein → Stadtmeisterschaft, Münzen, Freischaltungen) ist fertig und getestet, im Spiel aber nirgends zu sehen. Zehn Dart-Sets sind gesperrt, und nur eines davon ist bisher erreichbar. Phase S baut den Bildschirm „Karriere“ und schließt die Logik an. Danach ist der Weg vom ersten Stammgast bis zum Pokal spielbar, und jedes Set lässt sich bekommen.

Grundlage: `.uebergabe/AUFTRAG.md`, Start vom aktuellen `develop` (4bbbd4c, sauber, gleich GitHub). Nur Phase S. Nicht vorziehen: Tagesziele, Erfolge, Statistikseite (W), neue Modi (V).

## Vorab
- Mein Dev-Server aus Phase P läuft noch (Port 4185, PID 25504). Prozess prüfen und beenden, dann neuen Server auf 4184 starten.
- `git flow feature start s-karriere`.
- Diesen Plan als `docs/plan-s-karriere.md` ins Projekt legen. **Nicht** `docs/PLAN.md`: Unter Windows ist das dieselbe Datei wie der Gesamtplan `docs/plan.md`.

## Umsetzung

### 1. Karriere-Match finden und genau einmal buchen
`src/game/career/career.ts`, rein und testbar:
- `matchById(career, matchId)` sucht in `openMatches`. Die `matchId` (`ladder:heinz:0`, `cup:7:1`) steht schon im gesicherten Match, das Speicherformat bleibt also gleich.
- `bookById(save, matchId, legs, day)` ruft `bookMatch` nur auf, wenn das Match noch offen ist, sonst `null`. Ein Sieg oder Turniermatch zählt so auch mit zweitem Tab nur einmal.
- `nextMatch(career, played)` für den Hauptknopf der Ergebniskarte: Revanche gegen denselben Gegner oder nächste Turnierrunde.

`src/game/GameApp.ts`:
- `playCareer(matchId)` startet über `matchById` + `careerConfig`. `open()` merkt sich den Gegner, `resume()` findet ihn über die `matchId` wieder.
- Gebucht wird in `onFlow` bei Phase `result`, **nach** `count()` (`bookRecord`) und innerhalb von `store.update`, also bevor die Karte nach 1,4 s erscheint. Schließen direkt beim Ergebnis verliert nichts.
- `rematchConfig` bleibt nur für freie Spiele.

### 2. Gäste und Rückkehrer zeigen
- `RivalShow.load/present` und `Rival.load` bekommen Figur **und** Farben. `Rival` vergleicht beides, sonst bliebe Heinz beim Wechsel zu Paul stehen. `CharacterLibrary.create` kann die Palette schon, sie muss nur mit den Grundfarben der Figur gemischt werden (fehlende Felder würden sonst grau).
- Auftritt: Gäste bekommen ihren eigenen Vorstellungstext aus `careerDe.opponents`, nicht den der Grundfigur.
- Gäste werfen ein eigenes Dart-Set: neues Feld in `OPPONENTS` (`career/ladder.ts`), genutzt in `GameApp.dartOf`.
- Alle Farbfelder, die `ladder.ts` umfärbt, sind in den sechs Modellen vorhanden (an den GLB-Dateien geprüft). Bei Dr. Frost betreffen sie nur kleine Flächen unter dem Kittel. Im Bild prüfen und bei Bedarf die Farben in `ladder.ts` nachschärfen.
- Porträts: neues Skript `tools/characters/portraits.mjs` nimmt mit der echten Figur Bilder für 6 Gäste × 2 und 6 Rivalen × 2 weitere Outfits auf (24 WebP, je etwa 6 KB). Fehlt eines, bleibt der Anfangsbuchstabe.

### 3. Bildschirm „Karriere“
Neu: `src/ui/screens/career.ts`, angemeldet in `Shell.ts`, Stile in `screens.css`. `createFrame`, `button`, `h` und das Muster der Gegnerleiste werden wiederverwendet, `face` wandert aus `opponents.ts` in eine gemeinsame Datei.
- Oben: Münzen, Pokale, die drei Stufen mit Fortschritt („2 von 3 geschlagen“).
- Leiste der offenen Gegner mit Porträt, Stärke, Zuwachs und Haken für Geschlagene. Die Auswahl stellt den Gegner in seinen heutigen Farben in die Kneipe.
- Darunter Vorstellung, Regeln des Matches, mögliche Münzen und ein fester Startknopf.
- Ab Stufe Stadt: „Turnier beginnen“, dann der Turnierbaum mit drei Runden und Ergebnissen. Er passt ohne Querblättern auf 320 px und ist für Vorleseprogramme eine Liste je Runde.
- `AppPort` bekommt `playCareer(matchId)`, `preview` nimmt auch einen Gegner mit Farben.
- Startseite: Kachel „Karriere“ über die ganze Breite mit Stufe und Münzen. „Weiterspielen“ nennt bei Karriere-Matches den Gegner.

### 4. Ergebniskarte und Rückweg
- Zusätzliche Zeilen: Münzen fürs Match, Münzen für 180er und hohe Finishes, Aufstieg, freigespielte Sets mit Namen, Pokalsieg. Bei einer Niederlage der vorhandene Text „Du behältst alles“.
- Hauptknopf je nach Lage: „Revanche“, „Weiter: Halbfinale“ oder „Zur Karriere“. Nach Aufstieg oder Turnierende immer „Zur Karriere“.
- `Router` bekommt `backTo(id)`: einen Schritt zurück, wenn man von dort kam, sonst ersetzt der Bildschirm das Match. So führt die Zurück-Taste nie in ein beendetes Match.

### 5. Kaufen und Werkstatt
- `flight:`-Einträge und ihre Namen fallen weg, das Flight-Bild gehört seit P zum Set.
- `outfit:` und `geste:` bleiben als Daten für M und U, werden aber nirgends angeboten.
- Gekauft wird weiter nur in der Werkstatt. Der Satz „kommt mit einem späteren Update“ entfällt, dafür führt ein Knopf zur Karriere, und der Münzhinweis nennt auch Karriere-Matches.

## Vorläufige Entscheidungen [DU], kommen in `docs/entscheidungen.md`
- Sieg 10 + Stärke des Gegners, Niederlage 5, Turnier 250 Münzen. Alle kaufbaren Sets zusammen kosten 1.860.
- Rückkehrer +4 je Niederlage, höchstens +20.
- Aufgeben oder Verwerfen bucht nichts, auch im Turnier. Die Runde bleibt offen und beginnt neu. Folge: Ein drohendes Aus lässt sich umgehen.
- Freie Spiele zählen nicht für die Karriere und zeigen die Gegner in ihren ersten Farben.
- Die erste Auslosung ist für alle gleich (Startwert ist ein Zähler).

## Reihenfolge und Commits
1. Logik, Buchen, Tests · 2. Figuren, Farben, Porträts · 3. Bildschirm, Karte, Werkstatt · 4. Prüfung und Doku (`entscheidungen.md`, `architektur.md`). Je Punkt ein Commit mit Co-Authored-By-Zeile.

Danach `git flow feature finish s-karriere` nach `develop` und `develop` pushen. Kein `main`, kein Release, kein Tag. Keine Downloads nötig. Dann anhalten und berichten.

## Prüfung
- **Tests:** `matchById`/`bookById` (Sieg genau einmal, Match nach Speichern und Laden wiedergefunden, veraltetes Match bucht nichts), echter Durchlauf mit `MatchRunner` bis zur Buchung, `nextMatch`, `Router.backTo`, Farbmischung, jedes Set erreichbar, jeder Gegner hat Text und gültiges Set. Bestehende Tests mit `flight:` umstellen.
- `npx vitest run` in zwei parallelen Teilen, `npm run typecheck`, `npm run build`.
- **Browser** (`CHROME_CPU=1`, 390×844, 320×568, 844×390, 1280×800), mit echten Würfen über den Ablauf im Zeitraffer: Sieg, Niederlage, Aufstieg, Turnier bis zum Pokal, Ausscheiden, Kauf in der Werkstatt.
- **Störfälle:** Neuladen mitten im Match, Schließen direkt beim Ergebnis, Verwerfen, doppelt tippen, zweiter Tab, „Alles zurücksetzen“ im Match. Jeweils Münzen und Siege vergleichen.
- **Bilder ansehen:** alle Gäste und Rückkehrer, Turnierbaum, Ergebniskarten. Budget mit `?debug` (90 Zeichenaufrufe, 120.000 Dreiecke).
- Dev-Server am Ende über die Prozess-ID beenden.
- Nicht prüfbar: echtes Handy, Klang, Wurfgefühl, Grafikkarte, CI auf GitHub.
