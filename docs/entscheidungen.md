# Entscheidungen und offene Prüfungen

Alle Schritte A bis Z werden ohne Halt umgesetzt. Mit [DU] markierte Punkte sind hier **vorläufig** entschieden. Du kannst jede Entscheidung später ändern; die Spalte „Wo ändern“ nennt die Stelle.

## Festgelegt am 24.12.2026

| Thema | Entscheidung |
|---|---|
| Umfang | A bis Z ohne Halt nach D |
| Git | Gitflow mit `main` und `develop`, ein Feature-Branch pro Schritt, Push von `develop` nach jedem Schritt |
| Downloads | Pakete aus `package-lock.json` und Vitest 4.1. Schriften, Klänge und weitere Pakete nur nach Rückfrage |
| Blender | Hauptwerkstatt für alles Sichtbare: feine Modelle, deren Details auf leichte Spielmodelle gebacken werden |
| Aseprite | Auf diesem PC nicht vorhanden. Gesichter und Logos zeichnet ein Node-Skript; selbst gemalte PNG in `assets-src/polish/faces/` haben Vorrang |

## Befunde am alten Stand (im Browser gemessen)

- Drähte liegen kreuz und quer, der Dart verschwindet nach dem Einschlag in der Scheibe ([Bild](reviews/0-vorher-1280x800.png)).
- Bühnenhöhe vor und nach sechs Würfen: 320×568 von 213 auf **0 px**, 390×844 von 505 auf 250 px. Bei 844×390 ist die Bühne nur 196 px breit.

## Vorläufig entschieden [DU]

| Schritt | Entscheidung | Grund | Wo ändern | Was du prüfen sollst |
|---|---|---|---|---|
| A | Details der Scheibe und Griffmuster kommen als Textur aus Blender, die Felder zeichnet weiter der Code | Wertung und Bild können so nie auseinanderlaufen, Farben bleiben umschaltbar | `tools/blender/board.py`, `dart.py` | [Scheibe](reviews/blender/scheibe-fein.webp), [Nahaufnahme](reviews/blender/scheibe-nah.webp), [Darts](reviews/blender/darts-fein.webp), im Spiel `?vitrine` |
| C | Hochkant: Leiste und Wurfanzeige oben, Knöpfe unten. Handy quer: eine Spalte links. Ab 1100 px zusätzlich Wurfverlauf links | Die Scheibe bekommt überall den größten freien Bereich, nichts verschiebt sich beim Werfen | `src/styles/hud.css`, `tokens.css` | Lesbarkeit und Daumenreichweite am Handy |
| D | Finger ruhen lassen (0,12 s) beginnt das Ausholen. Wegziehen, zu kurzes Halten (unter 0,4 s), Escape und ein zweiter Finger brechen ab. Eine eigene Abbruchzone entfällt, weil Wegziehen schon genügt | Ein Finger reicht, und langes Zielen löst keinen Wurf aus | `src/game/throw/HoldMachine.ts` | Löst Halten zu früh oder zu spät aus? |
| D | Beim Halten lässt sich das Ziel noch langsam nachführen | Feines Zielen und Halten gehen ineinander über, das Schwanken lässt sich ausgleichen | `HoldMachine.ts` (`SLOW_MM_PER_PX`) | Ist das mit der Maus zu leicht? |
| D | Start mit Hilfe „Locker“. Alle Zahlen zu Schwanken, Timing und Streuung sind Annahmen | Handy-Test steht aus | `src/game/throw/dartStats.ts`, `assist.ts` | **Etwa 50 Darts am Handy werfen.** `?debug` zeigt Trefferwolke und Zeitfehler |
| D | Kein freier Regler für Dartwerte mehr, sechs Barrel-Typen mit gleichem Budget | Mit Reglern war „alles auf Maximum“ immer am besten | `dartStats.ts` (`BARREL_TYPES`) | Fühlen sich die Typen verschieden an? |
| E | Figuren entstehen als weiche Volumenmodelle per Skript, mit etwa 3 Mio. Dreiecken fein ausgearbeitet und auf rund 8.000 gebacken. Augen, Lider und Brauen sind echte Geometrie, nur der Mund ist gezeichnet | Mimik und Stofffalten wirken plastisch, das Handy rechnet trotzdem nur das leichte Modell | `src/game/characters/figures/*.json`, `tools/characters/figure.py` | `?vitrine`: Gefallen dir alle sechs Figuren? Jede lässt sich über ihre JSON-Datei ändern |
| E | Alle Figuren teilen ein Skelett und 16 Bewegungen, Größe und Körperbau kommen aus der Figur | Eine neue Figur braucht keine neuen Animationen | `src/game/characters/rig.json`, `src/game/characters/clips.json` | Wirken Wurf und Jubel natürlich? |
| E | Blender rechnet auf dem Prozessor, höchstens zwei Läufe gleichzeitig mit je einem Viertel der Kerne. `--gpu` schaltet die Grafikeinheit dazu | Am 24.12.2026 stürzte der PC ab, während Blender und mehrere 3D-Browserseiten liefen. Die Ursache ist nicht bewiesen | `tools/blender/build.mjs`, `common.py` | Bei weiteren Abstürzen Grafiktreiber und Arbeitsspeicher prüfen |
| F | Der eigene Arm hat eine eigene Kamera und liegt immer über der Szene. Er hält zu jedem Zielpunkt mindestens 10 cm Abstand und übergibt den Dart ohne sichtbaren Sprung an den Flug | Der Arm verdeckt nie das Ziel und steckt nie in der Scheibe | `src/game/characters/armPose.ts`, `FirstPersonArm.ts` | Stört der Arm beim Zielen? Passt die Größe am Handy? |
| G | Matches unter „Gegner wählen“: 170, 301 oder 501, Einfach- oder Doppel-Out, bis zu drei Legs, gegen sechs Gegner, zu zweit oder allein. Voreingestellt ist 301 mit Einfach-Out gegen Kalle | Schneller Einstieg, das erste Leg bleibt kurz | `src/ui/screens/setup.ts` (`DEFAULT_CHOICE`) | Ist die Auswahl am Handy übersichtlich? |
| G | Ein offenes Match wird nach jedem Dart gesichert und beim nächsten Start angeboten. Training wird nicht gesichert | Am Handy endet eine Runde oft mitten im Leg | `src/game/save/matchSnapshot.ts` | App im Leg schließen und wieder öffnen |
| G | Zu zweit kommt vor jedem Wechsel eine Karte „… ist dran“ | Sonst wirft der Falsche weiter | `src/game/flow/matchFlow.ts` | Nervt die Karte bei jeder Aufnahme? |
| H | Schnitt der Gegner: Heinz 28, Mia 32, Kalle 36, Bruno 45, Dr. Frost 57, Rex 75, je über 3.000 Legs gemessen. „Stärker“ hebt um 15, „Viel stärker“ um 30 Punkte | Die Stufen sollen spürbar, aber schlagbar sein | `src/game/ai/roster.ts`, neu rechnen mit `node tools/balance/solveSigma.mjs` | **Je drei Legs gegen Heinz und Kalle:** zu leicht oder zu schwer? |
| H | Mit dem letzten Dart stellt sich die KI ein Finish. Druck entsteht erst, wenn der andere bei 60 oder weniger steht | Wirkt wie ein echter Spieler, ohne zu schummeln | `src/game/ai/planDart.ts` | Zielt der Gegner nachvollziehbar? |
| K | Alle Klänge werden im Browser berechnet, ohne Dateien: acht Einschläge in Sisal, dazu Draht, Abpraller, Nachbardart, Zahlenring und Wand. Tempo und Gewicht ändern Lautstärke und Tonhöhe | Kein Download, und kein Treffer klingt wie der vorige | `src/game/audio/synth.ts`, Hörproben mit `node tools/audio/render.mjs` | **Klingt der Einschlag echt?** Geprüft ist er nur mit Messwerten, nicht mit dem Ohr |
| I | Der Gegner steht mit den Fußspitzen an der Linie und bekommt ein eigenes warmes Licht aus Richtung der Scheibe. Linkshänder filmt die Kamera von der anderen Seite | Sonst verdeckt der Wurfarm das Gesicht | `src/game/three/Rival.ts`, `shots.ts` | Ist jeder Gegner gut zu sehen? |
| J | Voll gezeigt werden nur der erste Zug und Finish-Chancen (höchstens 7 s), alle anderen Züge laufen kurz (höchstens 3 s). Ein Tipp überspringt den Zug, das Ergebnis bleibt gleich | Die Show soll nicht nerven, wenn man selbst werfen will | `src/game/flow/turnShow.ts` (`PACE`, `turnStyle`) | **Ein ganzes Match spielen:** zu langsam oder zu hektisch? |
| J | Das Porträt in der Kopfzeile ist die echte Figur, alle fünf Bilder neu gezeichnet, auf schwachen Geräten alle dreißig | Reaktionen sieht man so auch beim eigenen Zielen | `src/game/three/BoardScene.ts` (`drawPortrait`) | Lenkt es beim Zielen ab? |
| K | Beim Einschlag steht das Bild 60 ms still, in kurzen Gegnerzügen und bei „weniger Bewegung“ nicht. Applaus gibt es für 180 und Matchgewinn. Raumhall entfällt auf der niedrigen Stufe | Treffer wirken schwerer, schwache Geräte rechnen weniger | `src/game/GameApp.ts` (`HIT_PAUSE_MS`) | Fühlt sich der Treffer satt an oder ruckelt es? |
| Q | Die Kneipe heißt „Zum Pfeil“: Theke, Flaschenregal, Leuchtschrift, Stehtische, Bilder und Pokale. Das ganze Licht ist in zwei Bilder gebacken, der Raum kostet zwei Zeichenaufrufe. Einen Echtzeitschatten gibt es nicht, nur einen weichen Fleck unter den Füßen | So sieht das Handy Cycles-Licht, ohne es zu berechnen | `tools/blender/room.py` (`EXPOSURE`, Materialien `M`), `src/game/three/room.ts` | Ist der Raum hell genug, und lenkt die Wand beim Zielen ab? |
| R | Hinter jedem Menü läuft die echte Szene. Vom Start bis zum ersten Wurf reicht ein Tipp auf „Gegen Kalle“ | Kürzester Weg zum Spielen, und man sieht sofort, wen man vor sich hat | `src/ui/screens/*`, `src/ui/Shell.ts` | Findest du alles ohne Suchen? |
| R | „Menü“ beendet die Ansicht des Matches ohne Rückfrage. Der Stand ist nach jedem Dart gesichert und steht auf der Startseite als „Weiterspielen“ | Rückfragen nerven, verloren geht nichts. Ein neues Match ersetzt aber das offene | `src/game/GameApp.ts` (`onScreen`, `closeMatch`) | Soll vor dem Ersetzen gefragt werden? |
