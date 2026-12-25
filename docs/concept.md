# Konzept

## Worum es geht

Dart Strike soll sich anfühlen wie ein Abend in der Kneipe: Man kennt die Leute am Brett, jeder Wurf hat Gewicht, und besser wird man durch Übung. Es ist keine strenge Simulation. Der Flug, die Maße der Scheibe und die Regeln stimmen aber.

## Der Wurf

Zielen, halten, loslassen. Ein Finger genügt, auf Handy, Desktop und mit der Tastatur gleich.

- **Zielen** entscheidet, wohin der Dart soll.
- **Halten** bringt Schwanken ins Spiel. Bessere Darts und mehr Hilfe machen es ruhiger.
- **Loslassen** entscheidet über die Höhe. Der Ring zeigt den richtigen Moment.
- Dazu kommt eine kleine Streuung. Wer daneben wirft, erkennt am Treffer, woran es lag: hoch oder tief ist Timing, seitlich ist Zielen und Schwanken.

Verworfen wurde das Zurückziehen und Loslassen der ersten Fassung. Der Finger verdeckte die Scheibe, und Kraft, Richtung und Ruhe steckten in einer einzigen Geste, sodass niemand wusste, was er falsch gemacht hatte.

## Leitlinien

1. Vom Start bis zum ersten Wurf reicht ein Tipp.
2. Das Ziel ist nie verdeckt, weder vom Finger noch vom Arm noch von der Anzeige.
3. Was gezeichnet ist, zählt. Scheibe und Wertung kommen aus denselben Zahlen.
4. Eine Animation hält das Spiel nie auf. Jeder Zug des Gegners lässt sich vorspulen, das Ergebnis bleibt gleich.
5. Der Gegner schummelt nicht. Er wirft mit derselben Physik und plant wie ein echter Spieler.
6. Niederlagen kosten nichts. Fortschritt gibt es durchs Spielen, nicht durch Bezahlen.

## Barrierefreiheit

Vier Hilfestufen, Tippen statt Halten, Farben für Rot-Grün-Schwäche, weniger Bewegung, Links- und Rechtshänder, vollständig mit der Tastatur bedienbar. Wichtiges wird nie allein durch Farbe gezeigt.

## Aussehen

Warme Kneipe mit Holz, Messing und Neon, dagegen die kühle Halle der Stadtmeisterschaft. Figuren sind stilisiert mit klarer Silhouette. Alle Modelle entstehen per Skript in Blender. Feine Details und das Licht der Räume sind in Bilder gebacken, deshalb rechnet auch ein Handy nur wenig.

## Klang

Alles, was der Spieler auslöst, wird im Browser berechnet: Einschläge richten sich nach Tempo, Gewicht und Trefferort. Musik, Stimmengewirr, Jubel und Gläser sind freie Aufnahmen, zusammen 1,3 MB. In der Kneipe läuft ruhiger Jazz, in der Halle Rock. Solange geworfen wird, tritt die Musik zurück.

## Grenzen auf dem Handy

Höchstens 90 Zeichenaufrufe, 120.000 Dreiecke und 96 MB Bildspeicher. Bei „Automatisch“ misst das Spiel die Bildzeit und senkt zwischen zwei Zügen die Auflösung, falls das Gerät nicht mitkommt.
