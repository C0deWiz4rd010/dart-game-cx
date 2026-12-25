# Plan: begehbare Bar

Stand 25.12.2026. Noch nichts gebaut. Umgesetzt wird erst nach Freigabe.

## Ziel

Man geht mit der eigenen Figur durch die Kneipe „Zum Pfeil“, trifft die Gegner, fordert sie heraus und findet Karriere, Darts und Statistik als Dinge im Raum. Kein Online-Spiel mit anderen, keine offene Welt, ein Raum.

Die Startseite bleibt. Vom Start bis zum ersten Wurf reicht weiter ein Tipp (Leitlinie 1 im [Konzept](concept.md)). Dazu kommt ein Knopf „Reingehen“.

## Was schon da ist

Am 25.12.2026 mit einer Probekamera auf Augenhöhe und in den Dateien nachgemessen:

| Baustein | Stand |
|---|---|
| Kneipe | Vollständiger Raum in echten Maßen, 8,8 × 6,4 m. Von der Scheibe zur Theke sieht er auch aus der Nähe gut aus |
| Figuren | Sechs Gegner und die eigene Figur, mit Blick, Mimik, Sprechen und Stehen. Ein Gehzyklus ist vorhanden, wird aber noch nirgends benutzt |
| Menüs | Alle Ziele gibt es schon als Bildschirme. Die Bar braucht nur Wege dorthin |
| Klang | Musik und Stimmengewirr laufen, die Lautstärke lässt sich je Ort stellen |

![Probebild: eigene Figur von hinten, Kalle vor der Theke](reviews/bar-probe.png)

Probebild aus dem laufenden Spiel, mit den heutigen Modellen von Hand gestellt.

## Was fehlt

1. **Die Rückseiten.** Beim Bauen fällt weg, was die Spielkamera nie sieht. Hinter der Theke fehlen deshalb halbe Lampen, Hocker und Zapfhähne.
2. **Die Scheibenseite.** Sie ist fast schwarz und leer, und eine Eingangstür gibt es nicht.
3. **Bewegung.** Laufen, Drehen, Hindernisse und eine Kamera, die der Figur folgt.
4. **Licht für Figuren.** Alle Lampen zielen auf die Wurflinie. Von hinten ist die eigene Figur heute fast schwarz. Ein Licht, das der Kamera folgt, löst das, siehe Probebild.
5. **Haltungen für Gäste.** Sitzen, Anlehnen, Trinken, Zapfen.

## Grenzen auf dem Handy

| | Erlaubt | Erwartet in der Bar |
|---|---|---|
| Dreiecke | 120.000 | rund 90.000: Raum 21.000, neue Flächen 12.000, eigene Figur bis 11.500, fünf Gäste zu je 8.400 |
| Bildspeicher | 96 MB | rund 80 MB, aber nur mit kleineren Bildern für die Gäste |

**Der Bildspeicher ist der Engpass.** Ein Gegner belegt heute 11 MB, der Raum 28 MB, die neue Raumhälfte käme mit bis zu 22 MB dazu. Fünf Gäste in voller Auflösung sprengen die Grenze. Mit halber Kantenlänge braucht ein Gast nur 3 MB. Wer ein Match beginnt, bekommt seinen Gegner wieder in voller Auflösung.

## Vorgeschlagene Entscheidungen

| Frage | Vorschlag | Grund |
|---|---|---|
| Ansicht | Von hinten über die Schulter, die eigene Figur ist zu sehen | Der Avatar bekommt endlich einen Auftritt, und auf dem Handy wird einem weniger schnell schwindlig als in der Ich-Ansicht. B1 zeigt beide zum Vergleich |
| Steuerung | Auf eine Stelle, eine Person oder ein Ding tippen, die Figur geht hin. Ziehen dreht den Blick. Am Rechner auch WASD und Pfeiltasten | Ein Finger genügt, wie beim Werfen |
| Rolle | Zusätzlich zur Startseite | Wer nur werfen will, verliert keine Zeit |
| Gäste | Höchstens fünf zugleich, wechselnd nach Karrierestand | Speicher, und der Raum bleibt übersichtlich |
| Bewegungen | Selbst gebaut, wie die bisherigen | Kein Download nötig. Die CMU-Datenbank bleibt Reserve, nur nach Rückfrage |

## Wohin man gehen kann

| Ort | Führt zu |
|---|---|
| Scheibe | Match gegen den zuletzt gewählten Gegner, freies Training |
| Gast antippen | Kurzer Spruch, dann „Herausfordern“ |
| Kalle hinter der Theke | Tagesziel und Münzen |
| Pokalregal | Karriere. Gewonnene Turniere stehen dort als Pokale |
| Kreidetafel | Statistik und Bestwerte |
| Dartkoffer auf dem Stehtisch | Darts |
| Spiegel neben der Tür | Aussehen der eigenen Figur |
| Musikbox | Musik an und aus |
| Tür | Zurück zur Startseite |

Alle Orte stehen zusätzlich in einer Liste „Wohin?“. So geht alles auch mit Tastatur und Vorleseprogramm und ohne Laufen. Bei „Weniger Bewegung“ blendet das Bild über, statt zu fahren.

## Etappen

Jede Etappe kommt fertig geprüft auf `develop`. Bis B3 ist die Bar nur über `?bar` erreichbar, das normale Spiel bleibt unverändert.

**B1. Gehprobe.** Laufen in der heutigen Kneipe, ohne neue Modelle. Wege und Hindernisse als reine Rechenlogik mit Tests, Kamera mit Wandabstand, Tippen, Ziehen, Tasten, beide Ansichten zum Umschalten.
*Fertig, wenn* man nirgends durch Theke, Tisch oder Wand kommt, die Kamera nie in einer Wand steckt und die Füße beim Gehen nicht rutschen.
**Danach Halt:** Du probierst es am Handy und entscheidest über Ansicht und Steuerung. Fühlt sich das Gehen nicht gut an, ist hier Schluss, bevor der teure Teil beginnt.

**B2. Die ganze Kneipe.** Eingangstür, Scheibenseite mit Licht, Bildern und Sitzbank, Bereich hinter der Theke, Musikbox, Spiegel, Dartkoffer. Die neuen Flächen bekommen ein eigenes Bild, das nur in der Bar geladen wird. So bleibt das Match so scharf und so schnell wie jetzt.
*Fertig, wenn* von jedem begehbaren Punkt aus keine Lücke zu sehen ist und die Ansichten im Match gleich aussehen.

**B3. Gäste.** Kalle steht hinter der Theke, bis zu vier Gegner sitzen, lehnen oder trinken. Sie schauen einen an und grüßen. Neue Bewegungen: Drehen, Sitzen, Anlehnen, Trinken, Zapfen. Verkleinerte Bilder für alle sechs.
*Fertig, wenn* Dreiecke und Bildspeicher unter den Grenzen bleiben und nichts durch Hocker oder Theke ragt.

**B4. Orte und Herausfordern.** Die Tabelle oben, die Liste „Wohin?“, Schilder über den Zielen. Vom Match und aus jedem Menü kommt man an dieselbe Stelle in der Bar zurück. Ab hier steht „Reingehen“ auf der Startseite.
*Fertig, wenn* sich jeder Ort mit Finger, Maus, Tastatur und über die Liste erreichen lässt.

**B5. Leben.** Schritte auf Holz, Stimmen an der Theke lauter als an der Scheibe, Pokale nach Karrierestand, ein Gegner geht mit dir zur Scheibe, statt dass das Bild springt. Vorspulen bleibt möglich.

**Später, wenn die Bar Spaß macht:** die Halle begehen, Gegner spielen im Hintergrund gegeneinander, Einrichtung für Münzen kaufen.

## Umsetzung im Code

- `src/game/bar/` (neu): Grundriss, Wegsuche und Bewegung ohne DOM und Three.js, damit Tests sie prüfen können. Der Grundriss kommt aus denselben Zahlen wie das Blender-Modell, ein Test vergleicht beides.
- `src/game/three/BarStage.ts` (neu): Figuren und Folgekamera in der vorhandenen Szene, mit derselben Zeichenfläche.
- `tools/blender/room.py` und `raumkit.py`: zusätzliche Blickpunkte und ein drittes Bild `bar`.
- `src/ui/screens/bar.ts` (neu): Bildschirm mit Liste und Schildern, Kennung `bar` im Router.
- Der Spielstand braucht keine Änderung.

## Risiken

- **Gefühl beim Gehen.** Lässt sich nur am echten Handy beurteilen, deshalb der Halt nach B1.
- **Kamera im kleinen Raum.** Zwischen Theke und Scheibe sind es knapp fünf Meter. Hinter der Figur wird es an Wänden eng. Ausweg: Kamera höher setzen und die Figur kurz ausblenden.
- **Glanz im gebackenen Licht.** Er ist aus einem Blickwinkel berechnet und wandert beim Gehen nicht mit. Auf dem Boden fällt das auf. Für das Bar-Bild wird er schwächer gebacken.
- **Tempo auf schwachen Handys.** Sechs bewegte Figuren rechnen mehr als heute eine. Weit entfernte und verdeckte Gäste bewegen sich seltener, bei niedriger Grafikstufe sind es nur drei.
