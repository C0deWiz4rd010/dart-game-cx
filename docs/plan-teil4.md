# Dart Strike, Teil 4: Druck, Werkbank, neue Orte, neue Leute, Geschichte (A bis Z)

## Context

Beim Spielen auf dem Handy kamen viele Punkte zusammen: mehr Orte, Gegner, Personen, lebendigere Welt, Storymodus, Darts und Werte sichtbar aufmotzen, Nervosität bei großen Turnieren, Mimik in den Ecken, ein auffindbarer Laden. Dazu gelbe und orange Zahlen, die niemand versteht. Hoch, quer und Desktop sollen gleich gut aussehen, Bilder und Modelle möglichst aus Blender. Die Stimmen kommen ganz ans Ende.

**Antworten auf die direkten Fragen**

| Frage | Befund im Code |
|---|---|
| Warum ist die 20 gelb, 17 und 10 orange? | Kein Fehler, aber nirgends im Spiel erklärt: „Scheibenmeister“. Wer eine Zahl oft trifft, bekommt sie in Bronze (orange), Silber oder Gold. Erklärt wird es nur in der Statistik. → **A** |
| Passiert etwas, wenn ich Ruhe erhöhe? | Ja, aber kaum sichtbar: Ein Punkt nimmt 0,18 mm von rund 14 bis 16 mm Schwanken weg, etwa 1 %. → **F, G** |
| Reagieren die Figuren in den Ecken? | Der Gegner ja, aber sein Bild ist winzig. Deine eigene Figur nicht, sie ist ein Standbild. → **J** |
| Wo ist der Laden? | Es gibt keinen. Gekauft wird verstreut: Sets und Teile im Koffer, Kleidung beim Avatar, Deko bei Kalle. → **C** |
| Kann ich Darts zusammenbauen? | Ja, unter „Teile“, aber nur als Textkarten. → **D, E** |
| Gibt es schon Druck? | Nur beim letzten Dart eines Legs (Fertigkeit Nerven), dazu Brunos Doppelschwäche. Bühne, Finale und eine 180 des Gegners bewirken nichts. → **G bis I** |

**Feste Grenzen:** Alle Wurfboni zusammen bleiben bei höchstens 10 %. Druck ist deshalb ein *Malus*, den gute Werte abbauen, kein neuer Bonus. 96 MB Bildspeicher, 90 Zeichenaufrufe, 120.000 Dreiecke. Spielstand Version 2, nur optionale Felder. Neue Logik in eigene Dateien, `GameApp.ts` hat schon 2.480 Zeilen.

**Arbeitsweise:** Jeder Buchstabe ist eine Phase. **Nach jeder Phase wird committet und gepusht:** `feature/…`-Zweig im Projektordner, prüfen, nach `develop`, Push (geht live), kurz auf der Live-Seite nachsehen. Erst dann beginnt die nächste. Große Phasen bekommen auch Zwischenstände, wenn sie grün sind. Keine Worktrees, keine Downloads, keine großen Agentenläufe, `main` bleibt unberührt.

---

## Block 1: Sofort spürbar

### ✅ A. Zahlen auf der Scheibe verständlich machen
1. Im Match bleiben alle Ziffern gleich hell. Bronze, Silber und Gold wandern auf kleine Metallnieten neben der Ziffer (in Blender gebaut, `tools/blender/board.py`).
2. Farben neu abstimmen: `#ff9a5c` wirkt wie eine Warnung, daraus wird echtes Bronze (`NUMBER_METALS` in `src/game/three/boardGeometry.ts`).
3. Beim ersten Mal ein kurzer Hinweis: „Deine 20 ist jetzt aus Gold, weil du sie so oft triffst.“ Mit Knopf zur Trefferkarte.
4. Schalter „Meisterzahlen“ in den Optionen. Hilfe und Trefferkarte nennen dieselben Worte.

5. **Auftragszettel am E-Dart:** Er liegt heute oben links auf der Pixelanzeige über der Scheibe (`LedBoard.ts`). Am Automaten rückt er direkt darunter, samt der kurzen Meldung („5 von 6“) und dem aufgeklappten Zettel. Aussehen und Verhalten bleiben sonst genau so.
   - Die Unterkante der Anzeige kommt aus der Kamera (`BoardScene.ts`, `cameraFit.ts`) und geht als CSS-Wert an `.quests__tab` und `.quests__panel` in `src/styles/hud.css`. So passt es in jeder Größe und für Linkshänder.
   - An der Sisalscheibe ändert sich nichts. Geprüft wird, dass sich Zettel und Anzeige in keiner der vier Größen berühren und der Zettel weder Scheibe noch Wurf stört.

### ✅ B. Aufbau für Hochformat, Querformat und Desktop
1. Hinweiskästen überdecken heute im Querformat die ganze Werkbank. Neu: schmale Sprechblase am betroffenen Teil, wegtippbar (`src/ui/screens/tip.ts`).
2. Startseite: sechs Kacheln statt fünf (der Laden kommt dazu), im Hochformat 3 × 2. „Spielmodi“ wird nicht mehr abgeschnitten.
3. Desktop: ab etwa 1100 px ein breiteres Feld mit zwei Spalten, statt einer schmalen Leiste mit viel Leerlauf.
4. Quer: Inhalt links, Bühne rechts, Hauptknopf immer sichtbar.
5. Gilt danach für jede neue Seite, geprüft in 320×568, 390×844, 844×390 und 1280×800.

### ✅ C. Ein richtiger Laden
1. Neue Seite „Laden“ mit Regalen: Darts, Teile, Flights, Kleidung, Gesten, Deko. Grundlage ist die vorhandene Liste `UNLOCKS` samt `buy` in `src/game/career/career.ts`.
2. Ladentheke mit Samt, Glasvitrine und Messingschildern aus Blender (`flaechen.py`, `icons.py`).
3. Vorschau in 3D vor dem Kauf, mit „Was ändert sich?“ und „Probewurf“.
4. Marken: Neu, Reicht dein Geld, Fehlt noch: Verein. Nichts Gesperrtes ohne Grund.
5. Drei Wege hinein: Startseite, Vitrine in der Bar (neuer Ort in `bar/places.ts`), Knopf in der Werkbank. Die alten Kaufstellen bleiben und nutzen dieselbe Kauffunktion.

---

## Block 2: Darts und Werte

### ✅ D. Werkbank zum Zusammenbauen
1. Der Dart schwebt zerlegt über der Bank: Spitze, Barrel, Schaft, Flight einzeln. Antippen wählt das Teil, darunter liegen die passenden als Bilder.
2. Beim Einsetzen schraubt sich das Teil sichtbar und hörbar fest, dann eine kurze Drehung im Licht.
3. Jedes Teil bekommt ein gerendertes Bild statt Text. Eigenes Kommando in `tools/blender/dart.py`, wie bei der Wurfleiste.
4. Klarere Worte: „In die Hand nehmen“ wird „Damit spielen“, direkt auf der Set-Karte und mit Marke „Spielst du gerade“.
5. Vorher und nachher nebeneinander, Probewurf mit einem Fingertipp.
6. Dateien: `workshop.ts` und `bench.ts` aufteilen, `DartStage.ts`, `dartFactory.ts`, `src/game/rpg/parts.ts`.

### ✅ D2. Spielhilfe (Wunsch von John)
Die Hilfe im Match erklärt zuerst das laufende Spiel: Ziel, Zählweise, Schluss, Tipps, was auf der Anzeige steht, und die Bronze-, Silber- und Goldsterne. Alle übrigen Spiele zum Nachschlagen darunter.

### ✅ E. Mehr Teile und eigene Flights
1. Je zwei neue Spitzen, Schäfte und Flightformen. Regel bleibt: ein Wert rauf, einer runter (`PART_SHIFT` 3). Die Stärke steigt also nicht.
2. Flight-Werkstatt: zwölf Muster (Streifen, Flammen, Karo, Anker, Totenkopf, Blitz …) in Blender gerendert, zwei Farben frei, dazu bis zu drei Buchstaben.
3. Barrel-Farben und neue Veredelungen (Kupfer, Perlmutt, Holz), nur fürs Auge.
4. Vier neue Sets, eins je neuem Ort und eins als Schlusspreis der Geschichte, alle mit gleichem Wertebudget.
5. Eigene Kreationen erscheinen in Hand, Scheibe, Wurfleiste und Porträt (`lookKey`).

### ✅ F. Werte, die man sieht
1. **Ruhe:** Hand und Dart zittern sichtbar weniger, das Fadenkreuz zieht beim Zielen eine feine Spur, die mit Ruhe kürzer wird (`FirstPersonArm.setAim`, `Reticle.ts`). Gezeigt wird genau das echte Schwanken.
2. **Präzision:** feiner Streukreis im Probewurf. **Tempo:** gestreckte Flugbahn und Luftspur. **Nachsicht:** breiteres grünes Fenster am Ring.
3. Nach jeder Stufe eine Vergleichsszene: links alt, rechts neu, dieselbe Hand, daneben die echten Zahlen („schwankt 14,9 statt 15,1 mm“).
4. Stufen 2, 4 und 6 geben ein sichtbares Abzeichen, etwa Griffband, Wurfschuhe oder ruhigere Haltung der eigenen Figur.
5. Ehrlich bleiben: Ein Punkt ist klein und das steht auch so da. Groß wird Ruhe durch G.

---

## Block 3: Druck und Nerven

### ✅ G. Der Puls (Regeln)
Neue Datei `src/game/flow/pressure.ts`, reine Rechnung aus dem Matchzustand. Fortsetzen und Vorspulen ergeben immer dasselbe.

| Quelle | Druck (Startwerte, werden gemessen) |
|---|---|
| Kneipe / Verein / Stadthalle / Palast | 0 / 5 / 15 / 30 |
| Halbfinale / Finale | +8 / +15 |
| Matchdart, für dich oder gegen dich | +20 |
| Gegner wirft 140+ / 180 / hohes Finish | +8 / +20 / +20 |
| Eigenes Überwerfen, vergebenes Doppel | +10 / +8 |
| Eigene starke Aufnahme | −10 bis −20 |

1. **Wer wie damit umgeht:** Nerven dämpfen am stärksten, dazu Ruhe, Spielerstufe und Bühnenerfahrung (gespielte Finals). Neulinge spüren den Palast deutlich, Routiniers kaum.
2. **Wirkung:** bei vollem Puls höchstens +25 % Schwanken und ein bis zu 12 % engeres Zeitfenster. Umsetzung über das vorhandene `tweak` in `GameApp.ts`.
3. **Gegenmittel „Durchatmen“:** einmal je Aufnahme halten, der Puls sinkt sichtbar. So bleibt es Können statt Pech.
4. **Lohn:** Wer unter Druck trifft, bekommt mehr Erfahrung für Nerven und den Titel „Eiskalt“.
5. **Fair:** Aus bei Übung, Einwerfen und Tutorial. Bei „Gleiche Bedingungen“ und zu zweit gilt derselbe Druck für alle. „Locker“ und „Ruhig“ halbieren ihn, in den Optionen lässt er sich ganz abschalten.

### ✅ H. Druck, den man fühlt
1. Pulsanzeige am eigenen Porträt: Messingring mit Herzschlag, ruhig grün bis rot, dazu ein Symbol, nicht nur Farbe.
2. Leiser Herzschlag im Klang und als Vibration, Publikum wird still, Rand dunkelt ab (vorhandenes `stageLight.ts`).
3. Hand zittert, Schweißtropfen, bei Entlastung ein Ausatmen.
4. Kurzer Text, warum: „Finale“, „180 von Rex“. Beim ersten Mal eine kleine Erklärung.
5. „Weniger Bewegung“ schaltet Zittern und Abdunkeln ab, die Anzeige bleibt.

### ✅ I. Auch Gegner bekommen Druck
1. Deine 180, dein hohes Finish oder dein Matchdart beeindruckt sie. Ihre Streuung wächst über `spreadFactor` in `src/game/ai/planDart.ts`.
2. Jede Figur hat ein eigenes Nervenkostüm in `roster.ts`: Dr. Frost bleibt kalt, Bruno bricht bei Doppeln ein, Mia blüht auf, Rex wird wütend und besser, bis er zweimal patzt.
3. Man sieht es: Schweiß, Blick zur Seite, längeres Zögern, passender Spruch.
4. Vor dem Match steht auf der Karte, wie nervenstark jemand ist.

### ✅ J. Mimik und Gestik in den Ecken
1. Deine Figur reagiert endlich mit. Live gezeichnet wird immer nur, wer gerade reagiert, das kostet nicht mehr als heute (`copyPortrait` in `BoardScene.ts`).
2. Bilder größer. Bei großen Momenten springt das Porträt kurz als Karte heraus: Jubel, Schock, Wut, Grinsen, Schwitzen, Erleichterung.
3. Alle 16 Gesichtsausdrücke nutzen, dazu Handgesten im Bild: Faust, Kopfschütteln, Stirnwischen, Klatschen, Augenreiben.
4. Beide reagieren auf jede Aufnahme passend zum Charakter, nicht nur auf 180 (`turnShow.ts`: `ownMood`, `watchMood`).
5. Nie über Scheibe, Zahlen oder Knöpfen. Zu dritt und zu viert nur der Ausdruck.

---

## Block 4: Neue Leute

### ✅ K. Figurenwerkstatt verbessern
1. Mehr Vielfalt in `tools/characters`: neue Frisuren, Bärte, Hüte, Jacken, Körperformen, Altersfalten.
2. Feinere Stoffe und Haut beim Backen, bessere Kleiderfalten.
3. Neue Bewegungen im gemeinsamen Skelett: Faust, Kopfschütteln, Handtuch, Zuprosten, Einmarsch, Klatschen. `clips.glb` bleibt unter 600 KB.
4. Mehr Auswahl beim eigenen Avatar: zwei Köpfe, vier Frisuren, drei Outfits, drei Accessoires.

### ✅ L. Sechs Turniergäste bekommen eigene Körper
Paul, Jule, Uwe, Jörg, Gerda und Ronny sind heute umgefärbte Kopien. Jede Person bekommt ein eigenes Modell, Porträt, Haltung, Wurfstil, Sprüche und Nervenkostüm.

### ✅ M. Sechs ganz neue Personen (eigene Erfindungen)
1. **Enno Tide**, wettergegerbtes Hafenoriginal, wirft langsam und unbeirrbar.
2. **Pia Funke**, junges Streamtalent, schnell und launisch.
3. **Violetta Samt**, Varietékünstlerin, lebt vom Publikum.
4. **Opa Willi**, Festzeltlegende, zittert, bis es zählt.
5. **Der Buchhalter**, rechnet jedes Finish, hasst Überraschungen.
6. **Viktor Kron**, amtierender Champion und Endgegner im Palast.

Dazu Nebenfiguren aus vorhandenen Teilen, etwa Reporter und Schiedsrichter. Je Modell unter 900 KB, geladen erst bei Bedarf.

### ✅ M2. „Wohin?“ wird ein gezeichneter Lageplan (Wunsch von John)
Heute ist „Wohin?“ in der begehbaren Bar eine graue Liste aus Knöpfen. Der Platz vor den neuen Orten ist Absicht: Jeder neue Ort bekommt seinen Plan dann gleich mit.

1. **Der Raum von oben:** In Blender gerendert aus dem echten Raummodell, als kleines Puppenhaus ohne Decke, auf einem Holzbrett mit Messingrahmen. Ein Bild je Ort, unter 120 KB, geladen beim ersten Öffnen.
2. **Orte als Messingnadeln** mit den vorhandenen Blender-Zeichen, genau dort, wo das Ding steht (`BAR_PLACES`, `HALL_PLACES`, `ARCADE_PLACES`). Antippen hebt die Nadel an und zeigt Name, einen Satz und „Hingehen“.
3. **Gäste als kleine runde Porträts** an ihrem wirklichen Platz. Wer etwas von dir will, hat die Marke dabei (Auftrag, Ligaspiel, Turnier).
4. **Du bist auch drauf:** eigenes Gesicht mit Blickrichtung. Beim Wählen läuft eine Kreidelinie den echten Weg entlang (`floor.ts`), dann geht die Figur los.
5. **Stadtplan:** Eine zweite Seite zeigt Kneipe, Spielhalle und Stadthalle als gemalte Häuser bei Nacht, später Palast, Hafen und Festzelt. Was noch zu ist, steht im Nebel und sagt, wann es aufgeht.
6. **Hoch, quer, Desktop:** hoch der Plan oben und die Auswahl darunter, quer und am Desktop nebeneinander. Tippflächen mindestens 44 px, eng stehende Nadeln rücken auseinander.
7. **Tastatur und Vorlesen** behalten die Liste mit denselben Namen, „Weniger Bewegung“ zeigt die Linie sofort.

---

## Block 5: Neue Orte

### ✅ N. Der Kronenpalast
Große Bühne im Geist der berühmten WM-Hallen, mit eigenem Namen.
1. Historische Glaskuppel, lange Biertische, kostümierte Fans, Banner, Lichtbrücken, große Leinwand. Neues `palast.py` auf Basis von `raumkit.py` und `leute.py`.
2. Einmarsch durch die Menge mit Licht, Nebel, Musik und Namen auf der Leinwand. Überspringbar.
3. Begehbar, mit Bühne, Spielergang und Umkleide.
4. Grenze 48.000 Dreiecke je Raum, Bilder je unter 600 KB.

### ✅ O. Kronenmeisterschaft
1. Neues Hauptziel nach der Stadtmeisterschaft: 16 Leute, vier Runden, 501 Doppel-Out, Finale über drei Gewinnlegs.
2. `cup.ts` rechnet heute fest mit acht Plätzen und wird auf acht oder 16 erweitert. Laufende Turniere bleiben gültig.
3. Voller Druck, eigene Pokale, Preisgeld, Siegerehrung, Eintrag in Album und Chronik.

### ✅ P. Hafenkneipe „Zum Klabauter“
Regen am Fenster, schwankende Lampen, Netze, Bullaugen, Nebelhorn. Begehbar, Heimat von Enno, Auswärtsspiele der Kneipenliga. Besonderheit: Alle paar Aufnahmen wiegt der Boden sanft.

### ✅ Q. Festzelt
Lichterketten, Bierbänke, Blaskapelle, Lebkuchenherzen. Nur als Spielort, nicht begehbar. Lautes Publikum, das Druck macht oder trägt, je nach deinen letzten Würfen.

**Stand:** fertig. Entscheidungen 7Z bis 8C. Ins Zelt führt der Stadtplan (Ligaspiel oder freies Match), dazu Heimspiele von Opa Willi und Violetta und der sechste Spieltag der Liga.

### ✅ Q1. STRIKE-O-MAT-Karte (Wunsch von John)
Die vier bunten Zahlen auf der Karte waren nur ein verstecktes Osterei, niemand konnte wissen, was sie tun. Daraus werden echte Spielertasten: 1 bis 4 Leute, mit Beschriftung und Gesichtern. Die Karte wird als Automat gestaltet, mit Leuchtanzeige, großem Startknopf und Kacheln mit Bildern. Das Osterei bleibt in den Tasten versteckt.

### ✅ Q1b. Echte Fankurve (Wunsch von John, eigene Phase)
Die Menge bei den Turnieren sieht gleichförmig aus und nicht wie echte Fans.
1. Neue Zuschauer aus Blender: verschiedene Körper, Gesichter, Frisuren, Alter, Kleidung mit Mustern, Fanschals, Trikots, Kostüme in Gruppen, Schilder, Schaumfinger, Fahnen, Becher.
2. Dichte wie auf einer echten Tribüne: ungleiche Abstände, Gruppen, Leute, die sich zueinander drehen, stehen, sitzen, filmen. Vorn fein gebaut, hinten als dichte Masse.
3. Bewegung: Wellen, Gesänge mit Schunkeln, Aufspringen reihenweise statt gleichzeitig, Blitzlichter, Handylichter, hochgehaltene Schilder bei 180.
4. Stadthalle, Kronenpalast und Festzelt. Grenzen bleiben: unter 48.000 Dreiecke je Raum, Bilder unter 600 KB, 90 Zeichenaufrufe.

### ✅ Q2. Die Spielhalle spielt mit (Wunsch von John, eigene große Phase)
Heute stehen die Geräte in der „Strike Zone“ nur herum. Danach lässt sich jedes benutzen: hingehen, Münze rein, spielen. Jedes Gerät ist ein eigener Zwischenstand mit Commit und Push.

1. **Grundgerüst** `src/game/arcade/`: ein Rahmen für alle Spiele (Einwurf, Anleitung in einem Bild, Pause, Ergebnis, Bestenliste), feste Schrittweite, eigener Zufall mit Startwert, Eingabe für Finger, Maus und Tasten. Die Regeln jedes Spiels sind reine Rechnung und einzeln prüfbar. Geladen wird ein Spiel erst, wenn man es startet.
2. **Flipper „Kometenjagd“:** ein echter 3D-Tisch aus Blender. Eigene Kugelphysik mit zwei Flipperfingern, Abzug zum Ziehen, Schlagtürmen, Schleudern, Zielen und Rampe. Anstupsen geht, zu viel davon heißt Tilt. Aufgaben in Kapiteln (Sonde starten, Mond umrunden, Komet fangen), Mehrkugelspiel, Extrakugel, Punktanzeige in Leuchtpunkten.
3. **Greifautomat „Greif zu!“:** Kran in 3D mit Schatten als Zielhilfe, pendelndem Seil und Greifer, der ehrlich zufasst. Zwölf Plüschtiere und Kuriositäten zum Sammeln, eigene Seite im Album, einige als Deko für die Kneipe. Kein Betrug: Wer mittig greift, gewinnt, und nach drei Fehlgriffen hilft Lotte nach.
4. **Rennsitz „Turbo 3000“:** Pixelrennen durch die Stadt bei Nacht, am Hafen und in den Bergen, mit Kurven, Verkehr, Windschatten und Turbo. Lenken mit Daumen, Tasten oder Ziehen, gegen den eigenen Geist.
5. **Lufthockey** in 3D gegen Lotte und die Gäste, jeder mit eigenem Stil und seiner Mimik aus J. Wer zuerst sieben Tore hat. Auch zu zweit an einem Gerät.
6. **Vier Bildschirmautomaten** in echtem Pixellook: **„Weltraum“** (Formation abschießen, Endgegner), **„Keksklau“** (Labyrinth, Kekse und schlaue Krümelmonster), **„Faustkönig“** (Boxen mit Ausweichen und Kontern nach Ansage), **„Blocksturz“** (fallende Steine mit eigenen Formen und Dartbonus). Eigene Namen, Figuren und Regeln, keine Kopie bekannter Spiele.
7. **Kleinkram:** Der Getränkeautomat klemmt manchmal und will einen Klaps, der Wechsler macht aus Münzen Spielmarken, die beiden Dartautomaten links und rechts zeigen Vorführrunden.
8. **Lohn:** Spielmarken und Lose. An Lottes Gewinntheke gibt es dafür Plüsch, Neonfarben, einen Flight und eine Geste. Kein echtes Geld, keine Zufallskäufe. Tagesgrenze, damit die Münzen aus dem Dartspiel ihren Wert behalten.
9. **Leben:** Gäste stehen an den Geräten, haben eigene Rekorde und meckern, wenn du sie schlägst. Aufträge, Bierdeckel und Orden für jedes Gerät. In der Geschichte (R bis U) bekommt die Halle ein Turnier.
10. **Grenzen:** je Spiel höchstens 90 Zeichenaufrufe und 400 KB Nachladen, flüssig auf dem Handy, hoch, quer und Desktop. „Weniger Bewegung“ nimmt Blitze und Wackeln weg. Alle Spiele haben einen leichten Modus und lassen sich jederzeit verlassen.

11. **Jedes Gerät sein eigenes Modell** (Wunsch von John: besonders kreativ, austoben): keine gleichen Kästen mit anderem Bild. Der Flipper mit Kometenkopf, „Weltraum“ als Raumkapsel, „Keksklau“ als Keksdose mit Mauseohren, „Faustkönig“ mit Boxhandschuhen am Pult, „Blocksturz“ aus versetzten Leuchtblöcken, dazu ein Tischgerät zum Gegenübersitzen („Ping“, ein Ballspiel für zwei mit eigenen Regeln).

### ✅ Q2b. Der zweite Automat (Wunsch von John)
Ein Gegenstück zum STRIKE-O-MAT, das ganz anders ist. Arbeitsname „NACHTSCHICHT“: runde Vektoranzeige statt Leuchtpunkten, eigene Pixelfigur (die Fledermaus Flix, frech, hängt kopfüber), Schwarzlicht und drei bis vier Spezialmodi, die es nirgends sonst gibt. Er wird erst später freigeschaltet, wenn der DART-O-MAT besiegt ist. Bis dahin steht er unter einer Plane in der Halle, brummt und leuchtet lila, und Lotte sowie die Karte am STRIKE-O-MAT machen neugierig. Schritt 1 ist die Plane, Schritt 2 (nach Q2) der Automat selbst.

Geprüft wird jedes Spiel mit einem Testspieler, der es bis zum Ende spielt, dazu Physik (keine Kugel bleibt hängen oder fällt durch die Wand), Bestenliste, Belohnung und Klicks mit echten Zeigern.

Für N bis Q: `RoomId`, `SiteId`, `ROOM_LIGHT`, `PULSE`, `SITES` und `venueOf` erweitern, dazu eigene Geräuschkulissen aus vorhandenem Material oder selbst erzeugt.

---

## Block 6: Geschichte und lebendige Welt

### ✅ R. Erzählwerk
1. Neue Dateien `src/game/story/` (Kapitel, Schritte, Bedingungen) und `src/ui/texts/story.de.ts`. Fortschritt als optionales Feld im Spielstand, rund 1 KB.
2. Szenen spielen in den echten Räumen: Kamera, Sprechblasen, Mimik, Antworten zur Auswahl. Tippen geht weiter, Überspringen geht immer.
3. Besondere Matches: Handicap, nur Doppel zählen, geliehene Darts, gestörtes Licht.
4. Die Karriere bleibt frei spielbar, bestehende Spielstände steigen passend ein.

### ✅ S. Kapitel 1 bis 3: „Rettet den Pfeil“
1. **Letzte Runde:** Kalle soll „Zum Pfeil“ in wenigen Monaten räumen. Die Stammgäste legen zusammen.
2. **Fremdes Wasser:** Im Hafen um Geld und Ehre, Enno wird Freund oder Gegner.
3. **Zeltgeflüster:** Festzelt, Violetta und ein verdächtig gutes Angebot.

### ✅ T. Kapitel 4 bis 6
4. **Heimspiel:** Stadthalle, Rex steht vor einer Entscheidung, deine Wahl zählt.
5. **Der Palast ruft:** Qualifikation, Training mit Dr. Frost, erster echter Druck.
6. **Krone:** Finale gegen Viktor Kron, zwei Enden, danach verändert sich die Kneipe dauerhaft.

Deine Wahl bestimmt, wer in deiner Ecke steht. Die Person darf dich im Match einmal beruhigen (senkt den Puls, kein Wurfbonus).

### ✅ U. Geschichten der Stammgäste
Heinz, Mia, Kalle, Bruno, Dr. Frost, Rex und Lotte bekommen je eine Nebengeschichte mit drei kurzen Szenen und einem Match. Lohn: Andenken im Album, Deko, Geste. Baut auf Aufträgen (`extras/errands.ts`) und Gesprächen in der Bar auf.

### ✅ V. Lebendigere Welt
1. ✅ **Das Fenster lebt** (Wunsch von John, statt des flachen Bilds): Draußen liegt eine kleine Straße mit echter Tiefe, in Blender in mehreren Ebenen gerendert. Geht man am Fenster vorbei, verschieben sich Häuser, Laternen und Dächer gegeneinander.
   - Tageszeit und Wetter: Abendrot, blaue Stunde, Nacht, Nebel, Regen und Schnee. Tropfen laufen an der Scheibe herunter, bei Schnee sammelt er sich am Fensterbrett, innen beschlägt das Glas.
   - Leben: Die Straßenbahn fährt vorbei und wirft Licht in den Raum, Leute mit Schirm und Hund, Fenster gegenüber gehen an und aus, eine Katze läuft übers Dach.
   - Überraschungen: Ein Gegner drückt sich vor dem Match die Nase platt, nach einem Turniersieg gibt es Feuerwerk, an der Litfaßsäule hängt das Plakat zum nächsten Turnier, bei Vollmond passiert etwas Seltenes.
   - Jeder Ort bekommt später seinen eigenen Blick, im Hafen zum Beispiel Schiffe und Leuchtturm. Grenzen: höchstens zwei Zeichenaufrufe je Fenster, „Weniger Bewegung“ hält alles an.
2. Gäste reden miteinander, prosten (Bewegungen `toast` und `sitToast` liegen bereit), streiten, gratulieren und kommentieren dein letztes Match. Ab und zu sitzt auch einer der Turniergäste da, den du schon kennst (`pubGuests`).
3. Ein Kneipenkater namens Bulli streift herum, schläft auf dem Tresen, lässt sich streicheln.
4. Besondere Abende: Stromausfall mit Kerzen, Geburtstag, Quizabend, Fernsehen beim Palastturnier.
5. Pokale, Fotos und Zeitungsausschnitte hängen sich nach deinen Erfolgen auf.

### ✅ W. Kneipenbote, Hausregeln, Automatenzeichen (meine Ideen)
1. **„Der Kneipenbote“:** kleine Zeitung nach Turnieren, mit Schlagzeile, Bild, Zahlen und Gerüchten. Als Bild speicherbar.
2. **Hausregeln:** freiwillige Erschwernis (schwache Hand, nur ungerade Zahlen, doppelter Druck) gegen mehr Münzen.
3. **Eigenes Blender-Zeichen je Automatenspiel** in der Auswahl.

---

## Block 7: Abschluss

### ✅ X. Balance und Leistung
1. Siegchancen mit `tools/balance` neu messen, mit und ohne Druck. Ziel: Für mittlere Spieler ändern sich die Werte aus `docs/messwerte.md` um höchstens fünf Punkte, starke Nerven zeigen einen klaren Vorteil.
2. Münzen: Der neue Laden soll über etwa 60 Partien etwas zu wünschen übrig lassen.
   - **Anmerkung von John (27.12.2026):** Man hat sehr schnell sehr viel Geld (bei ihm schon 3.000 Münzen) und kann sich alles kaufen. Man soll ein Gefühl haben, etwas zu erreichen.
   - Alle Quellen einzeln über 10, 30 und 60 Partien messen: Siege, Turniere, Liga, Aufträge, Tagesziel, Übungen, Bierdeckel, Automaten, Kronenpreisgeld. Danach die ergiebigsten kürzen und Wiederholungen weniger bringen lassen.
   - Preise staffeln: Kleines nach ein bis zwei Abenden, Gutes nach etwa zehn Partien, einzelne Traumstücke erst nach vielen Stunden oder nur gegen einen Titel.
   - Schon Verdientes und Gekauftes bleibt. Kein Spielstand verliert etwas.
3. Bildspeicher, Zeichenaufrufe, Dreiecke an jedem Ort. Die Seite wächst von rund 24 auf höchstens 38 MB. Neue Orte kommen erst bei Bedarf oder über „Alles für unterwegs laden“.

### ✅ Y. Feinschliff und Gesamtprüfung
1. Jede Seite und jeder Ort in vier Größen, Klicks mit echten Zeigern, Tastatur, Vorlesen, weniger Bewegung, Farbsicht.
2. Alter Spielstand, Update aus der vorigen Fassung, Offline, Fortsetzen mitten im Finale.
3. Hilfe, Einführung und Bildergalerie im Repo aktualisieren.

### Z. Ansager (ganz zuletzt)
**Johns Vorgabe vom 27.12.2026, sie geht den Punkten darunter vor:** Der Ansager darf ruhig übertreiben, so wie auf der großen WM-Bühne in London (lang gezogenes „One hundred and eeeeighty“, „Game shot, and the match“). Er spricht **nur Englisch** und ist **nur bei den großen Turnieren** zu hören (Stadtmeisterschaft und Kronenmeisterschaft), nie in der Kneipe, der Liga oder am Automaten. Deutsche Stimmen entfallen. Weiterhin eigene Typen, kein echter Ansager wird nachgeahmt.

**Erledigt am 28.12.2026:** John hat Donner, Arena und Schotte gewählt, mit der Bitte, dass nichts mechanisch klingt. Umsetzung und Gründe: [architektur.md](architektur.md), [entscheidungen.md](entscheidungen.md) 9X bis 10A. Eine Stimme ist 3,1 bis 4,0 MB groß statt 1 MB, weil jede Zahl ein eigener Satz ist.

1. Neue Stimmen mit dem vorhandenen Werkzeug in `C:\Meine Projekte\tools\ansager`: acht frische Typen, englisch und deutsch, ruhiger und natürlicher als bisher. Keine Nachahmung echter Ansager.
2. **Halt:** Du hörst die Proben und wählst. Ich kann nicht hören, nur messen.
3. Optionen: Ansager an/aus, Stimme wählen mit Hörprobe, Lautstärke, „nur große Momente“ oder „jede Aufnahme“. **Von Haus aus aus**, bis dir eine Stimme gefällt.
4. Etwa 1 MB je Stimme, geladen wird nur die gewählte. Einbau nach dem Muster von `prepareFeast` in `AudioBus.ts`, Hinweis „künstlich erzeugte Stimme“.

---

## Reihenfolge und Halt

A bis Y ohne Pause, nach jedem Buchstaben live. Zuerst Block 1 bis 3, denn das merkst du sofort beim Spielen. Druck geht mit vorsichtigen Startwerten live und wird in X nachgestellt. Einziger fester Halt ist Z2.

Zuerst kopiere ich diesen Plan nach `docs/plan-teil4.md` und hake dort ab. Sollte es zu viel werden, sind Q, W2 und Violettas Teil am leichtesten verzichtbar.

## Verifikation

- **Je Buchstabe:** Typprüfung, alle Tests (heute 1164), Build, Bilder in vier Größen, Fehlerkonsole leer, danach kurzer Blick auf die Live-Seite.
- **Neue Tests:** Druck (gleicher Zustand ergibt gleichen Puls, Grenzen, Dämpfung, faire Matches), 16er-Turnier samt altem Spielstand, jede Geschichte bis zu beiden Enden durchspielbar, jede Ware kaufbar und sichtbar, Grundriss jedes neuen Raums passend zum Blender-Modell, Dateigrößen.
- **Ganze Durchläufe:** Laden → bauen → Probewurf → Match. Palastfinale mit 180 des Gegners, Puls steigt, Durchatmen, beide Porträts reagieren. Geschichte Kapitel 1 bis 6 mit Testspieler.
- **Von dir:** Wie sich Druck und Zittern anfühlen und wie flüssig es auf deinem Android läuft, zeigt nur dein Handy.
- **Ergebnis:** https://c0dewiz4rd010.github.io/dart-game-cx/
