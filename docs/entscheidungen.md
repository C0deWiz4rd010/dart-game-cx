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
