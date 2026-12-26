# Dart Strike, Teil 2: E-Dart, Spielhalle, RPG und Sammeln (A bis Z)

**Stand 26.12.2026:** A bis Z sind umgesetzt und online. Abweichungen und offene Prüfungen stehen in [entscheidungen.md](entscheidungen.md), Zeilen `2A` bis `2Z`.

## Context

Der erste Plan (A bis Z, Look, PWA, begehbare Bar B1 bis B8) ist fertig und online. Jetzt kommen dazu:
- eine **E-Dart-Scheibe** mit eigenen Modi, ausgearbeitet bis zu Lampen, Anzeige und Klang
- ein **RPG-System**: Pfeile steigen auf, der Spieler trainiert seine Werte
- ein **Sammel- und Ordenssystem** zum Nachschlagen von Pfeilen und Gegnern mit ihren Werten
- eigene Ideen für Modi und Mechaniken

**Deine Entscheidungen**
- Wirkung der Werte: spürbar, aber begrenzt. Gutes Zielen und Loslassen entscheidet weiter.
- Ort: eigene begehbare Spielhalle.
- Reihenfolge: erst E-Dart, dann RPG, in getrennten Phasen.

**Was heute im Weg steht**
- Eine einzige Scheibe ist fest eingebaut (`src/game/rules/board.ts`).
- Der Ablauf kennt höchstens zwei Spieler (`Seat = 0 | 1` in `flow/matchFlow.ts`) und kein Unentschieden.
- Alle 16 Sets haben dasselbe Budget von 260 Punkten. Wachstum gibt es nicht.

## Leitlinien

| Thema | Festlegung |
|---|---|
| Startwerte | Niemand wirft schlechter als heute. Training kommt nur obendrauf. |
| Obergrenze | Training höchstens +6 je Wert, Pfeil-Stufen zusammen höchstens +4 Punkte. Gemessen mit dem echten Wurfmodell (Hilfe „Normal“, je 500 Legs): +10 auf alle vier Werte hebt einen schwachen Spieler von 39 auf 41 Schnitt, einen guten von 83 auf 91. Unser Maximum liegt darunter. |
| Fairness | „Gleiche Bedingungen“ schaltet alle Boni ab. Zu zweit und zu mehreren ist das voreingestellt, sonst wählbar. |
| Gegner | Das erste Treffen bleibt, wie es ist. Danach gibt es Stufen I bis III mit stärkeren Gegnern und besserem Lohn. Niemand wird heimlich stärker, weil du trainierst. |
| Kein Ärger | Keine Zufallskisten, kein Echtgeld, kein Verschleiß, keine Wartezeiten. Nur eine Währung: Münzen. |
| Spielstand | Neue Felder sind optional, wie `setStats` heute. Version 2 bleibt, alte Stände laufen weiter. |
| Technik | Regeln ohne DOM, Three.js und `Math.random`. Jede Datei hat einen Ersatz im Code. Höchstens 90 Zeichenaufrufe, 120.000 Dreiecke, 96 MB Texturen. |
| Downloads | Keine nötig. Modelle aus Blender 5.2, Pixelbilder aus Aseprite, Klänge aus dem Synthesizer. |

---

## Phase 1: Die E-Dart-Scheibe

### A · Zweite Scheibe in den Regeln
1. Neu `rules/boardSpec.ts`: `BoardSpec` mit Maßen, `fieldAt`, `aimPoint`, `wireDistance` und Wurfabstand. `steel` übernimmt die heutigen Werte unverändert, `soft` kommt dazu.
2. Startmaße `soft`: Außenkante Doppel 197 mm (belegt sind 15,5 Zoll Durchmesser), Bull 8,5/22, Triple 112–124, Doppel 185–197, Abstand 2,44 m. Ringe, Bull und Abstand sind noch Annahmen und werden hier gegen eine Herstellerangabe geprüft.
3. `MatchFormat.board?: 'soft'`, fehlend heißt Steel. Den Typ durchreichen: `throw/settleLanding.ts`, `ai/target.ts` (Raster je Scheibe), `darts/setStats.ts`, `audio/impact.ts`, `three/boardGeometry.ts`, `TargetMark.ts`, `units.ts`, `shots.ts`, `BoardScene.ts`.
4. Eigenheit der Lochscheibe: Die Spitze rastet im nächsten Loch ein. Auf dem Steg rutscht sie ins Nachbarfeld oder prallt ab, alles aus dem Seed. Gewertet wird das Segment, das der Automat meldet.
5. Test: Jeder bisherige Wurf ergibt auf `steel` exakt dasselbe wie vorher.

### B · Automat in Blender (`tools/blender/edart.py`, Bauart `edart`)
1. **Scheibe:** 62 Kunststoff-Segmente mit gewölbten Kanten, Lochraster als eingebackenes Relief, erhabene Stege, Zahlenring zum Beleuchten. Fein modelliert, dann auf ein leichtes Spielmodell gebacken.
2. **Gehäuse:** geschwungene Front, Blende mit Leuchtlogo „STRIKE-O-MAT“, Fangring aus Schaumstoff mit Einstichen, Lautsprechergitter, Münzschlitz, Rückgabefach, vier Spielertasten, Startknopf.
3. **Gebrauchsspuren:** Kratzer am Münzschlitz, abgegriffene Tasten, Aufkleber, Staub in den Ecken.
4. **Unterlage:** Wurfmatte mit Abwurflinie und Maßband-Aufdruck.
5. Grenzen: Automat unter 14.000 Dreiecke und 5 Zeichenaufrufe, Texturen zusammen unter 700 KB. Vorschaubogen ansehen und bis zu dreimal nachbessern.
6. Maße kommen wie bei `board.py` als JSON aus den Regeln, ein Test vergleicht beides. Ersatz aus Code bleibt.

### C · Lampen und Anzeige
1. `three/LedBoard.ts`: Jedes Segment leuchtet einzeln, gesteuert über eine kleine Datentextur. Das bleibt ein Zeichenaufruf.
2. Lichtmuster als reine Daten in `flow/lightShow.ts`: Treffer, Triple, Bull, 180, Überworfen, Zielfeld, Spielerwechsel, Sieg, Leerlauf.
3. `three/DotMatrix.ts`: Punktmatrix-Anzeige über der Scheibe mit Punktestand, Restwurf und Lauftext. Gezeichnet wird nur bei Änderungen, die Schrift ist selbst gemacht.
4. **Pixelanimationen mit Aseprite:** Maskottchen „Pit Pixel“, ein Pfeil mit Beinen: jubelt, weint, schläft, zeigt aufs Feld. Dazu Bilder für 180, Bull, Fehlwurf und Finale.
5. Bei „Weniger Bewegung“ kein Blinken, nie mehr als drei Blitze je Sekunde. Farbenblind-Palette auch für die Lampen.

### D · Softdarts, Einschlag und Klang
1. Jedes Set bekommt am Automaten eine Kunststoffspitze (`darts/form.ts`, `three/dartFactory.ts`), die Werte bleiben gleich.
2. Sechs neue Sets: **Pixelpfeil, Glühwurm, Highscore, Zuckerwatte, Münzfresser, Laserlicht**, mit leuchtenden Flights und je 260 Punkten.
3. Klänge in `audio/synth.ts`: Klacken im Loch, Schaben am Steg, Fall auf den Boden, Piepser je Ring, Fanfare, Münzeinwurf, Tastenklick, Spielerwechsel.
4. Spielergebnis und Lichtshow starten erst beim Einschlag, wie heute.

### E · Erstes vollständiges Spiel
1. Modi **E-301, 501 und 701** mit Schaltern „Doppel-In“ sowie „Einfach-, Doppel- oder Master-Out“ (Doppel oder Triple). Erweitert `rules/x01.ts` und `rules/checkout.ts`.
2. **Count-Up:** acht Runden, die höchste Summe gewinnt.
3. Gegnerstärke für die größere Scheibe neu lösen mit `tools/balance/solveSigma.mjs`, eigene Tabelle.
4. Auswahl in `ui/screens/modes.ts`: Umschalter „Steeldart / E-Dart“.
5. Danach ist das Spiel online, zunächst noch vor der alten Kulisse.

### F · Bis zu vier Spieler
1. `Seat` wird eine Zahl, `nextSeat` geht reihum. Heute gespeicherte Matches laufen weiter.
2. Erlaubt: ein bis vier Menschen an einem Gerät oder ein Mensch gegen bis zu drei Bots. Auf der Bühne steht nur der Gegner, der gerade wirft.
3. Eigene Namen und Farben, eigene Zeitkalibrierung je Mitspieler.
4. Anzeige für vier Spieler in `ui/hud/`, auch bei 320 Pixel Breite.
5. Gleichstand: **Stechen**, je ein Pfeil, der nähere am Bull gewinnt.

## Phase 2: Die Spielhalle

### G · Raum (`tools/blender/spielhalle.py` über `raumkit.py`)
1. Rund 10 × 5 m: dunkle Decke mit Leuchtröhren, Teppich mit Weltraummuster, Ziegelwand mit Wandbild, Fenster zur nassen Straße.
2. Licht komplett gebacken: Magenta, Türkis und warmes Gelb, Spiegelungen am Boden als eingebackene Näherung.
3. Bühne „Match“ und begehbare Fassung getrennt, wie bei der Halle. Der Automat hängt genau dort, wo sonst die Scheibe hängt.
4. Grenzen: unter 48.000 Dreiecke, Atlas unter 600 KB, geladen erst beim Betreten.

### H · Einrichtung
1. Drei E-Dart-Automaten, davon einer spielbar, zwei laufen im Vorführmodus.
2. Greifautomat, Flipper, Rennsitz, Lufthockey, Münzwechsler, Getränkeautomat, Stehtische, Barhocker.
3. **Gewinntheke:** Vitrine mit den Sets, Abzeichen und Deko, die du kaufen kannst.
4. Bildschirme der Automaten als kleine Pixel-Schleifen aus Aseprite, zusammen ein Bild und ein Zeichenaufruf.

### I · Begehbar
1. Dritter Ort `spielhalle` in `bar/sites.ts`, `places.ts` und `floor.ts`: Automat, Gewinntheke, Trainingsecke, Bestenliste, Ausgang.
2. Die Kneipentür fragt „Stadthalle oder Spielhalle?“. Offen von Anfang an.
3. Neue Figur **Lotte**, Betreiberin, frühere Meisterin und deine Trainerin, gebaut mit `tools/characters/`: Lederweste, graue Locken, Münzgürtel.
4. Gäste mit eigenen Sprüchen in `ui/texts/`, sie kommen zum Automaten mit.
5. Prüfung der Wege und Kamera gegen die gebaute Datei wie in `tests/barRoom.test.mjs`.

### J · Stimmung
1. Klangteppich aus fernen Automaten, Summen und Stimmen (`audio/Ambience.ts`), dazu ruhige Synthesizer-Musik, abschaltbar.
2. Bei 180 oder Matchsieg reagiert die ganze Halle: Leuchtröhren pulsieren, Automaten antworten, Gäste drehen sich um.
3. Kaufbare Deko: Leuchtschild mit deinem Namen, Discokugel, Teppichmuster.

## Phase 3: Spielmodi am Automaten

Jeder Modus ist eine `ModeEngine` in `flow/modes/`, mit Bot-Planung in `ai/planMarks.ts`, Anzeige in `ui/hud/modeView.ts`, Kurzregel auf der Karte und eigenen Bestwerten.

### K · Klassiker
1. **Cricket** und **Cut-Throat** (Punkte bekommen die anderen)
2. **Shanghai:** Runde 1 bis 7 auf die jeweilige Zahl, Einfach + Doppel + Triple gewinnt sofort
3. **Splitscore:** Ziel verfehlt, Punkte halbiert
4. **Killer:** eigene Zahl treffen, dann den anderen die Leben nehmen, für drei bis vier
5. **High Score** und **Rund um die Uhr** mit Lampen

### L · Eigene Modi mit Licht
1. **Lauflicht:** Das Zielfeld wandert, du musst vorhalten.
2. **Merk dir das:** Die Scheibe zeigt eine Lichtfolge, du wirfst sie nach. Jede Runde ein Feld mehr.
3. **Gebietskampf:** Jeder Treffer färbt ein Segment. Wer am Ende die meiste Fläche hat, gewinnt.
4. **Drei gewinnt:** Neun Felder, drei in einer Reihe.

### M · Partymodi
1. **Bombe:** Gemeinsam gegen die Zeit, die leuchtenden Drähte in der richtigen Reihenfolge treffen.
2. **Jackpot:** Nach jedem Treffer entscheiden: sichern oder weiter riskieren?
3. **Glücksfeld:** Jede Runde ändert eine Regel, etwa „Doppel zählt vierfach“ oder „Rot verboten“. Bekannt vor dem Wurf, gleich für alle.
4. **Leiter und Rutsche:** Brettspiel rund um den Zahlenring.

### N · Der Endgegner im Automaten
1. **DART-O-MAT:** Der Automat spielt selbst. Pit Pixel spottet auf der Anzeige, Pfeile kommen aus einer Klappe.
2. Drei Stufen mit fairen, vorher angesagten Tricks: verdunkelte Felder, getauschte Lampen, kurze Zeit.
3. **Arcade-Liga:** sechs Gegner an E-Dart, jeder mit eigenem Lieblingsmodus, am Ende der DART-O-MAT. Lohn: Set „Laserlicht“ und ein Orden.

## Phase 4: RPG

### O · Werte-Rechnung und Spielstand
1. Neu `src/game/rpg/values.ts`: Wert = Set + Pfeil-Stufe + Anbauteile + Training, begrenzt auf 40 bis 90. Danach weiter mit dem vorhandenen `throwParams`.
2. Die Werte werden beim Matchstart im Platz festgehalten. Fortsetzen ändert also nichts.
3. Neue Felder: `rpg` (Erfahrung, Training, Talente), `setProgress`, `parts`, `medals`, `album`. Jedes wird einzeln geprüft gelesen.
4. `tools/balance/` misst Anfang, Mitte und Ende des Wachstums. Test: Am Ende höchstens 10 % mehr Schnitt als ohne Boni.

### P · Pfeile steigen auf
1. Jedes Set hat Stufe 1 bis 10 durch Würfe, Triple, Doppel und Siege. Deine bisherigen Würfe zählen über `setStats` nachträglich mit.
2. Stufe 2, 4, 6 und 8: je ein **Schliffpunkt** nach Wahl, höchstens zwei auf denselben Wert, umlegbar.
3. Stufe 5: **Veredelung** (Gold, Schwarzchrom oder Anlauffarben), sichtbar am Modell.
4. Stufe 7: **Eigenart**, eine kleine Fähigkeit von acht, zum Beispiel „Zweiter Atem“ (nach einem Fehlwurf ruhigere Hand) oder „Magnetisch“ (weniger Abpraller).
5. Stufe 10: **Meisterschliff** mit Leuchtspur im Flug, Gravur deines Namens und eigenem Klang.
6. Seltenheit gewöhnlich bis legendär beschreibt nur Herkunft und Aussehen, nie mehr Punkte.

### Q · Werkbank
1. Ausbau von `ui/screens/workshop.ts` mit Reitern: Set, Teile, Schliff, Statistik.
2. Anbauteile: je vier Spitzen, Schäfte und Flight-Formen. Jedes Teil verschiebt nur, etwa +3 Ruhe und −3 Tempo, und ist am Pfeil zu sehen.
3. Werte als Netzdiagramm: jetzt, vorher und Obergrenze, dazu dieselben Zahlen als Text.
4. **Probewurf:** fünf Pfeile direkt aus der Werkbank mit Trefferbild.
5. Zwei gespeicherte Zusammenstellungen je Set.

### R · Spieler trainieren
Bei Lotte in der Trainingsecke und im Menü. Sechs Werte von 0 bis 6, jede Übung mit ein bis drei Sternen:

| Wert | Wirkung | Übung |
|---|---|---|
| **Auge** | weniger Streuung | **Dosenwerfen:** kleiner werdende Ziele |
| **Ruhe** | weniger Schwanken | **Wasserglas:** halten, ohne zu verschütten |
| **Arm** | schnellerer Pfeil | **Ballonwand:** Ballons in kurzer Zeit |
| **Timing** | größeres Zeitfenster | **Metronom:** im Takt loslassen |
| **Nerven** | ruhiger beim Schlusswurf | **Letzter Pfeil:** ein Versuch vor lautem Publikum |
| **Ausdauer** | Arm wird später müde | **Marathon:** 30 Pfeile, Ziele wechseln |

1. Übungen nutzen das echte Werfen und die vorhandene `ModeEngine`, keine zweite Steuerung.
2. Die ersten fünf Übungen am Tag zählen voll, danach halb. Gesperrt wird nie.
3. Lotte sagt aus `explainThrow` (`throw/resolveThrow.ts`), woran deine letzten Würfe scheiterten, und empfiehlt die passende Übung.
4. Requisiten aus Blender: Dosen, Ballons, Wasserglas, Metronom.

### S · Stufen, Talente und Spielerbogen
1. Matches, Übungen und Tagesziele geben Erfahrung, Spielerstufe 1 bis 30.
2. Alle drei Stufen ein Talentpunkt für drei Zweige mit je vier Talenten: **Kneipe** (Münzen, Stammgast-Rabatt), **Bühne** (Publikum, Jubel, Turnier), **Automat** (Lampenhilfe, zweite Chance in Arcade-Modi). Talente ändern Komfort und Lohn, kaum das Werfen.
3. **Spielerbogen:** Figur, Stufe, Werte, Talente, Orden und Lieblingspfeil auf einer Seite. Am Spiegel in der Bar und im Menü.
4. Ergebniskarte zeigt Erfahrung, Aufstieg und was als Nächstes kommt.

## Phase 5: Sammeln und Orden

### T · Album: Pfeile
1. Neuer Bildschirm **Album** mit Suche, Filter und Fortschritt in Prozent.
2. Je Pfeil: drehbares 3D-Modell, Geschichte, Werte mit Netzdiagramm, Stufe, eigene Statistik, wer ihn wirft und wie man ihn bekommt.
3. Unbekanntes erscheint als Umriss mit Hinweis.
4. Vergleich von zwei Pfeilen nebeneinander.

### U · Album: Gegner
1. Karten für alle zwölf Gegner, dazu Lotte und den DART-O-MAT, mit Porträt, Bilanz, höchster Aufnahme und Lieblingspfeil.
2. Wissen wächst: getroffen = Name und Stärke, besiegt = Eigenheiten aus `ai/roster.ts` in Worten („wird beim Doppel nervös“), dreimal besiegt = Hintergrundgeschichte.
3. Kartenrand Bronze, Silber und Gold für Siege gegen Stufe I, II und III.
4. Von der Karte direkt zur Revanche.

### V · Orden
1. Rund 30 Orden in Bronze, Silber, Gold und Platin für Wurfkunst, Karriere, Automat, Training und Sammeln. Fünf davon geheim.
2. Die zehn heutigen Erfolge werden Orden, ihr Datum bleibt (`career/achievements.ts`).
3. Modelle aus Blender (`orden.py`): Metall, Emaille und Band aus Bauteilen kombiniert, dazu Bilder fürs Menü.
4. Verleihung mit kurzer Szene, überspringbar.

### W · Ordenswand, Titel und Bierdeckel
1. Vitrine in der Kneipe neben den Pokalen. Dort hängt, was du verdient hast.
2. Bis zu drei Orden und ein Titel („Bullenbändiger“, „Flipperkönigin“) stehen neben deinem Namen im Match.
3. **40 Bierdeckel** mit eigenen Motiven: als Lohn, von Gästen und versteckt in Kneipe, Halle und Spielhalle.
4. Volle Reihen geben Münzen, Deko oder ein Set, nie Wurfwerte.

## Phase 6: Extras und Abschluss

### X · Extras
1. **Aufträge:** Gäste bitten um etwas („Wirf für mich eine 57“), höchstens drei gleichzeitig, ohne Frist.
2. **Geisterduell:** gegen deinen eigenen besten Durchgang spielen, dessen Würfe gespeichert sind.
3. **Automat der Woche:** eine feste Aufgabe je Kalenderwoche, für alle gleich, ohne Server.
4. **Wurf des Tages:** Zeitlupe des besten Wurfs auf der Ergebniskarte.
5. **Geheimcode** an den Spielertasten schaltet einen Pixel-Look für den Automaten frei.

### Y · Feinschliff
1. Gesamtbalance: Münzen, Erfahrung und Stärke über eine simulierte Karriere. Ziel: spürbarer Fortschritt in jeder Sitzung, keine beste Einheitslösung.
2. Kurze Einführungen für Automat, Werkbank und Training, jeweils beim ersten Besuch.
3. Barrierefreiheit: Tastatur, Vorlesetexte, Kontrast, wenig Bewegung.
4. Ladezeit, Speicher und Offline-Betrieb. Neue Dateien zusammen höchstens 6 MB, heute sind es 19 MB.

### Z · Abschluss
1. README, `docs/architektur.md`, `docs/handoff.md` und `docs/entscheidungen.md` nachziehen.
2. Vollständiger Durchlauf online, danach die Adresse und eine Liste, was du am Handy prüfen solltest.

---

## Ablauf je Schritt

1. Zuerst diesen Plan als `docs/plan-edart-rpg.md` ins Projekt legen.
2. Je Buchstabe ein Zweig `feature/2a-…` bis `feature/2z-…`, keine Worktrees. Häufig committen.
3. Fertige Schritte nach `develop` zusammenführen und pushen. Das veröffentlicht automatisch. Halbfertiges bleibt in der Oberfläche unsichtbar.
4. Nach jeder Phase prüft ein unabhängiger Agent den Code, ein zweiter prüft dessen Befunde. Bestätigte Fehler behebe ich vor der nächsten Phase.
5. `GameApp.ts` hat schon 1.304 Zeilen. Neues kommt in eigene Dateien unter `rpg/`, `album/` und `three/`.
6. Blender ohne Fenster und nur auf der CPU, höchstens zwei Läufe zugleich, lange Läufe im Hintergrund.

**Nicht ohne dein Ja:** Downloads, Schrift, Lizenz, Release, Merge nach `main`, Tag.

## Risiken

- **Wurfgefühl am Handy** ist weiter ungetestet. Alle neuen Zahlen liegen deshalb in wenigen Dateien und lassen sich schnell ändern.
- **Vier Spieler** greifen tief in den Ablauf ein. Darum früh (F) und mit Tests, dass Spiele zu zweit unverändert laufen.
- **Umfang:** Jede Phase ist für sich spielbar. Du kannst nach jeder Phase stoppen oder umplanen.

## Verifikation

- **Automatisch je Schritt:** `npm run typecheck`, `npx vitest run` (heute 570 Tests), `npm run build`. Neu: alle Felder beider Scheiben erreichbar, gezeichnetes gleich gewertetes Feld, 1.000 simulierte Matches je Modus ohne Hänger, Gleichstand, alte Spielstände und offene Matches, Obergrenze der Boni.
- **Balance:** `node tools/balance/dartSets.mjs normal` für Sets und Teile (Spanne höchstens 7 % wie heute), neue Messung für das Wachstum.
- **Blender:** Vorschaubögen ansehen, Test für Maße, Dreiecke, Dateigröße und begehbare Wege.
- **Browser:** 320×568, 390×844, 844×390 und 1280×800 mit echten Würfen per Maus und Tastatur, zu viert, mit „Weniger Bewegung“ und Farbenblind-Palette. Konsole ohne Fehler, Anzeige `?debug` innerhalb der Grenzen, nach fünf Ortswechseln kein Speicherzuwachs.
- **Online:** Nach jedem Push die Seite auf https://c0dewiz4rd010.github.io/dart-game-cx/ aufrufen und den neuen Teil einmal durchspielen.
- **Von dir:** Wurfgefühl, Lautstärke, Lichtstärke der Lampen und Tempo des Fortschritts am echten Handy.
