# Plan: begehbare Bar

Stand 25.12.2026. **B1 bis B8 sind gebaut.** Hinein geht es über „Reingehen“ auf der Startseite. Steuerung und Tempo am Handy hat er noch nicht beurteilt.

## Ziel

Man geht mit der eigenen Figur durch die Kneipe „Zum Pfeil“, trifft die Gegner, fordert sie heraus und findet Karriere, Darts und Statistik als Dinge im Raum. Kein Online-Spiel mit anderen, keine offene Welt, ein Raum.

Die Startseite bleibt. Vom Start bis zum ersten Wurf reicht weiter ein Tipp (Leitlinie 1 im [Konzept](concept.md)). Dazu kommt ein Knopf „Reingehen“.

![Probebild: eigene Figur von hinten, Kalle vor der Theke](reviews/bar-probe.png)

Probebild aus dem laufenden Spiel mit den heutigen Modellen, von Hand gestellt und mit einem zusätzlichen Licht hinter der Kamera.

## Was schon da ist

| Baustein | Stand |
|---|---|
| Kneipe | Vollständiger Raum in echten Maßen, 8,8 × 6,4 m. Von der Scheibe zur Theke sieht er auch aus der Nähe gut aus |
| Figuren | Sechs Gegner und die eigene Figur, mit Blick, Mimik, Sprechen und Stehen |
| Menüs | Karriere, Darts, Aussehen, Statistik, Spielarten und Gegner gibt es als Bildschirme |
| Klang | Musik und Stimmengewirr laufen, die Lautstärke lässt sich je Ort stellen |

## Was fehlt

1. **Rückseiten.** Beim Bauen fällt weg, was die Spielkamera nie sieht. Von hinter der Theke aus fehlen halbe Lampen, Hocker und Zapfhähne.
2. **Scheibenseite.** Sie ist fast schwarz und leer. Eine Eingangstür gibt es nicht.
3. **Bewegung.** Laufen, Drehen, Hindernisse und eine Kamera, die der Figur folgt.
4. **Ein brauchbarer Gang.** Der vorhandene Gehzyklus macht sehr kleine Schritte, für die eigene Figur nur gut 0,5 m/s. Schneller abgespielt trippelt sie, und die Füße rutschen.
5. **Licht für Figuren.** Alle Lampen zielen auf Scheibe und Wurflinie. Woanders sind Figuren fast schwarz.
6. **Haltungen für Gäste.** Sitzen, Anlehnen, Trinken, Zapfen.

## Vorgeschlagene Entscheidungen

| Frage | Vorschlag | Grund |
|---|---|---|
| Ansicht | Von hinten, leicht seitlich über die Schulter | Der Avatar bekommt einen Auftritt, und die Bildmitte bleibt frei. In der Ich-Ansicht wird einem auf dem Handy leichter schwindlig. **Von John entschieden am 25.12.2026** |
| Steuerung | Auf eine Stelle, eine Person oder ein Ding tippen, die Figur geht hin. Ziehen dreht den Blick. Am Rechner auch WASD und Pfeiltasten | Ein Finger genügt, wie beim Werfen |
| Rolle | Zusätzlich zur Startseite | Wer nur werfen will, verliert keine Zeit |
| Gäste | Höchstens fünf zugleich, Kalle eingerechnet, wechselnd nach Karrierestand | Bildspeicher und Übersicht |
| Hinter der Theke | Für die eigene Figur gesperrt, mit einer Klappe an jedem Ende | Dort sind nur 70 cm Platz, zu eng für die Kamera |
| Bewegungen | Selbst gebaut, wie die bisherigen | Kein Download nötig. Die CMU-Datenbank bleibt Reserve, nur nach Rückfrage |

## Wohin man gehen kann

Jeder Ort hat einen festen Standpunkt mit Blickrichtung.

| Ort | Führt zu |
|---|---|
| Scheibe | Karte mit: Weiterspielen (wenn etwas offen ist), gegen den letzten Gegner, zu zweit, andere Spielarten und Training |
| Gast antippen | Kurzer Spruch, dann „Herausfordern“ |
| Kalle, vorn an der Theke | Tagesziel und Münzen. Wer die Einführung noch nicht kennt, wird begrüßt und bekommt sie zuerst angeboten |
| Pokalbord am Thekenende | Karriere. Gewonnene Turniere stehen dort als Pokale |
| Kreidetafel über dem Pokalbord | Statistik, darauf das eigene beste Leg |
| Dartkoffer auf dem Stehtisch | Darts |
| Spiegel neben der Tür | Aussehen der eigenen Figur |
| Musikbox | Musik an und aus |
| Tür | Zurück zur Startseite |

Einstellungen und Hilfe sind Knöpfe am oberen Rand. Alles zusammen steht zusätzlich in einer Liste „Wohin?“. So geht jedes Ziel auch mit Tastatur und Vorleseprogramm und ohne Laufen. Bei „Weniger Bewegung“ blendet das Bild über, statt zu fahren.

Ein offenes Spiel wird nie still überschrieben, auch nicht durch „Herausfordern“. Vorher kommt eine Rückfrage.

## Grenzen auf dem Handy

**Der Bildspeicher ist der Engpass.** Er ist im Match zu zweit schon mit bis zu 89 von 96 MB belegt. Fünf Gäste wie heute kosten allein 80 MB, denn jede Figur braucht 11 MB für Haut und Kleidung und noch einmal 5 MB für den Mund.

| Bildspeicher in der Bar | Heute je Stück | Geplant |
|---|---|---|
| Raum | 27 MB | 27 MB |
| Neue Flächen, eigenes Bild mit 1536 Punkten | – | 12 MB |
| Scheibe | 11 MB | 11 MB |
| Eigene Figur, Mund mit 512 statt 1024 Punkten | 14 MB | 10 MB |
| Fünf Gäste, Haut und Kleidung halb so breit, Mund mit 256 Punkten | 80 MB | 15 MB |
| Wurfarm und Darts, beim Betreten freigegeben | 15 MB | 0 MB |
| **Summe** | | **rund 75 MB** |

Dreiecke: rund 95.000 von 120.000, davon 42.000 für fünf Gäste. Vor jedem Match werden erst Gäste und Bar-Bild freigegeben, dann lädt der Gegner in voller Schärfe.

## Etappen

Jede Etappe kommt fertig geprüft auf `develop`. Bis einschließlich B3 war die Bar nur über `?bar` erreichbar, seit B4 steht „Reingehen“ auf der Startseite.

### B1. Gehprobe

- Laufen in der heutigen Kneipe, noch mit ihren Lücken.
- Neuer Gang mit längeren Schritten für etwa 1,2 m/s, dazu Losgehen, Anhalten und Drehen. Das Tempo der Schritte folgt der Beinlänge.
- Licht für Figuren im ganzen Raum. Es ist nur in der Bar an, damit Scheibe und Darts im Match gleich aussehen.
- Kamera mit Wandabstand. Die Ansicht durch die eigenen Augen war zum Vergleich dabei und ist wieder entfernt.
- Tippen und Ziehen klar getrennt: bis 8 Punkte Weg und 400 ms ist es ein Tipp, sonst dreht es den Blick. Ziele sind mindestens 44 Punkte groß und gehen vor dem Boden.
- Fünf einfache Gäste zum Messen. Die automatische Grafikstufe misst auch in der Bar, bisher tut sie das nur im Match.

*Fertig, wenn* man nirgends durch Theke, Tisch oder Wand kommt, die Kamera nie in einer Wand steckt und ein Test bestätigt, dass die Füße nicht rutschen.

Gemessen in B1 mit fünf Gästen: höchstens 18 Zeichenaufrufe und 65.000 Dreiecke, rund 62 MB Bilder in der Szene. Die Bildrate am Handy ist noch offen.

**Danach Halt.** Du probierst es am Handy und entscheidest über Steuerung und Tempo. Die Ansicht steht fest. Fühlt sich das Gehen nicht gut an, ist hier Schluss, bevor der große Teil beginnt.

### B2. Die ganze Kneipe

- Eingangstür, Scheibenseite mit Licht, Bildern und Sitzbank, Musikbox, Spiegel, Dartkoffer, Klappen an der Theke, fehlende Rückseiten.
- Gebaut wird in zwei Durchgängen. Der erste erzeugt den Raum fürs Match wie bisher. Der zweite schreibt den ganzen Raum noch einmal für die Bar, `kneipe-bar.glb` mit drei Bildern: neue Möbel, Rückseiten, hellere Scheibenseite. Anders als zuerst geplant liegt er nicht über dem Match-Raum, sondern ersetzt ihn, solange man in der Bar ist. So gibt es keine Nähte, das Licht passt überall zusammen, und es sind 39 statt 27 + 12 MB.
- Einzige Ausnahme am Match-Raum: Die fest eingebauten Pokale auf dem linken Bord und der Text „9 Darts“ verschwinden. Sonst zeigt die Bar Siege, die es nicht gab.

*Fertig, wenn* von keinem begehbaren Punkt aus eine Lücke zu sehen ist und die Match-Ansichten bis auf das Pokalbord gleich sind.

### B3. Gäste

- Kalle steht hinter der Theke, bis zu vier Gegner sitzen, lehnen oder trinken. Sie schauen einen an und grüßen.
- Sitzen und Anlehnen wird für jede Figur einzeln angepasst. Hocker sind für alle gleich hoch, die Beine aber sehr verschieden lang, sonst säße Selma gut 15 cm höher als Mia.
- Kleinere Bilder für Gäste, beim Laden verkleinert, also ohne zusätzliche Dateien.

Gebaut: Kalle poliert ein Glas, dazu zwei Gäste im Sitzen, einer mit Glas im Stehen, einer angelehnt. Nach jeder Partie wechselt einer, der nächste Gegner der Karriere ist immer da. Wie hoch jemand sitzt, misst das Spiel an der fertigen Haltung. Die Hocker sind in der Bar 20 cm niedriger als im Match-Raum, sonst wären die Gäste im Sitzen größer als im Stehen. Gemessen: 74 MB Bilder, 16 Zeichenaufrufe, 79.000 Dreiecke.

*Fertig, wenn* der Bildspeicher unter 96 MB bleibt, auch direkt nach einem Match, und nichts durch Hocker oder Theke ragt.

### B4. Orte und Herausfordern

- Alle Orte der Tabelle, die Liste „Wohin?“, Schilder über den Zielen.
- Vorschlag nach Johns Frage, ob man beim Herumgehen auch werfen kann: an der Scheibe zusätzlich „Einwerfen“, freies Werfen direkt aus dem Rundgang ohne Menü dazwischen.
- Pokale nach gewonnenen Turnieren. Ohne Sieg ist das Bord leer und nennt den Weg dorthin.
- Aus Match und Menüs kommt man an dieselbe Stelle in der Bar zurück. Der Weg zurück führt heute immer zur Startseite und wird dafür umgebaut.
- Ab hier steht „Reingehen“ auf der Startseite.

Gebaut: Karten öffnen sich über dem Raum und schließen mit der Zurück-Taste. Läuft noch ein freies Spiel, fragt die Bar, bevor ein neues es ersetzt. Auf der Tafel über dem Pokalbord steht das beste Leg.

*Fertig, wenn* sich jeder Ort mit Finger, Maus, Tastatur und über die Liste erreichen lässt und die Zurück-Taste überall einen Schritt zurückgeht.

### B5. Leben

Schritte auf Holz, Stimmen an der Theke lauter als an der Scheibe, kleine Szenen unter den Gästen. Ein stehender Gegner geht nach dem Herausfordern mit zur Scheibe, das lässt sich überspringen.

Gebaut: Alle 9 bis 18 Sekunden reden zwei Gäste miteinander, was sie sagen, steht als Sprechblase über ihnen. Es gibt 18 kurze Gespräche, bei manchen stoßen sie an. Wer sitzt, geht nicht mit zur Scheibe, dann beginnt das Spiel sofort, ebenso bei „Weniger Bewegung“. Gemessen: höchstens 78 MB Bilder, 15 Zeichenaufrufe, 79.000 Dreiecke, nach drei Partien unverändert.

### B6. Einrichtung

Bei Kalle gibt es für Münzen Dinge für die Kneipe: Dartteppich, Lichterkette, Hirschkopf, Hund Bulli, Spielautomat und Aquarium. Gekauftes steht sofort da, man wird davor gestellt und kann es sich ansehen.

Gebaut: Die Stücke stehen im Licht der Kneipe, jedes an einem festen Platz. Um Automat, Aquarium und Hundekorb geht man herum. Der Hund atmet. Teurere Stücke verlangen eine Stufe der Karriere oder einen Sieg gegen Kalle. Alles zusammen kostet 15.000 Dreiecke, ein Bild mit 5 MB und bis zu elf Zeichenaufrufe.

*Fertig, wenn* mit allen Stücken jeder Ort und jeder Gast erreichbar bleibt.

### B7. Partie der Gäste

Die beiden stehenden Gäste spielen ab und zu gegeneinander an der Scheibe. Will man selbst werfen, machen sie Platz.

Gebaut: Sie werfen 170 mit derselben Stärke wie gegen den Spieler, holen ihre Darts, wechseln sich ab und schreiben den Stand an die rechte Tafel. Wer in der Bahn steht, wird gewarnt, nach sieben Sekunden bekommt er die Scheibe. Man kann einen der beiden mitten in der Partie ansprechen und herausfordern. Auf schwachen Geräten steht nur ein Gast, dort und bei „Weniger Bewegung“ gibt es keine Partie.

*Fertig, wenn* niemand durch den Spieler wirft oder geht und die Scheibe jederzeit für ihn frei wird.

### B8. Die Halle

Ab der Stadtmeisterschaft führt die Tür auch in die begehbare Halle.

Gebaut: Man steht auf der Bühne vor vollen Rängen. An der Wand hängt der Turnierplan mit den echten Paarungen, daneben stehen die Teilnehmer, die noch im Turnier sind. Das Turnier beginnt an der Scheibe oder am Plan, der nächste Gegner geht mit zur Linie. Dazu gibt es Einwerfen vor Publikum, den Pokal und ein Winken, auf das die Ränge jubeln. Nach einem Turniermatch steht man wieder in der Halle, von der Startseite aus beginnt es immer in der Kneipe.

*Fertig, wenn* man das ganze Turnier spielen kann, ohne die Halle über ein Menü zu verlassen.

## Umsetzung im Code

- `src/game/bar/` (neu): Grundriss, Wegsuche, Bewegung und Tippregel ohne DOM und Three.js, damit Tests sie prüfen. Ein Test vergleicht den Grundriss mit dem Blender-Modell.
- `src/game/three/BarStage.ts` (neu): eigene Figuren mit freier Position und die Folgekamera. `Rival` taugt dafür nicht, es steht fest an der Wurflinie.
- `BoardScene`: Betriebsart „Bar“, die Einstellungen, Porträt und Wurfarm überspringt. Die Lampen der Bar sind nur dort sichtbar. Im Match kosten sie so nichts und ändern kein Material.
- `CharacterLibrary`: Die Bildgröße gehört zum Schlüssel. Sonst bekäme das Match die kleinen Bilder eines Gasts. Reihenfolge beim Matchstart: Gäste entfernen, freigeben, Gegner laden.
- `raumkit.py` und `room.py`: zweiter Durchgang mit eigener Datei `kneipe-bar.glb`.
- `clips.py`: neuer Gang, Schrittlänge in `clips.json`. Sitzhaltungen ohne die Umrechnung auf die Beinlänge (`scaleHips`).
- `router.ts`: Kennung `bar`, `backTo` sucht den ganzen Weg ab. Ergebniskarte, Menüknopf und Einführung kennen ihren Ausgangsort.
- Der Spielstand braucht keine Änderung.

## Risiken

- **Gefühl beim Gehen.** Lässt sich nur am echten Handy beurteilen, deshalb der Halt nach B1.
- **Kamera im kleinen Raum.** Zwischen Theke und Scheibe sind es knapp fünf Meter, an Wänden wird es hinter der Figur eng. Ausweg: Kamera höher setzen und die Figur kurz ausblenden.
- **Glanz im gebackenen Licht.** Er ist aus einem Blickwinkel berechnet und wandert beim Gehen nicht mit. Die Bar-Fassung des Bodens bekommt deshalb weniger davon.
- **Tempo auf schwachen Handys.** Sechs bewegte Figuren statt einer oder zwei. Entfernte Gäste bewegen sich seltener, bei niedriger Grafikstufe sind es nur drei.
