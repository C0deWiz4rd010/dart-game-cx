# Dart Strike: Verbesserungsplan von A bis Z

## Context

Dart Strike ist ein technischer Prototyp (Three.js, TypeScript, Vite, ca. 1.800 Zeilen). Gewünscht ist ein detaillierter Ausbauplan mit Schwerpunkt auf **Gameplay** und **Charaktermodellen**, dazu UI/UX, Grafik und neue Möglichkeiten.

> Aktueller Stand, Korrekturen und vorläufige [DU]-Entscheidungen: [entscheidungen.md](entscheidungen.md), Schnittstellen: [architektur.md](architektur.md).

**Deine Entscheidungen**
- Charaktere: eigener Avatar und KI-Gegner als 3D-Figuren, beim Zielen sieht man Hand und Arm.
- Stil: stilisiert. Werkzeuge: Blender 4.5 und Aseprite 1.3 (beide installiert).
- Schwerpunkt: Solo gegen KI mit Karriere, dazu zu zweit an einem Gerät. Kein Server.
- Steuerung: Zielen, Halten, Loslassen. Sie ersetzt das Zurückziehen.
- Zielgerät: Mittelklasse-Handy mit 60 Bildern pro Sekunde.

**Was heute nicht stimmt**

| Befund | Folge | Behoben in |
|---|---|---|
| Gezeichnetes und gewertetes Feld weichen auf 63 % der Scheibe ab (nachgerechnet) | Treffer wirken falsch | A |
| Triple 20 und 11 Doppelfelder sind mit sauberer Geste nicht anzielbar; ein gerader Zug landet immer in der 1 (nachgerechnet) | Können lohnt sich nicht | D |
| „Perfect" braucht 0,82, erreichbar sind höchstens 0,786 (nachgerechnet) | Bestes Feedback erscheint nie | D |
| Der Dart fliegt mit dem Heck voran, die Spitze zeigt zum Barrel (im Code gelesen) | Dart steckt falsch in der Scheibe | B |
| Ton, Partikel und Punkte kommen beim Loslassen statt beim Einschlag | Kein Treffergefühl | B |
| Überwerfen setzt den Punktestand nicht zurück; Bestwert speichert die **meisten** Darts | Regeln falsch | G |
| Meldungen „Bust" und „geschafft" werden sofort überschrieben | Unsichtbar | L |
| Bühne schrumpft bei 320×568 nach 6 Würfen auf 0 px, bei 390×844 auf 250 px (gemessen) | Kaum spielbar | C |
| Es gibt keine Figuren, keinen Gegner und kein Spielende | Kein Grund zum Weiterspielen | E–U |

## Feste Grundlagen für alle Schritte

- **Maße:** 1 Einheit = 1 m. Scheibe bei z = 0, Bull auf 1,73 m, Wurflinie bei z = 2,37. Regeln rechnen in mm, nur die Darstellung rechnet um.
- **Ringe (etwas breiter als echt, für Daumen):** 8 / 18 / 96–108 / 158–170 mm. Einzige Quelle: `src/game/rules/board.ts`.
- **Dart:** Ursprung an der Spitze, vorne = +Z, Unterknoten `grip` für die Hand, 168 mm lang.
- **Struktur:** `src/game` und `src/ui` bleiben. Neu: `game/{rules,flow,ai,throw,characters,career,save}`, `ui/{screens,hud,components,a11y}`, `tools/{characters,blender,aseprite}`, `assets-src/`, `tests/`. `rules`, `flow`, `ai`, `throw` kennen weder DOM noch Three.js.
- **UI-Technik:** weiter reines TypeScript und DOM, kein Framework.
- **[DU]** = dein Blick oder deine Entscheidung ist nötig. Jeder Meilenstein endet mit einem spielbaren Spiel.

---

## Meilenstein 1: Der ehrliche Wurf (Gameplay-Fundament)

**A. Eine Wahrheit für die Scheibe**
1. Pakete installieren, Vitest ergänzen.
2. `rules/board.ts` mit `fieldAt`, `centreOf`, `wireDistance`. Radien und Segmente aus `score.ts` und `boardFactory.ts` entfernen.
3. `createBoardGroup` neu: 148 Zeichenaufrufe auf 4–5 zusammenfassen, richtige Farben (20 schwarz mit roten Ringen), radiale Drähte, Zahlenring außen.
4. Szene auf Meter umstellen, Scheibe steht still.
- *Test:* 10.000 Zufallspunkte ergeben gezeichnet und gewertet dasselbe Feld.

**B. Dart, Flug und Einschlag**
1. `createDartGroup` neu: korrekte Achse und Proportionen, vier Flights im Kreuz, ohne `transmission`.
2. `GameClock`: feste Schritte, unabhängig von der Bildrate, pausierbar. Ersetzt `1/60` im Challenge-Timer.
3. `FlightSystem`: Flugbahn endet exakt am Trefferpunkt; Punkte, Ton, Vibration und Partikel erst bei `land`.
4. Abbruch bei Moduswechsel, Darts nach drei Würfen abziehen, Speicher freigeben.
- *Test:* Spitze fliegt voran, nichts reagiert vor dem Kontakt, Moduswechsel im Flug wertet nichts.

**C. Bühne und Kamera**
1. `touch-action: none`, damit das Handy die Geste nicht abbricht.
2. `ResizeObserver` und Kamera, die nach Breite **und** Höhe einpasst.
3. Wurfliste aus dem Bühnenlayout herausnehmen.
- *Test:* Ganze Scheibe sichtbar bei 320×568, 390×844, 844×390 und 1280×800; Bühne bleibt gleich groß.

**D. Neue Wurfmechanik [DU]**
1. **Zielen:** Finger verschiebt das Fadenkreuz relativ (langsam 0,55 mm, schnell 2 mm je Pixel) und verdeckt es nie. Kurzes Tippen setzt es direkt. Maus zielt direkt, Tastatur mit Pfeilen und Leertaste.
2. **Halten:** Der Arm holt aus, das Fadenkreuz schwankt sichtbar. Ein Ring schließt sich nach 1,0 s, danach alle 1,2 s.
3. **Loslassen:** Zu früh geht hoch, zu spät geht tief. Loslassen vor 0,4 s bricht ab, ebenso zweiter Finger, Esc oder Abbruchzone.
4. **Physik:** echte Wurfparabel, Fluggeschwindigkeit aus dem Dart, kleine Reststreuung. Drahttreffer mit 20 % Abpraller, Darts schieben sich gegenseitig weg.
5. **Hilfen:** „Locker" (Start), „Normal", „Profi". Zusätzlich „Ruhig" ohne Timing, falls es überfordert.
6. **Erklärung nach jedem Wurf**, z. B. „12 ms zu spät, tief". Testansicht `?debug` mit Trefferwolke.
7. `buildThrowContext`, Wobble-Code und Streuungsblock in `GameApp.onPointerUp` entfallen.
- *Test:* Fehlerfreier Wurf trifft alle 62 Felder. Du wirfst ca. 50 Darts am Handy und gibst frei.

## Meilenstein 2: Der erste echte Gegner

**E. Stilblatt und Rohfigur [DU]**
1. Stilblatt mit sechs Silhouetten, **bevor** modelliert wird. Du wählst die Richtung.
2. Proportionen: 5 Köpfe hoch, Kopf +35 %, Hände +25 %, klare Grundform pro Figur, Gesichter gezeichnet statt modelliert.
3. Gemeinsames Skelett `DS_Rig`: 46 Knochen (Finger inklusive) und 3 Haltepunkte (Dart links/rechts, Kopf).
4. Graue Figur plus eine Wurfanimation per Blender-Skript, Export als GLB, Laden im Spiel.
5. **Bessere Modelle** (Wunsch vom 24.12.2026, gilt für E, I, M, N, U): Jede Figur hat ein Feinmodell mit Falten, Nähten, Stoff-, Haut- und Haarstruktur. Blender backt daraus Normalen- und Farbkarten für das Spielmodell. Augen, Lider und Brauen sind echte 3D-Teile und bewegen sich.
- *Test:* Der Dart verlässt die Finger ohne sichtbaren Sprung; Ellbogen und Finger knicken sauber.

**F. Deine Hand und dein Arm**
1. `FirstPersonArm`: eigener Render-Durchgang mit eigener Kamera, damit Zoom die Hand nicht verzerrt.
2. Ausholen folgt dem Ring, Schwanken ist am Arm sichtbar; Clips für Ruhe, Aufnehmen, Ausholen, Wurf, Jubel, Frust.
3. Hand und fliegender Dart nutzen dasselbe Modell in gleicher Größe. Linkshänder gespiegelt.
- *Test:* 10 cm um den Zielpunkt bleiben immer frei; Loslassen und Flugbeginn stimmen überein.

**G. Regeln und Spielablauf**
1. `rules/x01.ts` als reine Funktion: 170/301/501, Einfach- oder Doppel-Out, Legs. Überwerfen stellt den Stand wieder her und beendet die Aufnahme.
2. `flow/matchFlow.ts`: Intro, Zielen, Flug, Landung, Wechsel, Ergebnis, Pause.
3. Zu zweit an einem Gerät mit Übergabekarte „Lena ist dran".
4. Bestwert = wenigste Darts.
- *Test:* Überwerfen mit Dart 1, 2 und 3 korrekt; bei Rest 32 gewinnt D16, S16 lässt 16.

**H. KI-Gehirn**
1. Können als Streuung in mm, abgeleitet aus dem 3-Dart-Schnitt. Startwerte aus der Simulation: Schnitt 28 → 37,9 mm, 45 → 21,8 mm, 75 → 12,6 mm.
2. Zielwahl nach Können, `rules/checkout.ts` mit berechneten Finish-Wegen, auch als Tipp für dich.
3. KI und Spieler teilen Draht- und Abprallregeln (`settleLanding`).
4. Fester Zufalls-Seed: Vorspulen ändert nie das Ergebnis.
- *Test:* Schnitt ±2 über 3.000 Legs; 1.000 KI-Matches ohne Hänger.

**I. Kalle, die erste fertige Figur [DU]**
1. Finales Modell: 6.000–8.000 Dreiecke, 2 Zeichenaufrufe, höchstens 500 KB, eingebackene Schattierung, Randlicht.
2. Gesichtsatlas in Aseprite: 16 Ausdrücke (neutral, blinzeln, Fokus, jubeln, grinsen, wütend, geschockt …), per Skript erzeugt, von dir nachmalbar.
3. 16 Kernanimationen: stehen, zuschauen, gehen, Stand, zielen, 3 Wurfstile, nachladen, gut, 180, daneben, überworfen, Sieg, Niederlage, Intro.
4. `CharacterActor`, `AnimationController` (weiche Übergänge, Atmen als Zusatzschicht), `FaceController`, Blick folgt dem Dart.
5. Deine Handarbeit in `assets-src/polish/kalle.blend` wird nie vom Skript überschrieben.
- *Test:* Auf 390 px Breite gut lesbar, Budgets eingehalten. Höchstens drei Überarbeitungen, sonst Ausweichstil mit einfachen Körpern und schwebenden Händen.

**J. Der Zug des Gegners als Show [DU]**
1. `ShotDirector`: Gegner von vorn, Schnitt zur Scheibe beim Loslassen, Einschlag, zurück zur Reaktion.
2. Volle Inszenierung nur im ersten Zug, bei Finish-Chancen und großen Treffern (höchstens 7 s), sonst kompakt (höchstens 3 s). Tippen spult vor.
3. Lebendiges Porträt in der Anzeige, weil der Gegner beim Zielen im Hochformat nicht im Bild ist.
- *Test:* Fehlt das Wurfsignal einer Animation, läuft das Match trotzdem weiter. Du bestätigst das Tempo.

## Meilenstein 3: Persönlichkeit und dein Avatar

**K. Reaktionen und Treffergefühl**
1. Jedes Ereignis bekommt Animation, Gesicht, Kamera, Ton und Vibration: 180, Überworfen, Finish, knapp daneben, Rivale trifft gut oder schlecht.
2. Dumpfer Einschlag, Draht-Klick, Wurfgeräusch; steigende Tonhöhe bei starker Aufnahme; 60 ms Trefferpause bei Doppel, Triple und Bull.
   - **Authentischer Einschlagklang** (Wunsch vom 24.12.2026): Der Aufprall klingt nach Stahlspitze in Sisal, also ein kurzer Anriss der Spitze, ein dumpfer Schlag der Scheibe und ein leises Nachzittern des Darts. Eigene Klänge für Draht, Abpraller, Treffer neben einem steckenden Dart, Zahlenring und Wand. Tempo und Gewicht des Darts verändern Lautstärke und Tonhöhe, mehrere Varianten je Klang verhindern Wiederholungen.
   - Zuerst aus Rechenmodellen erzeugt, ohne Download. Echte Aufnahmen nur nach Rückfrage mit Quelle, Lizenz und Größe.
3. Combo neu: zählt nur starke Darts in Folge.

**L. Match-Anzeige, Texte und Spielstand**
1. Punkteleiste oben (64 px) mit beiden Porträts, darunter drei Dart-Felder, Aufnahmesumme und Finish-Tipp. Ring am Fadenkreuz ersetzt Power- und Accuracy-Balken.
2. Meldungen mit Vorrang: Sieg > Überworfen > 180 > Finish > Summe > Einzeldart.
3. `strings.de.ts` mit echten Umlauten; Farb- und Schriftsystem (Anthrazit, Messing, Mint; Barlow Condensed).
4. Speicherformat v2 mit Übernahme alter Daten, abgesichertem Speichern und Rückfrage beim Löschen. Die fehlerhaften alten Bestwerte entfallen.
- *Test:* „Überworfen" wird nie verdeckt; in der Pause läuft kein Timer.

**M. Dein Avatar [DU]**
1. `AvatarBuilder`: 1 Körper, 3 Köpfe, 5 Frisuren, 3 Outfits, 3 Accessoires, freie Farben, Shirt-Logo aus Aseprite.
2. Editor mit drehbarer Figur. Haut und Ärmel gelten auch für deinen sichtbaren Arm.
3. Auftritt in Intro, 180, Überworfen, Finish, Ergebnis und beim Spiel zu zweit.

**N. Mia, Bruno und Opa Heinz [DU]**
1. Aus Beschreibungsdateien mit demselben Baukasten erzeugt; Kontaktposen je Körper neu berechnet, damit Füße nicht rutschen.
2. Zuerst drei Testclips auf Mia (klein) und Bruno (massig), dann der Rest.
- *Test:* Alle allein an der Silhouette erkennbar, kein grobes Durchdringen.

| Figur | Aussehen | Schnitt | Wurf | Eigenheit |
|---|---|---|---|---|
| Opa Heinz | dünn, Schiebermütze, Brille | 28 | ruhig | nichts bringt ihn aus der Ruhe |
| Mia Volt | klein, großer Zopf, Hoodie | 32 | schnell | starke Stimmungsschwankungen |
| Kalle Kiesel | Birnenform, Schnauzer, Weste | 36 | hoher Bogen | zielt immer auf Triple 20 |
| Bruno Brecher | riesiger Oberkörper, Bart | 45 | hart | laut, nervös auf Doppel |
| Dr. Selma Frost | groß, Bob, Rollkragen | 57 | präzise | spielt nach Lehrbuch |
| Rex Royal | V-Form, Tolle, Goldjacke | 75 | Show | wird unter Druck besser |

**O. Verhalten und Balance**
1. Stimmung, Druck auf Doppel, Lieblingsfelder, Tempo, kurze Sprüche in Sprechblasen.
2. Nachjustieren mit 20 echten Legs von dir. Keine heimliche Anpassung: Stärke wird vor dem Match angezeigt.

**P. Darts mit echten Abwägungen**
1. Barrel-Typen mit festem Budget von 260 Punkten statt frei maximierbarer Regler. Gewicht wirkt endlich.
2. Griff- und Flight-Muster sichtbar machen; Dart-Werkstatt mit drehbarem Live-Modell und Vergleich.
3. **Dart-Designs und Dart-Werte** (Wunsch vom 24.12.2026): mindestens zwölf eigene Dart-Sets, in Blender modelliert (Barrel-Formen, Griffe, Flight-Bilder, Schäfte, Materialien). Jedes Set zeigt Gewicht und vier Werte mit echter Wirkung beim Wurf. Dazu eine Statistik je Set: Würfe, Schnitt pro Dart, Trefferquoten, bestes Leg. Neue Sets werden freigespielt, keines ist immer das beste.
- *Test:* Kein Aufbau ist in der Simulation immer der beste.

## Meilenstein 4: Karriere

**Q. Die Kneipe [DU]:** Raum in Blender, Detail vor allem **hinter** der Wurflinie (dorthin schaut die Gegnerkamera). Eingebackenes Licht, ein Echtzeitschatten, warme Lampe, Tafel als Punktestand.

**R. Menüs und Wege:** Start, Modi, Gegnerwahl, Intro, Ergebnis mit Revanche. Zurück-Taste, Fokusführung in Dialogen. *Test:* Erster Wurf nach höchstens drei Tipps.

**S. Karriere und Freischaltungen [DU]:** Kneipe (Einfach-Out), Verein (ab hier Doppel-Out), Stadtmeisterschaft als K.-o.-Turnier mit acht Spielern. Münzen für Outfits, Flights und Jubelgesten, kein Echtgeld. Niederlagen nehmen nichts weg; Rivalen kehren stärker und neu gekleidet zurück.

**T. Tutorial und Barrierefreiheit:** Fünf Schritte mit echten Würfen, jederzeit überspringbar. Tastaturspiel, reduzierte Bewegung, farbenblinde Scheibe, Linkshänder.

**U. Selma, Rex und Markenzeichen [DU]:** Zwei weitere Figuren, sechs persönliche Gesten, Siegerkamera.

## Meilenstein 5: Breite und Veröffentlichung

**V. Mehr Modi:** Rund um die Uhr, Finish-Training, neue Challenge. Cricket danach.

**W. Statistik und Tagesziel:** Schnitt, Finish-Quote, bestes Leg, 10 Erfolge, tägliche Aufgabe mit festem Seed.

**X. Klang und Finalbühne [DU]:** Raumklang, Publikum, kleine Arena, Konfetti. Publikum und Musik lassen sich nicht überzeugend per Skript erzeugen, dafür brauchen wir freie Dateien. Bis dahin wird der Schalter „Musik" ausgeblendet.

**Y. Leistung [DU]:** Automatische Qualitätsstufen, Ladebildschirm, Wiederherstellung bei Grafikverlust. Messung läuft ab Schritt A mit, hier wird nur feinjustiert. Mittel: höchstens 90 Zeichenaufrufe und 120.000 Dreiecke.

**Z. Veröffentlichung [DU]:** Automatische Prüfung auf GitHub, `README.md` und `docs/concept.md` anpassen (beschreiben noch das Zurückziehen), optional installierbar und offline, Hosting wählen.

---

## Blender- und Aseprite-Ablauf (E, I, M, N, U)

1. `tools/characters/specs/<id>.json` beschreibt Maße, Frisur, Kleidung, Farben.
2. Blender läuft ohne Fenster: Skelett → Körper aus Ringen → Gewichte → Schattierung → Animationen → GLB.
3. Aseprite exportiert per Skript Gesichter, Farbpalette, Shirt-Logos, Porträts und Symbole.
4. `@gltf-transform/cli` komprimiert mit Meshopt. Ein Prüfskript kontrolliert Knochen, Dreiecke, Clips und Dateigröße.
5. Vorschaubogen mit vier Ansichten und sechs Posen zur Freigabe.

**Ehrliche Erwartung:** Per Skript entstehen saubere, einheitliche Figuren auf dem Niveau eines ordentlichen Indie-Handyspiels. Schwächen sind Hände, Haare und Bewegungsgefühl. Deine Handarbeit bringt dort am meisten: zuerst Wurfhand, dann Gesichter, dann Wurf- und 180-Pose.

## Reihenfolge, Risiken und Kürzungen

- **Kritischer Weg:** A → B → C → D → G → H → J, parallel dazu ab B: E → F und E → I → J.
- **Größte Risiken:** Timing plus Schwanken überfordert (früh in D testen, Ausweg „Ruhig"). Figuren überzeugen nicht (Freigaben in E und I, bevor weitere entstehen). KI-Züge langweilen (Obergrenzen in J).
- **Bei Bedarf zuerst streichen:** Arena, Tagesziel, Cricket, Gesten, Selma, Avatar-Zusatzteile. **Nie streichen:** A bis K.
- **Downloads:** Pakete, Schriften und Klänge frage ich jeweils vorher mit Quelle und Größe an.

## Verifikation

- **Je Schritt:** `npm run build` und `npx vitest run` müssen fehlerfrei sein, dazu der genannte Test.
- **Automatisch:** Feldgleichheit, 62 Felder erreichbar, X01-Regeln, Finish-Wege, KI-Schnitt, Übernahme alter Spielstände, Ablauf ohne Hänger.
- **Im Browser:** `npm run dev`, Bildschirmfotos bei 390×844, 844×390 und 1440×900, Konsole ohne Fehler.
- **Am Handy:** Der Dev-Server ist im selben WLAN erreichbar (Port 4173). Du prüfst Wurfgefühl und Flüssigkeit in D, J und Y.
- **Speicher:** Nach 100 Aufnahmen bleiben Geometrie- und Texturzahl unverändert.

**Noch nicht geprüft:** Das Spiel wurde für diesen Plan nicht gestartet, weil keine Pakete installiert sind. Falsche Dartrichtung und Drahtlage sind aus dem Code berechnet und werden zu Beginn von A im Browser bestätigt. Trefferquoten für Menschen beruhen auf Annahmen und werden in D gemessen.

## Nächster Schritt

Begonnen wird mit **Meilenstein 1 (A bis D)**, mit Halt in D für den Wurftest. Startprompt und technische Details: [handoff.md](handoff.md). Danach folgt Meilenstein 2 mit dem Stilblatt der Figuren.
