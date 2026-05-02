# Dart Strike Concept

## Produktentscheidung

Wir bauen keine starre Simulation, sondern ein praezises Arcade-Dartspiel mit glaubwuerdigem Flugbild. Das verbessert Mobile-Spielbarkeit, weil sich jeder Wurf unmittelbar anfuehlt und Spieler die Ursache eines guten oder schlechten Treffers verstehen koennen.

## Warum Pull-and-release statt komplexem Aim-Stick

- Einhaendige Bedienung funktioniert natuerlich
- Die Geste vermittelt physische Spannung
- Kraft und Richtung lassen sich mit einer Interaktion koppeln
- Fehler sind erklaerbar, weil sie direkt aus der Eingabe entstehen

## UX-Prioritaeten

1. In unter 10 Sekunden spielbereit sein
2. Score immer sichtbar halten
3. Treffer emotional verstaerken, ohne den Spielfluss zu bremsen
4. Panels als Overlays statt Screen-Wechsel nutzen

## Visuelle Saeulen

- Hochwertige Materialien: Sisal-Board, Metall-Barrel, Carbon-/Neon-Flights
- Ruhige, tiefe Farbpalette mit akzentuierten Erfolgsmomenten
- Kurze, gezielte Motion: Board-Impact, Kamera-Nudge, Score-Pop

## Performance-Strategie

- Geringe Geometriekomplexitaet
- Wiederverwendung von Materialien
- Begrenztes Device Pixel Ratio
- Sprite-/CSS-basierte UI statt 3D-Text fuer HUD
- Effektbudget fuer schwache Geraete ueber Quality-Setting steuerbar

## Erweiterbarkeit

- Neue Modi nur ueber State + Regeln, nicht ueber neue Renderer
- Dart-Teile und Stats als Datenobjekte
- Score-Berechnung als entkoppeltes Modul
- Audio/Haptik separat aktivierbar
