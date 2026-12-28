# Messwerte zum Polish-Plan

Vorher und nachher, damit jede Änderung an Leistung und Balance eine Zahl hat. Der Plan steht in [plan-polish.md](plan-polish.md).

## Werfen und Karriere

Gemessen mit `node tools/balance/ladder.mjs <hilfe>`: das echte Wurfmodell gegen die echte KI, je 300 Matches. Die drei Menschen sind Annahmen, bis ein Wurfprotokoll vom Handy vorliegt (`?messen=wurf`). Hinter dem Schrägstrich stehen die eigenen Aufnahmen je Match.

### Ausgangslage (Stand 8de476c)

```
locker                   schwach      mittel         gut
Schnitt ring                50.0        72.5       102.5
Schnitt early               51.2        72.2       103.3
heinz (28)               91 % /6    100 % /4    100 % /3
mia (32)                 88 % /6     99 % /4    100 % /3
kalle (36)               80 % /6     98 % /4    100 % /3
bruno (45)              65 % /15    97 % /11    100 % /7
selma (57)              33 % /13    84 % /11    100 % /7
cup1 joerg (47)         63 % /15    97 % /11    100 % /7
cup2 selma (61)         24 % /12    80 % /11    100 % /7
cup3 rex (75)            2 % /14    44 % /16    98 % /11
```

```
normal                   schwach      mittel         gut
Schnitt ring                39.9        54.6        82.8
Schnitt early               45.8        61.0        85.4
heinz (28)               77 % /7     98 % /6    100 % /4
mia (32)                 73 % /7     93 % /5    100 % /4
kalle (36)               60 % /7     88 % /5     99 % /4
bruno (45)              35 % /18    79 % /14     99 % /9
selma (57)               7 % /13    50 % /13     94 % /9
cup1 joerg (47)         33 % /17    78 % /14     98 % /9
cup2 selma (61)          4 % /12    41 % /12     93 % /9
cup3 rex (75)            0 % /13     7 % /15    75 % /15
```

```
profi                    schwach      mittel         gut
Schnitt ring                38.3        50.6        74.0
Schnitt early               43.3        56.6        78.0
heinz (28)               74 % /7     95 % /6     99 % /4
mia (32)                 69 % /7     90 % /6     99 % /4
kalle (36)               56 % /7     84 % /6     98 % /4
bruno (45)              27 % /18    69 % /15    97 % /10
selma (57)               4 % /12    41 % /13    89 % /10
cup1 joerg (47)         21 % /17    66 % /15    96 % /10
cup2 selma (61)          2 % /12    30 % /12    87 % /10
cup3 rex (75)            0 % /13     5 % /14    53 % /15
```

```
ruhig                    schwach      mittel         gut
Schnitt ring                51.5        74.8       103.8
Schnitt early               50.3        72.4       103.7
heinz (28)               93 % /6    100 % /4    100 % /3
mia (32)                 90 % /6     99 % /4    100 % /3
kalle (36)               83 % /6     98 % /4    100 % /3
bruno (45)              75 % /15    99 % /10    100 % /7
selma (57)              38 % /13    91 % /10    100 % /7
cup1 joerg (47)         70 % /15    99 % /10    100 % /7
cup2 selma (61)         33 % /13    87 % /10    100 % /7
cup3 rex (75)            3 % /14    57 % /15    99 % /11
```

### Zu früh loslassen

Schnitt bei 501 mit Doppel-Out. „early“ lässt immer zwischen 0,42 und 0,84 s los und zielt dafür tiefer.

| Hilfe | Ring | early vorher | early jetzt |
|---|---|---|---|
| locker | 49.7 / 72.5 / 102.5 | 51.2 / 72.2 / 103.3 | 35.2 / 37.0 / 38.0 |
| normal | 39.6 / 54.6 / 82.8 | 45.8 / 61.0 / 85.4 | 34.2 / 35.3 / 34.8 |
| profi | 37.5 / 50.5 / 74.0 | 43.3 / 56.6 / 78.0 | 33.9 / 35.1 / 35.0 |

Ohne Timing („Ruhig“) spielt der Augenblick absichtlich keine Rolle.

### Finale und Aufstieg

Siegchance schwach / mittel / gut in Prozent. Ziel war: 35 bis 50 % im ersten Finale für jemanden, der Dr. Frost jedes zweite Mal schlägt, also „mittel“ auf Normal.

| Match | Locker vorher | jetzt | Normal vorher | jetzt | Profi vorher | jetzt |
|---|---|---|---|---|---|---|
| Bruno (Verein) | 65 / 97 / 100 | 61 / 88 / 98 | 37 / 80 / 99 | 36 / 73 / 95 | 28 / 69 / 97 | 30 / 61 / 92 |
| Dr. Frost im Halbfinale | 24 / 80 / 100 | 32 / 84 / 100 | 4 / 41 / 93 | 9 / 51 / 94 | 3 / 29 / 87 | 6 / 40 / 89 |
| Erstes Finale | 2 / 44 / 98 | 20 / 87 / 100 | 0 / 7 / 75 | 2 / 35 / 97 | 0 / 5 / 53 | 1 / 24 / 91 |
| Drittes Finale | – | 5 / 60 / 99 | – | 0 / 13 / 84 | – | 0 / 7 / 67 |
| Fünftes Finale | – | 1 / 26 / 92 | – | 0 / 1 / 54 | – | 0 / 0 / 33 |

Bruno dauert jetzt 5 bis 7 statt 14 bis 18 eigene Aufnahmen.

### Anwurf in den Automatenspielen

`node tools/balance/firstSeat.mjs`, 1.000 Partien gleich starker Werfer mit Schnitt 50. Siege des ersten Platzes, Ziel zu zweit 45 bis 55 %.

| Spiel | zu zweit vorher | jetzt | zu dritt vorher | jetzt |
|---|---|---|---|---|
| Killer | 64 % | 54 % | 33 % | 31 % |
| Drei gewinnt | 61 % | 54 % | 45 % | 41 % |
| Leiter und Rutsche | 60 % | 47 % | 49 % | 31 % |
| Gebietskampf | 37 % | 51 % | 28 % | 35 % |

Cut Throat liegt bei 59 % und bleibt, wie es ist: Dort gelten die üblichen Cricket-Regeln.

### Arcade-Liga

Siegchance für Werfer mit Schnitt 40 / 50 / 60 / 75 (`node tools/balance/firstSeat.mjs liga 800`).

| Schritt | vorher | jetzt |
|---|---|---|
| Dr. Frost, Merk dir das | 19 / 40 / 61 / 82 | unverändert |
| Lotte, Gebietskampf | 7 / 18 / 42 / 72 | 20 / 40 / 61 / 85 |
| DART-O-MAT, Stufe 1 | 13 / 38 / 67 / 92 | unverändert |

### Wurfhilfe „Ruhig“

Schwanken 0,75 statt 0,6. „Ruhig“ ist jetzt so stark wie „Locker“, nicht mehr stärker (schwach / mittel / gut).

| | Ruhig vorher | Ruhig jetzt | Locker |
|---|---|---|---|
| Schnitt | 51,5 / 74,8 / 103,8 | 50,5 / 71,5 / 100,3 | 49,7 / 72,5 / 102,5 |
| Dr. Frost | 38 / 91 / 100 % | 37 / 84 / 99 % | 32 / 84 / 100 % |
| Drittes Finale | 7 / 67 / 99 % | 6 / 58 / 98 % | 5 / 60 / 99 % |

### Fortschritt

`node tools/balance/career.mjs 6 60`, eine Sitzung sind rund 20 Minuten. Längste Strecke hintereinander ohne etwas Neues, schwach / mittel / stark. Der simulierte Spieler holt sich jetzt auch die Revanchen aus dem Album und gibt Übriges in Lokalrunden aus, die Zahlen sind deshalb nur ungefähr vergleichbar.

| | vorher | jetzt | Ziel |
|---|---|---|---|
| erste 45 Sitzungen | nicht gemessen | 2 / 2 / 2 | 4 |
| alle 60 Sitzungen | 3 / 4 / 9 | 6 / 4 / 9 | 4 |
| Münzen übrig nach 60 Sitzungen | 3.188 / 7.185 / 15.288 | 77 / 99 / 79 | – |

Über 60 Sitzungen ist das Ziel nur für mittlere Spieler erreicht. Danach ist das meiste gefunden, mehr ginge nur mit neuem Inhalt.

### Tempo

| | vorher | jetzt |
|---|---|---|
| Anlegen für drei Darts, volle Fassung (gemütlich / normal / eilig) | 3,1 / 3,1 / 3,1 s | 3,6 / 3,1 / 2,5 s |
| Anlegen für drei Darts, kurze Fassung | 1,08 / 1,08 / 1,08 s | 1,24 / 1,08 / 0,96 s |
| Quer durch die Kneipe nach einem Tipp | 6,7 s | 5,1 s |
| Daumenknopf halb / ganz geschoben | 0,65 / 1,25 m/s | 0,65 / 2,19 m/s |

## Leistung

Gemessen am fertigen Stand in 390×844 ohne Grafikkarte. Der Rechner zeichnet dabei selbst, deshalb stecken in den Blockaden auch Wartezeiten, die ein Handy nicht hat. Verlässlich ist die Zahl der Shader, die in einem Abschnitt neu entstehen.

| Abschnitt | Shader vorher | nachher | Blockaden vorher | nachher |
|---|---|---|---|---|
| Match öffnen | 9 | 1 | 665 ms | 590 ms |
| Erster eigener Wurf | 3 | 0 | 242 ms | 181 ms |
| Zweiter Wurf | 0 | 0 | 889 ms | 0 ms |
| Kneipe, 1. Mal | 8 | 10 (nur Einrichtung) | 688 ms | 823 ms |
| Zurück zur Startseite | 3 | 0 | 331 ms | 246 ms |
| Kneipe, 2. Mal | 5 | 0 | 527 ms | 381 ms |
| Nächstes Match | 6 | 0 | 559 ms | 503 ms |

Im Profil steckt der Rest fast ganz im Zeichnen ohne Grafikkarte, die eigene Rechenarbeit liegt je Abschnitt unter 150 ms.

### Schlussmessung (27.12.2026)

Drei Läufe von `?messen` am fertigen Stand, gleicher Rechner ohne Grafikkarte. Die Blockaden schwanken so stark, dass sie weder Erfolg noch Rückschritt belegen. **Die Zeitziele aus dem Plan sind damit nicht nachgewiesen**, das kann nur die Messung auf einem echten Gerät.

| Wert | Ziel | Lauf 1 / 2 / 3 |
|---|---|---|
| Match öffnen, Summe der Blockaden | unter 400 ms | 603 / 810 / 1.871 ms |
| Kneipe, 1. Mal | unter 400 ms | 1.004 / 813 / 716 ms |
| Kneipe, 2. Mal | unter 200 ms | 768 / 2.694 / 416 ms |
| Neue Shader beim ersten Wurf, beim 2. Match und beim 2. Besuch der Kneipe | 0 | 0 |
| Bildspeicher, höchster Wert über vier Runden | 96 MB | 96 MB, ab Runde 2 unverändert |
| Zeichenaufrufe / Dreiecke | 90 / 120.000 | 16 / 79.000 |

### Bildspeicher

Gerechnet aus allen Bildern auf der Grafikkarte, Stufe „Mittel“, nach mehreren Runden Übung, Automat, Bar und Match. Die Grenze ist 96 MB.

| Ort | Vorher | Nachher | Stufe „Niedrig“ |
|---|---|---|---|
| Match in der Kneipe | 132 MB | 94 MB | 47 MB |
| Match am Automaten | 138 MB | 96 MB | 36 MB |
| Bar | 119 MB | 75 MB | 32 MB |

Texturen, Geometrien und Shader bleiben ab der zweiten Runde gleich.

## Teil 3: RPG, Statistik, Animation und Grafik

Der Plan steht in [plan-teil3.md](plan-teil3.md).

### Wie viel alle Boni zusammen bringen (Schritt A)

`node tools/balance/traits.mjs 2500`, Set „Stammgast“, 501 mit Doppel-Out. Bis Teil 2 zählten in der Messung nur die vier Werte. Jetzt sind Nerven, Ausdauer und Eigenart dabei. Grenze: 10 %.

| Hilfe | schwach | mittel | gut |
|---|---|---|---|
| Locker | +3,3 % | +4,7 % | +5,2 % |
| Normal | +7,5 % | +8,1 % | **+9,9 %** |
| Profi | +7,8 % | +8,8 % | **+10,0 %** |
| Ruhig | +2,9 % | +4,2 % | +5,7 % |

Jede Zeile nimmt den stärksten Schliff und die stärkste Eigenart, ist also der äußerste Fall. **Für gute Spieler ist auf „Normal“ und „Profi“ kein Platz mehr.** Neue Kniffe müssen dort etwas Altes ersetzen.

Einzeln auf „Normal“ (schwach / mittel / gut): Nerven 1,2 / 1,4 / 1,1 %, Magnetisch 1,0 / 1,7 / 1,6 %, Schlussakt 0,1 / 0,4 / 0,9 %, Frühstarter −0,1 / 0,5 / 0,5 %, Zweiter Atem 0,2 / 0,4 / 0,3 %, Doppelnase 0,0 / 0,1 / 0,3 %, Bullenauge 0 %. Dauerläufer zeigt hier nichts, weil die Musterspieler am Ring loslassen und nie müde werden.

### Scheibenmeister

Musterspieler auf „Normal“, `node tools/balance/mastery.mjs`. Zahlen je Stufe: Bronze/Silber/Gold von 21.

| Spieler | gezielt, bis alles golden ist | nur 501: 500 Darts | 2.000 Darts | 5.000 Darts |
|---|---|---|---|---|
| schwach | 1.701 Darts | 7/2/0 | 19/4/0 | 20/5/3 |
| mittel | 927 Darts | 7/3/0 | 15/6/2 | 20/9/5 |
| gut | 496 Darts | 4/3/0 | 14/7/5 | 19/11/7 |

### Eigenarten nach dem Umbau (Schritt M)

`node tools/balance/traits.mjs 1500`. Das beste Ende wird jetzt mit frischem Zufall nachgemessen (4.500 Legs), sonst gewinnt bei der Auswahl, wer nur Glück hatte. Die Werte sind deshalb etwas niedriger als in Schritt A, auch ohne Änderung am Spiel.

| Hilfe | schwach | mittel | gut |
|---|---|---|---|
| Locker | +3,3 % | +4,1 % | +5,6 % |
| Normal | +6,5 % | +8,3 % | +8,6 % |
| Profi | +6,7 % | +8,8 % | **+9,4 %** |
| Ruhig | +2,9 % | +4,2 % | +5,3 % |

Einzeln auf „Normal“ (schwach / mittel / gut), in Klammern ab Set-Stufe 9: Zweiter Atem 0,7 / 0,6 / 0,2 % (1,1 / 0,7 / 0,3), Magnetisch 0,8 / 1,2 / 1,0 % (0,7 / 1,5 / 1,3), Frühstarter 0,3 / 1,0 / 0,7 % (1,0 / 1,5 / 1,2), Doppelnase 0,8 / 1,0 / 0,6 % (1,0 / 1,1 / 1,0), Dauerläufer 0,9 / 0,6 / 0,2 % (0,9 / 1,1 / 0,4), Schlussakt −0,1 / 0,6 / 0,9 %. Bullenauge bleibt in 501 bei 0 %, weil dort kaum jemand aufs Bull zielt. In Bull-Spielen hilft es mehr. Unterschiede unter 0,3 % sind Messrauschen.

### Spielstile (Schritte N und O)

`node tools/balance/styles.mjs 3000`. Je Stil der Gewinn, wenn man den Kniff sofort zündet oder fürs Doppel spart, der bessere Weg zählt. In Klammern Kniffe je Leg 501 bei sofortigem Zünden.

| Normal | schwach | mittel | gut |
|---|---|---|---|
| Ruhepol | +0,2 % (2,0) | +0,9 % (1,4) | +1,1 % (1,0) |
| Showman | +0,2 % (2,2) | +0,7 % (1,8) | +0,9 % (1,7) |
| Kracher | +0,7 % (2,1) | +1,1 % (1,5) | +1,0 % (1,1) |
| Rechner | +0,2 % (2,2) | +0,8 % (1,8) | +0,8 % (1,2) |

Kein Stil liegt mehr als 0,6 Punkte vor einem anderen, auf „Profi“ höchstens 0,7. Der stärkste Aufbau mit allem (Schliff, Fertigkeiten, Eigenart, Stil) kommt auf „Normal“ auf +9,3 %, auf „Profi“ auf **+10,0 %**. Damit ist der Rahmen ausgeschöpft: Alles Weitere in Teil 3 darf keine Wurfwerte mehr heben.

## Talente als Paare (Schritt 5Q)

`node tools/balance/career.mjs`, der Spieler nimmt immer die Seite, die Münzen bringt.

| Spieler | Münzen nach 60 Sitzungen, vorher | nachher | Unterschied |
|---|---|---|---|
| schwach | 9.292 | 9.414 | +1 % |
| mittel | 13.476 | 15.581 | +16 % |
| stark | 21.498 | 23.187 | +8 % |

Gekaufte Stücke, Stufen und Orden bleiben gleich. Der Mehrverdienst landet in Lokalrunden.

### Publikum (Teil 3, Schritt V, 27.12.2026)

| Wert | Vorher | Nachher |
|---|---|---|
| Zeichenaufrufe fürs Publikum der Halle | 3 | 1 |
| Dreiecke Halle / begehbare Halle / Kneipe im Match | 43.942 / – / 20.786 | 46.922 / 46.453 / 28.429 (Grenze 48.000) |
| Bildpunkte je Meter auf großen Flächen der Halle | 27 bis 32 | 39 |
| Download der drei Räume, Modelle und Bilder | 2.335 KB | 2.758 KB |
| Neue Bilder auf der Grafikkarte | – | keine |
| Neue Shader beim ersten Match | – | 0 |

### Kneipenliga (Teil 3, Schritt X, 27.12.2026)

`node tools/balance/career.mjs 6 120`, je sechs Musterspieler über 120 Sitzungen. „Neu“ ist alles, was dazukommt: Kauf, Stufe, Orden, Bierdeckel, Karte, Pokal, Saison, Rang.

| Spieler | Sitzungen ohne Neues, vorher | nachher | Längste Durststrecke, vorher | nachher |
|---|---|---|---|---|
| schwach | 51 % | 36 % | 27 | 4 |
| mittel | 58 % | 43 % | 52 | 4 |
| stark | 62 % | 46 % | 38 | 4 |

Nach 120 Sitzungen: 24 bis 28 Saisons gespielt, Ruhmrang 9 (schwach), 12 (mittel) und 16 (stark). Alle starken und fast alle mittleren Spieler stehen dann in der Oberliga, die schwachen meist in der Bezirksliga.

### Erzrivale (Teil 3, Schritt Y, 27.12.2026)

`node tools/balance/practice.mjs 6000`: Siegquote jeder Figur gegen sich selbst ohne Übung, 301 Doppel-Out bis 2 Legs. 50 % hieße wirkungslos. „–“ übt diese Figur nie.

| Figur | Doppel | Punkte | Ruhe | Druck |
|---|---|---|---|---|
| Heinz | 55,1 % | 51,0 % | – | 55,4 % |
| Mia | 54,5 % | – | 56,6 % | 54,9 % |
| Kalle | 54,6 % | 52,8 % | – | 55,3 % |
| Bruno | 55,7 % | 51,6 % | – | 55,1 % |
| Dr. Frost | 53,4 % | 54,6 % | – | 54,1 % |
| Rex | 52,7 % | 55,5 % | – | 53,6 % |

`node tools/balance/career.mjs 6 120`, jede Herausforderung angenommen: Die längste Durststrecke bleibt bei 4 Sitzungen, Sitzungen ohne Neues sinken auf 31 % (schwach), 37 % (mittel) und 40 % (stark). Eine entschiedene Serie zählt dabei als Neues. In 120 Sitzungen kommen 12 bis 15 Serien zusammen, also etwa alle acht bis zehn Sitzungen eine.

## Teil 3, Abschluss (Schritt Z, 27.12.2026)

### Leistung

Stand vor Teil 3 (97197ab) und danach, je dreimal abwechselnd mit `?messen`, 390×844, Stufe „Mittel“, auf diesem Rechner mit Grafikkarte. Sie ist viel schneller als jedes Handy. Der Vergleich zeigt also nur, dass nichts langsamer wurde, **nicht**, dass es auf dem Handy flüssig läuft.

| Wert | Vorher | Nachher |
|---|---|---|
| Bildzeit, Mitte / p95, in jedem Abschnitt | 16,7 / höchstens 17,8 ms | 16,7 / höchstens 16,9 ms |
| Match öffnen, Summe der Blockaden | 112 bis 243 ms | 126 bis 139 ms |
| Kneipe öffnen, 1. und 2. Mal | 0 bis 59 ms | 0 bis 64 ms |
| Zeichenaufrufe Startseite / Match / Kneipe | 5 / 15 / 16 | 9 / 24 / 16 (Grenze 90) |
| Dreiecke Startseite / Match / Kneipe | 29.000 / 38.000 / 79.000 | 37.000 / 46.000 / 79.000 (Grenze 120.000) |
| Bildspeicher Startseite / Match / Kneipe | 49 / 89 / 85 MB | 46 / 86 / 82 MB |
| Bildspeicher, höchster Wert über vier Runden mit Automat | 96 MB | 93 MB (Grenze 96) |
| Neue Shader beim ersten Wurf, beim 2. Match und beim 2. Besuch der Kneipe | 0 | 0 |
| Größe der ganzen Seite | 23,2 MB | 23,9 MB |

Im gedrosselten Prüfmodus ohne Grafikkarte dauert ein Bild rund 50 ms. Dessen Zahlen sind nur unter sich vergleichbar.

### Balance

- Stärkster Aufbau mit allem: +10,0 % auf „Profi“, +9,3 % auf „Normal“ (Schritt O). Danach kam nichts mehr dazu, was Würfe verbessert.
- Schliff und Aufstieg allein (`growth.mjs`): +4,4 % (schwach) bis +6,9 % (gut).
- Längste Durststrecke in 120 Sitzungen: vorher 27 bis 52, jetzt 4 (Ziel 4).
- Spielstand nach 120 simulierten Sitzungen: 18 bis 20 KB, alles zusammen.

## Mit Druck (Teil 4, Phase I)

Gemessen mit `node tools/balance/ladder.mjs <hilfe> 800 druck`. Je Mensch: ohne Druck / mit Druck / mit Druck und starken Nerven, Siege in Prozent.

```
normal                           schwach              mittel                 gut   (ohne / mit Druck / mit starken Nerven)
heinz (28)                  80 / 78 / 78        97 / 97 / 98     100 / 100 / 100
mia (32)                    75 / 71 / 72        95 / 94 / 95     100 / 100 / 100
kalle (36)                  64 / 66 / 66        89 / 89 / 90     100 / 100 / 100
bruno (45)                  41 / 44 / 45        75 / 76 / 77        96 / 96 / 96
selma (57)                     8 / 9 / 9        50 / 49 / 50        95 / 96 / 95
cup1 joerg (47)             31 / 36 / 38        79 / 80 / 82        99 / 99 / 99
cup2 selma (57)                8 / 9 / 9        50 / 46 / 51        95 / 96 / 96
Finale 1 (59)                  2 / 4 / 4        37 / 40 / 44        97 / 96 / 97
Finale 2 (65)                  1 / 2 / 1        22 / 23 / 27        93 / 91 / 93
Finale 3 (71)                  0 / 1 / 1        13 / 14 / 17        83 / 81 / 84
Finale 5 (83)                  0 / 0 / 0           1 / 2 / 3        54 / 54 / 58

locker                           schwach              mittel                 gut   (ohne / mit Druck / mit starken Nerven)
heinz (28)                  92 / 92 / 92        99 / 99 / 99     100 / 100 / 100
mia (32)                    89 / 88 / 88        99 / 99 / 99     100 / 100 / 100
kalle (36)                  82 / 83 / 83        98 / 98 / 98     100 / 100 / 100
bruno (45)                  60 / 65 / 65        91 / 92 / 92        99 / 99 / 99
selma (57)                  30 / 30 / 30        85 / 85 / 85     100 / 100 / 100
cup1 joerg (47)             64 / 66 / 67        96 / 97 / 97     100 / 100 / 100
cup2 selma (57)             30 / 30 / 31        85 / 86 / 86     100 / 100 / 100
Finale 1 (59)               18 / 23 / 24        86 / 88 / 88     100 / 100 / 100
Finale 2 (65)                8 / 12 / 12        72 / 74 / 76     100 / 100 / 100
Finale 3 (71)                  4 / 5 / 5        56 / 57 / 59        99 / 98 / 99
Finale 5 (83)                  1 / 1 / 1        25 / 26 / 28        92 / 92 / 92

profi                            schwach              mittel                 gut   (ohne / mit Druck / mit starken Nerven)
heinz (28)                  74 / 74 / 74        95 / 94 / 95       99 / 99 / 100
mia (32)                    68 / 65 / 66        91 / 91 / 92        99 / 99 / 99
kalle (36)                  58 / 59 / 58        85 / 85 / 87        98 / 99 / 99
bruno (45)                  33 / 36 / 38        64 / 66 / 67        92 / 92 / 93
selma (57)                     6 / 6 / 6        36 / 35 / 37        88 / 87 / 88
cup1 joerg (47)             21 / 27 / 28        69 / 69 / 71        97 / 97 / 98
cup2 selma (57)                6 / 6 / 6        36 / 33 / 37        88 / 86 / 88
Finale 1 (59)                  1 / 2 / 1        22 / 24 / 29        90 / 89 / 91
Finale 2 (65)                  0 / 0 / 0        11 / 12 / 13        79 / 78 / 82
Finale 3 (71)                  0 / 0 / 0           6 / 6 / 7        66 / 63 / 68
Finale 5 (83)                  0 / 0 / 0           0 / 1 / 1        33 / 32 / 35
```

## Münzen, Druck und Leistung (Teil 4, Phase X, 28.12.2026)

### Münzen

`node tools/balance/career.mjs 4 60` schreibt jetzt mit, woher jede Münze kommt. Eine Sitzung sind vier Partien und zwei Übungen, der Spieler kauft immer das Billigste und nimmt jeden Lohn mit. Vorher kostete der ganze Laden 8.260 Münzen, jetzt 16.540.

| Verdient bis dahin, schwach / mittel / stark | vorher | jetzt |
|---|---|---|
| 3 Sitzungen, rund 12 Partien | 1.003 / 1.084 / 1.338 | 725 / 805 / 1.002 |
| 10 Sitzungen, rund 40 Partien | 2.708 / 3.420 / 4.539 | 2.067 / 2.655 / 3.418 |
| 60 Sitzungen, rund 240 Partien | 12.844 / 16.569 / 25.127 | 9.501 / 12.995 / 20.142 |
| gekaufte und verdiente Stücke nach 10 Sitzungen, von 65 | 37 / 42 / 50 | 29 / 34 / 38 |

Am ergiebigsten waren nicht die Siege, sondern alles nebenbei. Nach zehn Sitzungen brachten einem mittleren Spieler Aufträge 790, Tagesaufgabe, Zahlen und 180 zusammen 561, Tages- und Wochenziele 495 und Siege 701 Münzen. Jetzt sind es 481, 380 und 270, die Siege zahlen unverändert und liegen damit klar vorn.

- Gekürzt: Aufträge auf 60 Prozent (weiter halber Lohn ab der zweiten Runde), Tagesaufgabe 40 auf 25, Tagesziel 20 auf 10, Wochenziel 30 auf 20, 180 von 50 und hohes Finish von 40 auf 25, Silber und Gold auf der Scheibe 15 und 40 auf 10 und 25, Saisonpreise auf 60 Prozent, Automat der Woche 200 auf 130.
- Der erste Pokal zahlt voll (250 und 800), jeder weitere derselben Art 40 Prozent.
- Preise in Stufen: Flights, Teile und Teppich 60 bis 130, Gutes 250 bis 650, Traumstücke 750 bis 1.500 (Dampfhammer, Aquarium, Discokugel, Spielautomat). Nur gegen einen Titel gibt es weiterhin Nordlicht, Thronfolger, Laserlicht, Kronjuwel und Letzte Runde.
- Gespartes und Gekauftes bleibt, wie es war.

### Siegchancen

`node tools/balance/ladder.mjs <hilfe> 400 druck`. Mittlere Spieler weichen mit Druck auf „Normal“ um höchstens 4 Punkte vom Match ohne Druck ab, auf „Locker“ um höchstens 6 (zugunsten des Spielers im Palast-Halbfinale, weil auch der Gegner nervös wird), auf „Profi“ um höchstens 6. Starke Nerven bringen einem mittleren Spieler in den Finals der Stadt 1 bis 5 und im Palast 3 bis 10 Punkte.

Neu: `node tools/balance/ladder.mjs normal 400 orte` misst Seegang und Festzelt. Mittlere Spieler gewinnen höchstens 4 Punkte dazu, gute verlieren höchstens einen.

### Bildspeicher, Aufrufe und Dreiecke

Stufe „Mittel“, 390×844, Kneipe mit voller Einrichtung, je Ort nach dem Laden. In Klammern die höchste Spitze beim Wechsel.

| Ort | Bildspeicher vorher | jetzt | Aufrufe | Dreiecke |
|---|---|---|---|---|
| Startseite | 59 MB | 53 MB | 9 | 37.000 |
| Kneipe, begehbar | 101 MB (132) | 90 MB (92) | 22 bis 29 | 99.000 |
| Halle / Spielhalle / Hafen / Palast, begehbar | 83 / 93 / 74 / 87 MB (127) | 77 / 87 / 68 / 81 MB (87) | 13 / 30 / 22 / 17 | 36.000 / 102.000 / 86.000 / 50.000 |
| Match Kneipe / Halle / Palast / Hafen / Festzelt / Automat | nicht gemessen | 94 / 98 / 98 / 86 / 98 / 93 MB (132) | höchstens 28 | höchstens 91.000 |

Beim Gehen durch eine Tür liegt nur noch ein Raum auf der Grafikkarte. Beim Öffnen eines Matches bleibt der alte Raum sichtbar, bis der neue steht, dort bleibt die kurze Spitze. Im Match in Halle, Palast und Zelt sind es 98 statt der angepeilten 96 MB, das nehme ich für die neue Fankurve in Kauf.

### Größe der Seite

Auf der Platte sind es 45 MB. GitHub liefert die Modelle gepackt aus, übertragen werden für wirklich alles rund 37 MB (Grenze 38). Nötig ist davon wenig: Die Startseite lädt 0,9 MB Bilder und Modelle, die Kneipe 4,2 MB, jeder weitere Ort 1,4 bis 3,7 MB.
