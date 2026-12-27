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

### Bildspeicher

Gerechnet aus allen Bildern auf der Grafikkarte, Stufe „Mittel“, nach mehreren Runden Übung, Automat, Bar und Match. Die Grenze ist 96 MB.

| Ort | Vorher | Nachher | Stufe „Niedrig“ |
|---|---|---|---|
| Match in der Kneipe | 132 MB | 94 MB | 47 MB |
| Match am Automaten | 138 MB | 96 MB | 36 MB |
| Bar | 119 MB | 75 MB | 32 MB |

Texturen, Geometrien und Shader bleiben ab der zweiten Runde gleich.
