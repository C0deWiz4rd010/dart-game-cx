# Dart Strike, Teil 3: RPG, Statistik, Animation und Grafik (A bis Z)

**Umgesetzt am 27.12.2026, A bis Z.** Abweichungen und Gründe stehen in [entscheidungen.md](entscheidungen.md) (Zeilen 5A bis 5Z), Zahlen in [messwerte.md](messwerte.md).

## Context

Der Polish-Plan ist fertig und online (develop, Stand 97197ab, 1008 Tests grün). Du wolltest zehn unterschiedliche Verbesserungen im Detail, mit Schwerpunkt auf RPG, Statistik, Animation und Grafik.

**Grundlage:** 30 Ideen aus vier Durchgängen durch den Code. Zwei weitere Durchgänge haben sie gegengeprüft und dabei viele Denkfehler gefunden. Daraus habe ich die zehn stärksten gebaut und Doppeltes zusammengelegt.

**Was heute fehlt**
- **RPG:** 19 von 29 Aufstiegen geben gar nichts. Sieben von zwölf Talenten ändern nur Münzen oder Preise. Die Eigenart „Doppelnase“ bringt 0,24 mm, das spürt niemand.
- **Statistik:** Die Seite hat nur eine Kurve, und die mischt alle Formate. Die „Streuung“ auf dem Ergebniszettel ist falsch berechnet. Welches Doppel dir liegt, weiß das Spiel nicht.
- **Animation:** Darts stecken schlagartig still. Alle Figuren stehen und gehen gleich. Deine eigene Figur sieht man nie werfen.
- **Grafik:** Darts werfen keinen Schatten auf die Scheibe. Alle Menüs benutzen dieselbe grüne Tafel aus Farbverläufen.

## Die zehn Punkte

| Nr. | Punkt | Was du davon hast | Schritte |
|---|---|---|---|
| 1 | **Der Treffer lebt** | Darts werfen Schatten, zittern nach und werden einzeln gezogen | C, D |
| 2 | **Dein großer Wurf von außen** | Wiederholung wie im Fernsehen, mit deiner Figur | F |
| 3 | **Licht mit Regie** | Der Raum dunkelt vor dem Matchdart ab, Neon pulst bei 180 | E |
| 4 | **Werte, die man sieht** | Echtes Wurfbild, und in Millimetern, was Training bringt | G, H |
| 5 | **Trefferkarte und Scheibenmeister** | Quote je Doppel, und jede Zahl der Scheibe wird Bronze, Silber, Gold | I, J |
| 6 | **Kneipenchronik** | Matchkurve, Matchbuch und Verlauf über Wochen | K, L |
| 7 | **Spielstile und spürbare Eigenarten** | Vier Stile mit einem Kniff, den du selbst zündest | M bis P |
| 8 | **Aufstiege, die etwas bedeuten** | Entweder-oder-Talente, Aufstiegsszene, Armbänder an der Wurfhand | Q bis S |
| 9 | **Figuren mit Charakter** | Eigene Haltung, Fauststoß, Publikum, das mitfiebert | T bis V |
| 10 | **Menüs zum Anfassen und eine Kneipenliga** | Gerenderte Tafeln und Knöpfe, Saison mit Tabelle und Erzrivale | W bis Y |

## Leitlinien

| Thema | Festlegung |
|---|---|
| Werte | Alle Boni zusammen heben den Schnitt um höchstens 10 %. Belegt sind heute 4,5 bis 7,1 %, aber ohne Nerven, Ausdauer und Eigenarten. Deshalb kommt A zuerst. Reicht der Platz nicht, ersetzt ein neuer Bonus einen alten. |
| Fairness | „Gleiche Bedingungen“ schaltet auch die neuen Kniffe ab. |
| Bildspeicher | Das Match am Automaten liegt schon bei 96 von 96 MB. Neues in 3D nutzt Eckfarben und Berechnung. Kleine Bilder (Schatten, Einstiche, Staub) zusammen unter 0,2 MB, notfalls an anderer Stelle eingespart. |
| Zeichnen | Höchstens 90 Aufrufe und 120.000 Dreiecke. Jeder neue Shader wird in `three/programs.ts` angemeldet, sonst stockt der erste Wurf. |
| Spielstand | Version 2 bleibt, neue Felder sind optional. Alles zusammen unter 10 KB. |
| Tempo | Keine Szene hält dich auf: ein Tipp überspringt sie, die Ergebniskarte kommt nicht später als heute. |
| Zugang | „Weniger Bewegung“ und Farbenblind-Palette gelten für alles Neue. |

---

## Phase 1: Sofort sichtbar

### A · Messen, bevor etwas stärker wird
1. `tools/balance/measureGrowth.ts` und `tests/rpg.test.ts` rechnen künftig mit `tweakOf` (`rpg/gear.ts`), also mit Nerven, Ausdauer und Eigenarten.
2. Neu `tools/balance/traits.mjs`: Wirkung jeder Eigenart für die drei Musterspieler auf allen vier Wurfhilfen.
3. Ergebnis in `docs/messwerte.md`: So viel Platz bleibt bis 10 %. Danach richten sich M und N.

### B · Platz und Ruhe bei den Animationen
1. `clips.glb` hat nur noch 21 KB frei, fast die Hälfte ist Beschreibungstext. Puffer und Zugriffe beim Bauen zusammenlegen.
2. Überblendungen starten vom falschen Gewicht, wenn man sie abbricht (`AnimationController.play`). Künftig läuft die alte Haltung sauber aus. Sichtbar vor allem in der Bar.
3. Test: größter Winkelsprung je Bild bei schnellem Wechsel.

### C · Der Treffer bekommt Gewicht (`three/DartLayer.ts`)
1. **Schatten:** Ein weicher Schatten läuft im Flug über die Scheibe und trifft sich beim Einschlag mit der Spitze. Ein Netz mit Instanzen, höchstens 35 % dunkel, passend zur Hauptlampe.
2. **Nachzittern:** Der Dart schwingt rund 350 ms um seine Spitze. Leichte Sets schnell, schwere träge, nach `weightG` und `stability`. Dichte Nachbarn wackeln mit.
3. **Flug:** Der Dart rollt und pendelt sich ein, gut zu sehen in der Zeitlupe. Der Trefferpunkt bleibt exakt gleich.
4. **Teilchen:** Sisalfasern auf der Scheibe, Funken am Draht, Kunststoffblitz am Automaten.

### D · Abräumen und Spuren
1. Darts werden einzeln im Takt des vorhandenen Tons gezogen (110 ms). Der nächste Wurf wartet nie darauf.
2. Abpraller klappern auf den Boden, hüpfen einmal und bleiben bis zum Ende der Aufnahme liegen.
3. Nach dem Ziehen bleiben kleine Einstiche. Am Ende des Legs siehst du dein Wurfbild auf der Scheibe.
4. `clear` in zwei Wege teilen: sofort (Wiederholung, Laden, Bar) und gezogen (Match).

### E · Licht mit Regie
1. Vor einer Aufnahme, die das Match entscheiden kann, dunkelt der Raum ab. Beim Zielen selbst ändert sich nichts mehr. Sitzt der Dart, geht das Licht warm auf.
2. Bei 180 pulsieren die Wände mit dem Neon. Heute kann das nur die Spielhalle (`three/room.ts`, `animate`), künftig jeder Raum.
3. Lichthof um Lampen und Schriftzug, Staub im Lampenkegel.
4. Die eigene Hand bekommt das Licht des Raums. Heute leuchten immer Kneipenlampen, in Halle und Spielhalle wirkt sie dadurch aufgeklebt (`FirstPersonArm.ts`).
5. Dart und Draht spiegeln den echten Raum, Augen und Haare bekommen eine Glanzstelle. Die Farben der Scheibenfelder bleiben unverändert.

### F · Dein großer Wurf von außen (`three/ThrowReplay.ts`, `shots.ts`)
1. Nach Matchdart, 180 oder hohem Finish: deine Figur an der Linie, der Arm schnellt vor, Schnitt neben den Dart, Einschlag mit Zittern, Jubel.
2. Höchstens 2,5 Sekunden und zweimal je Match. Bei 180 ersetzt es das heutige Bild.
3. Deine Figur hält dabei dein eigenes Set. Schon steckende Darts bleiben stehen.
4. Der Knopf für den besten Wurf des Tages nutzt dieselbe Fassung.

## Phase 2: Statistik

### G · Ehrliche Zahlen
1. **Fehler beheben:** Die Streuung auf dem Zettel misst künftig den Abstand zum Ziel, nicht zur Mitte aller Treffer (`ui/hitPicture.ts`).
2. **Fehler beheben:** Die Schnittkurve trennt 170, 301, 501 und 701 (`screens/statsView.ts`).
3. **Dein Wurfbild:** Ein Fadenkreuz mit Ellipse zeigt, wo zwei Drittel deiner Darts landen, gestrichelt dahinter der Vormonat.
4. Lotte sagt dazu einen Satz, aber nur bei klarem Befund.

### H · Wertelupe
1. Neben dem Wertenetz erscheint ein vergrößertes Triple 20 mit zwei Kreisen: Set von Haus aus und mit deinem Ausbau. Dazu Klartext, etwa „Pfeilstreuung 3,4 statt 4,0 mm“.
2. Beim Anprobieren in der Werkbank wächst oder schrumpft der Kreis sofort.
3. Schwanken, Zeitfenster und Tempo bekommen eigene kleine Bilder, gerechnet mit `throwParams` und deiner Wurfhilfe.
4. **Wirkungslose Werte grau zeigen.** Auf „Ruhig“ zählen Zeitfehler nicht, trotzdem kann man dort Punkte in Timing stecken. Lotte schlägt dann etwas Passendes vor.

### I · Trefferkarte
1. Neu `career/fieldStats.ts`: Treffer je Feld, dazu gezielte und getroffene Darts je Doppel, getrennt nach Scheibe und Automat. Rund 1 KB.
2. Eine große Scheibe glüht dort, wo du triffst. Ein Tipp auf ein Feld zeigt die Zahlen.
3. Umschalter „Doppel“: Quote ab 20 Versuchen mit Anzahl, ein Rat erst ab 30.
4. In der Kneipe zeigt auf Wunsch die echte 3D-Scheibe dieselbe Karte, über Eckfarben ohne neues Bild.
5. Abgebrochene Aufnahmen zählen mit (`bookOpenVisit` in `GameApp.ts`).

### J · Scheibenmeister
1. Jede Zahl und das Bull steigen von Bronze über Silber zu Gold. Startwerte: 10 Treffer, 5 Triple, 3 gezielte Doppel. Danach mit den Musterspielern nachmessen.
2. Die Zahl aus Metall wird auf deiner Scheibe wirklich bronzen, silbern oder golden, sichtbar bei jedem Wurf.
3. Dazu Münzen und Erfahrung, am Ende der Titel „Scheibenmeister“. Wurfwerte ändern sich nicht.

### K · Matchkurve auf dem Kneipenzettel
1. Neu `flow/matchStory.ts`: Zwei Kreidelinien laufen auf die Null zu, je Leg ein Abschnitt.
2. Marken für höchste Aufnahme, Führungswechsel, Überworfen, vergebenen Schlusswurf und Finish. Ein Tipp zeigt die drei Darts.
3. Eine Zeile fasst zusammen, etwa „Gewendet in Aufnahme 6 mit 95 Punkten“.
4. Nach dem Fortsetzen eines alten Matches fehlt der Anfang, dann bleibt es bei der Tabelle.

### L · Chronik
1. **Verlauf:** Schnitt, Finish-Quote und Doppelquote über Legs oder 26 Wochen. Marken zeigen Aufstieg, neues Set und Pokal.
2. **Matchbuch:** die letzten 40 Matches mit Porträt, Ergebnis und Stempel.
3. **Form:** die letzten fünf Ergebnisse und ob du über oder unter deinem Üblichen liegst.
4. Rund 4 KB, geschrieben nur am Matchende.

## Phase 3: RPG

### M · Eigenarten, die man merkt
1. Greift eine Eigenart, leuchtet der Dart in der Hand auf, und ein kleines Abzeichen erscheint. Auf dem Zettel steht, wie oft sie half.
2. In der Werkbank steht die Wirkung in Zahlen und als Bild (aus H).
3. Schwache Eigenarten bekommen eine zweite Hälfte. Beispiel Doppelnase: Nach verfehltem Doppel ist der nächste Versuch auf dasselbe Feld ruhiger.
4. Set-Stufe 9 ist heute leer. Dort verbessert sich deine Eigenart einmal.
5. Jede Änderung wird mit A gemessen. Münzen aus dem „Glücksbringer“ gibt es nur gegen Gegner.

### N · Spielstile (`rpg/style.ts`)
1. Ab Stufe 5 wählst du bei Lotte einen Stil und kannst dort jederzeit wechseln.
2. Jeder Stil hat einen Kniff, der sich durch passendes Spiel etwa zweimal je Leg auflädt. Du zündest ihn vor dem Ausholen per Knopf oder Taste Q, oder du sparst ihn fürs Doppel.
3. Zuerst zwei Stile:
   - **Ruhepol**, „Durchatmen“: ein Dart mit deutlich weniger Schwanken.
   - **Showman**, „Ansage“: Feld antippen. Triffst du, tobt das Publikum und der Kniff ist wieder voll. Sonst ist er weg.
4. Die Ladung liegt im Zwischenstand des Matches. Fortsetzen lädt sie nicht neu auf.

### O · Zwei weitere Stile
1. **Kracher**, „Vollgas“: schneller Dart mit breitem Zeitfenster, aber mehr Streuung. Dafür braucht `resolveThrow` einen Tempofaktor. Auf „Ruhig“ wirkt er anders, weil dort kein Zeitfenster zählt.
2. **Rechner**, „Plan B“: Der nächste Dart auf das vorgeschlagene Feld wird etwas genauer.
3. Kein Stil darf mehr als 2 Prozentpunkte stärker sein als ein anderer.

### P · Den Stil sieht man
1. Jeder Stil hat eine eigene Haltung der Wurfhand: ruhig, hart, hoher Bogen, verspielt (`characters/armPose.ts`). Der Zeitpunkt des Loslassens bleibt für alle gleich.
2. Finger und Atem bewegen sich nach dem echten Schwanken, nie dagegen.
3. Deine Figur wirft in der Wiederholung im selben Stil, dazu ein eigener Auftritt.
4. Jede Haltung prüfe ich einzeln als Bild, weil dir die Hände schon einmal nicht gefallen haben.

### Q · Talente neu
1. Zehn Paare statt drei Leitern. Du nimmst immer eins von zweien, so entsteht ein eigenes Profil.
2. Jedes Paar enthält mindestens ein Talent, das man im Spiel spürt. Beispiele: Publikum feuert dich an **oder** den Gegner, dafür mehr Lohn. Vier Aufträge zugleich **oder** einen am Tag tauschen.
3. Dargestellt als Bierdeckel an einer Holzwand, die man umdreht.
4. Umlernen bei Kalle kostet eine Lokalrunde. Gelernte Talente bleiben. Wo du beide eines Paares hast, bekommst du einen Punkt zurück.

### R · Aufstieg als Moment
1. Deine Figur vor dem Spiegel, Kalle schlägt die Glocke, dazu Vorher und Nachher deiner Werte (`ui/ceremony.ts`).
2. Jede der 30 Stufen bringt etwas: Talentpunkt, Armband, Geste, Auftritt oder Farbe.
3. Eine Holzleiste im Spielerbogen zeigt alle Stufen mit Bildern. Schon erreichte Stufen werden gesammelt überreicht.

### S · Armbänder an der Wurfhand
1. Sechs Stücke aus Blender: Lederband, Schweißband, Freundschaftsband von Mia, Taschenuhr am Band, Nietenband von Bruno, Glitzerarmband von Rex.
2. Du siehst sie bei jedem Wurf, an deiner Figur in der Bar und in der Wiederholung.
3. Jedes hat eine Herkunft und eine kleine Eigenheit bei Klang, Aussehen oder Lohn, nie beim Wurf.
4. Nur Eckfarben, je 150 bis 400 Dreiecke, kein neues Bild.

## Phase 4: Figuren und Oberfläche

### T · Jeder steht und geht auf seine Art
1. Heinz schlurft leicht gebeugt, Bruno geht breit, Rex trägt die Brust vorn, Mia wippt, Dr. Frost steht kerzengerade. Als Haltung über den vorhandenen Clips, nicht beim Werfen.
2. Eigenes Tempo je Figur, ohne rutschende Füße. Beim Anlaufen und in Kurven lehnt sich der Körper mit.
3. Für deine Figur wählst du eine Haltung: lässig, stolz, schüchtern oder breitbeinig.

### U · Begegnungen
1. Nach dem Match drehen sich beide zueinander, sehen sich an und stoßen die Fäuste zusammen. Die Siegerkamera wird dafür kürzer.
2. Bruno wischt sich vor dem Schlussdoppel die Stirn. Er ist der Einzige, der dort wirklich nervös wird.
3. In der Bar stoßen die Gläser wirklich an, Gäste stellen ihr Glas sichtbar ab und greifen beim Dartsholen zur Scheibe.
4. Handschlag und Schulterklopfen nur, wenn der Fauststoß sauber aussieht.

### V · Publikum
1. In der Halle klatschen Hände, Arme gehen hoch, bei einem Fehlwurf sacken alle zusammen. Berechnet im Shader, ein Zeichenaufruf wie heute.
2. Vor dem Matchdart wird es still, und alle beugen sich vor.
3. In der Match-Kneipe sitzen künftig fünf Stammgäste. Heute hört man dort Applaus, sieht aber niemanden.
4. Beide Räume neu backen und dabei die Bildfläche der Halle besser verteilen, sie ist heute am unschärfsten.

### W · Menüs werden Gegenstände (`tools/blender/flaechen.py`)
1. Hauptknopf als lackiertes Holzschild mit Schrauben, das beim Druck einsinkt.
2. Eigene Flächen: Karriere als Aushang mit Reißzwecken, Statistik als Kreidetafel, Werkstatt als Lederrolle.
3. Die Schrift bleibt echter Text. Fehlt ein Bild, bleibt der heutige Verlauf.
4. Neue Bildschirme fahren kurz herein, Münzen fliegen ins Münzschild. Alles unter 250 ms.
5. **Zuerst nur Startseite, Karriere, Statistik und Werkstatt. Die Bilder zeige ich dir, der Rest folgt nach deinem Urteil.** Bis dahin arbeite ich an X weiter. *(27.12.2026: für alle Menüs übernommen, die Statistik bekam statt der Kreidetafel Messinginstrumente, siehe 6A in `entscheidungen.md`.)*

## Phase 5: Langzeitziel

### X · Kneipenliga (`career/season.ts`)
1. Ab dem ersten Pokal: acht Leute, sieben Spieltage, jeder gegen jeden. Die Tafel in der Kneipe zeigt Tabelle und Ergebnisse.
2. Drei Klassen von Kreisliga bis Oberliga, die ersten zwei steigen auf. Einen Abstieg gibt es nicht.
3. Jede Saison hat eine angekündigte Besonderheit, etwa Doppel-In oder alle Spiele am Automaten.
4. Am Ende Siegerehrung, Wimpel an der Wand und Ruhm. Ruhm zählt nach Stufe 30 weiter und bringt nur Aussehen.
5. Ziel in der Simulation über 120 Sitzungen: höchstens vier hintereinander ohne etwas Neues. Heute sind es bis zu neun (über 60 Sitzungen).

### Y · Der Erzrivale
1. Wer dir in der Liga mehrmals knapp begegnet, fordert dich zu einer Serie über drei Abende heraus. Ablehnen kostet nichts.
2. Ihr einigt euch auf einen Einsatz: Münzen, ein Kleidungsstück oder ein peinlicher Satz an der Tafel.
3. Vor dem Match eine Duellkarte mit Bilanz, Schnitt und den letzten fünf Ergebnissen.
4. Der Rivale sagt, was er geübt hat, und das stimmt auch. Die Wirkung bleibt klein und wird gemessen.

### Z · Abschluss
1. Balance, Leistung und Bildspeicher vorher und nachher in `docs/messwerte.md`.
2. Kompletter Durchlauf online, offline und als installierte App, auch mit altem Spielstand.
3. Dokumente und Hilfetexte nachziehen. Danach Adresse und kurze Liste, was nur du beurteilen kannst.

---

## Zurückgestellt

Gute Ideen, die ich bewusst nicht eingeplant habe. Sag Bescheid, wenn du etwas tauschen willst.

| Idee | Warum nicht jetzt |
|---|---|
| Geschichten der Stammgäste zum Mitspielen | Viel neuer Inhalt und Text, am besten ein eigener Plan. Mein Favorit danach. |
| Hausregeln: Handicap wählen für mehr Lohn | Gut und nicht groß, passt nach der Liga |
| Wochenzeitung „Der Kneipenbote“ | Braucht die Chronik aus L und einige Wochen Spiel |
| Zopf und Schal schwingen nach | Fast alle Figurendateien neu bauen, sichtbar nur bei wenigen |
| Komprimierte Texturen (KTX2) | Schafft viel Speicher, braucht aber einen Download |
| CMU-Bewegungsdaten | Lohnt sich nur für Lachen und Aufstehen, braucht einen Download |

## Ablauf

1. Plan als `docs/plan-teil3.md` ins Projekt legen.
2. Je Schritt ein Zweig `feature/5a-…` bis `feature/5z-…`, keine Worktrees. Fertiges nach `develop` und pushen, das veröffentlicht automatisch.
3. Ohne Pause der Reihe nach. Einzige Ausnahme sind die übrigen Menüs in W, sie warten auf dein Urteil.
4. Nach jeder Phase eine kleine unabhängige Prüfung. Bestätigtes wird vor der nächsten Phase behoben.
5. `GameApp.ts` hat schon 2.133 Zeilen. Neue Logik kommt in eigene Dateien.
6. Kommen deine Messwerte vom Handy dazwischen, arbeite ich sie zuerst ein.

**Nicht ohne dein Ja:** Downloads, Schrift, Lizenz, Release, Merge nach `main`, Tag. Dieser Plan braucht keinen Download.

## Risiken

- **Balance:** Stile und Eigenarten teilen sich den kleinen Rest bis 10 %. Zeigt A, dass zu wenig Platz ist, ersetzen sie einen Teil der Schliffpunkte. Das sage ich dir vorher.
- **Umfang:** Am größten sind N bis P, W und X. Du kannst nach jeder Phase stoppen, jede steht für sich.
- **Hände und Berührungen:** Fauststoß und neue Wurfhaltungen können schlecht aussehen. Sie kommen nur ins Spiel, wenn die Bilder überzeugen.
- **Bildrate:** Dieser PC testet ohne Grafikkarte. Schatten, Staub und Publikum lassen sich auf Stufe „Niedrig“ abschalten.

## Verifikation

- **Je Schritt:** `npm run typecheck`, `npx vitest run`, `npm run build`. Zu jedem Fehler ein Test, der vorher fehlschlägt.
- **Balance:** `growth.mjs`, `traits.mjs`, `ladder.mjs` und `career.mjs` in `tools/balance/`, vorher und nachher.
- **Bild:** Aufnahmen von Treffer, Wiederholung, Licht, Haltungen und Menüs in 390×844, 844×390 und 1280×800, von mir angesehen und nachgebessert.
- **Bedienung:** mit echten Maus- und Fingerereignissen, auch 320×568, Konsole ohne Fehler.
- **Leistung:** Aufrufe, Dreiecke, Bildspeicher und neue Shader je Abschnitt, dazu `?messen` auf deinem Gerät.
- **Spielstand:** alter Stand lädt, zwei Tabs zahlen nichts doppelt, Fortsetzen mitten im Match stimmt.
- **Online:** nach jedem Push den geänderten Teil auf https://c0dewiz4rd010.github.io/dart-game-cx/ durchspielen.
