# Handoff: Dart Strike ausbauen

Der Plan steht in [plan.md](plan.md). Diese Datei enthält den Startprompt für eine neue Session und die technischen Details, die im Plan nur zusammengefasst sind.

**Stand 27.12.2026:** Alle fünf Pläne sind umgesetzt und online: [Spiel](plan.md), [begehbare Bar](plan-bar.md), [E-Dart, Spielhalle, RPG und Sammeln](plan-edart-rpg.md), [Leistung, Fehler und Gameplay](plan-polish.md) sowie [Teil 3: RPG, Statistik, Animation und Grafik](plan-teil3.md). Zahlen vorher und nachher stehen in [messwerte.md](messwerte.md). Offen sind der Test am echten Handy, die Balance mit echten Spielern, Schrift, Lizenz und die Veröffentlichung auf `main` ([release.md](release.md)).

**Stand 28.12.2026:** [Teil 4](plan-teil4.md) ist von A bis Z umgesetzt und online. Als Ansager hat John Donner, Arena und Schotte gewählt, siehe Abschnitt „Ansager“ in [architektur.md](architektur.md).

**Stand 30.12.2026:** [Teil 5](plan-teil5.md): Feinschliff, Englisch, Android-App ([android.md](android.md)) und die Unterlagen für den Play Store ([anleitung.pdf](playstore/anleitung.pdf)). Neue Texte immer in beiden Sprachen schreiben, `tests/english.test.ts` prüft sie.

**Stand 02.01.2027:** [Teil 6](plan-teil6.md), die Geschichte. A, B und C sind auf `develop`. D, E und F liegen angefangen auf dem Zweig `feature/nacht-von-1994` (lokal): Kapitel 7 bis 10 und die Rückblende sind in beiden Sprachen geschrieben und gegengelesen. Dort geht es weiter, in dieser Reihenfolge:
1. Nacheinander bauen und ansehen: `npm run characters -- viktor`, `node tools/blender/build.mjs orden`, `node tools/blender/build.mjs dart --sets=kerzenlicht`, `node tools/blender/build.mjs einrichtung --en` (bis dahin fehlen Gurkenglas, Brief, Tassen und Scheck in der englischen Fassung).
2. Alle Tests, danach jede neue Szene, beide Spuren, die Rückblende mit Fehlwürfen und Kapitel 10 gewonnen und verloren im Browser. Zu prüfen: In der Rückblende dürfen Bild und Hand nicht die des Spielers sein, am Ende darf keine Siegesfeier kommen, und das Plakat von 1994 gehört nur in den Pfeil.
3. Danach G und H aus dem Plan.

Nach Teil 3 dazu: Zeichen an den Schildern, Startknopf zum nächsten Karrieregegner, Ergebnis als Kneipenzettel, Gäste mit Gedächtnis und der Umzug des Spielstands. Gründe und offene Prüfungen stehen am Ende von [entscheidungen.md](entscheidungen.md).

**Worauf eine neue Session achten sollte**
- Klicks im Raum immer mit echten Zeigern prüfen, siehe Abschnitt „Bar“ in [architektur.md](architektur.md).
- Der Spielstand bleibt bei Version 2, neue Felder sind optional und werden in `save/schema.ts` einzeln geprüft.
- Niemand wirft durch das RPG schlechter als ohne, am Ende höchstens 10 % besser. Dieser Rahmen ist ausgeschöpft: Neues darf keine Wurfwerte mehr heben, es sei denn, es ersetzt etwas. `tools/balance/growth.mjs` misst das.
- Änderungen an Wurf, Gegnern oder Lohn vorher und nachher messen: `ladder.mjs`, `firstSeat.mjs` und `career.mjs` in `tools/balance/`. Die Musterspieler darin sind Annahmen, bis ein Wurfprotokoll vom echten Gerät (`?messen=wurf`) vorliegt.
- `RUNDEN=1000 npx vitest run tests/randomPlayer.test.ts` spielt jeden Modus tausendmal mit Abbrechen und Fortsetzen durch.
- Neue Modelle baut `tools/blender/build.mjs` und packt sie gleich.

---

**Teil 1:** A bis Z ist seit dem 25.12.2026 umgesetzt. Der folgende Startprompt ist damit erledigt und bleibt nur als Nachweis stehen. Aktuell gelten [entscheidungen.md](entscheidungen.md) und [architektur.md](architektur.md).

---

## Prompt für die neue Session

```text
Du arbeitest am Browser-Dartspiel "Dart Strike" (Three.js, TypeScript, Vite), Branch develop.

Lies zuerst vollständig: docs/plan.md, docs/handoff.md, danach alles in src/.
README.md und docs/concept.md beschreiben noch die alte Steuerung (Zurückziehen);
bei Widerspruch gilt docs/plan.md.

Auftrag: Setze Meilenstein 1 um, Schritte A, B, C, D in dieser Reihenfolge.
Halte nach D an und lass mich am Handy testen. Beginne Meilenstein 2 erst nach
meiner Freigabe.

Feste Entscheidungen, nicht neu diskutieren:
- Schwerpunkt Gameplay und Charaktermodelle (Avatar und KI-Gegner als 3D-Figuren).
- Stilisierter Look, Modelle mit Blender 5.2 und Aseprite 1.3, möglichst per Skript.
- Solo gegen KI mit Karriere, dazu zu zweit an einem Gerät. Kein Server.
- Steuerung: Zielen, Halten, Loslassen.
- Zielgerät: Mittelklasse-Handy mit 60 Bildern pro Sekunde.
- Oberfläche auf Deutsch mit echten Umlauten, reines TypeScript und DOM.

Arbeitsweise:
- Frag vor jedem Download (Pakete, Schriften, Klänge) mit Quelle und Größe.
- Bestätige zu Beginn von A im Browser die beiden nur aus dem Code berechneten
  Befunde: Dart fliegt mit dem Heck voran, Drähte liegen falsch.
- Jeder Schritt endet mit fehlerfreiem Build, grünen Tests und dem Test aus dem Plan.
- Mit [DU] markierte Schritte brauchen meine Freigabe.
- Committe und pushe nur, wenn ich es sage.
```

Für spätere Meilensteine nur den Absatz „Auftrag" austauschen.

---

## Umgebung

- Windows 11, Node 26 (CI: Node 24). Zuerst `npm ci`.
- Blender 5.2: `C:\Program Files\Blender Foundation\Blender 5.2\blender.exe`. Anderer Ort über die Umgebungsvariable `BLENDER_PATH`.
- Aseprite ist nicht installiert, `@gltf-transform/cli` ist nicht freigegeben. Beides ersetzen eigene Node-Skripte unter `tools/`.
- `npm run dev` läuft auf Port 4173 und ist im WLAN erreichbar.
- Browserprüfung: `tools/browser.mjs` steuert das installierte Chrome ohne Zusatzpakete.

## Technische Referenz

Zahlen mit (A) beruhen auf Annahmen und werden im Spieltest nachjustiert.

### Koordinaten
- Regeln: mm, Ursprung im Bull, x rechts, y oben. Darstellung: Meter, Y oben.
- Segment i der Reihenfolge `20, 1, 18, …` liegt mittig bei 90° − 18°·i, Drähte bei ±9°. Drahtdrehung `angle − PI/2`.
- Dart: Spitze im Ursprung, vorne +Z, Körper entlang −Z. `Object3D.lookAt` richtet +Z auf das Ziel. Barrel 9,1 mm dick, Spitze steckt 10 mm tief.
- Außerhalb von 170 mm gibt es 0 Punkte. Scheibenrand 225,5 mm, Zahlen bei ca. 198 mm.

### Wurf (Schritt D)
- **Schwanken:** `x = A·E(t)·[0.7·sin(2π·0.43t) + 0.3·sin(2π·1.07t + 1.3)]`, `y = A·E(t)·[0.7·sin(2π·0.31t + 2.1) + 0.3·sin(2π·0.89t + 0.4)]`. `E(t) = 1 + 1.2·e^(−t/0.35)`, nach 4 s plus 0,25 pro Sekunde, höchstens 2,2. Phasen je Wurf aus dem Seed. (A)
- **Timing:** `e` = Loslassen minus nächster Ringschluss minus Kalibrierung. Wirksam ist `sign(e)·min(max(|e| − Fenster, 0), 120 ms)`, was darüber liegt, erhöht die Streuung. Kalibrierung: Median der letzten 9 Fehler unter 150 ms, höchstens ±40 ms, und nie zum Nachteil.
- **Flug:** Abstand 2,0 m, Winkel für das Ziel lösen, dann `Δθ = −8e-5 rad/ms·e` und `Δv/v = −3e-4 /ms·e`. Landung `y = d·tanθ − g·d²/(2v²cos²θ)`. Flugzeit ca. 270 bis 390 ms.
- **Darstellung:** `P(t) = lerp(Hand, Landung, t/T) + oben·0.6·½g·t·(T−t)`, ohne Abbremsen am Ende.
- **Draht:** innerhalb 0,8 mm 20 % Abpraller (0 Punkte), sonst 1 mm wegschieben. Darts halten 5 mm Abstand.

| Dartwert | Wirkung (A) |
|---|---|
| Präzision p | Reststreuung `6.5 − 0.09·(p − 40)` mm |
| Stabilität s | `A = [26 − 0.28·(s − 40)]·√(23/Gewicht)` mm |
| Tempo sp | `v = [5.6 + 0.04·(sp − 40)]·√(23/Gewicht)` m/s |
| Verzeihen f | Fenster `8 + 0.28·(f − 40)` ms |

| Hilfe | Fenster | Timing | Schwanken | Abpraller | Münzen |
|---|---|---|---|---|---|
| Locker | ×2 | ×0,5 | ×0,6 | aus | ×1 |
| Normal | ×1 | ×1 | ×1 | an | ×1,15 |
| Profi | ×0,7 | ×1,15 | ×1,2 | an | ×1,3 |
| Ruhig | – | ×0 | ×0,75 | aus | ×1 |

**Fallstricke**
- Fingerposition von 30 ms vor dem Abheben nehmen, Schwanken vom zuletzt gezeigten Bild, Zeitfehler aus `event.timeStamp`.
- Bei Maussteuerung darf der Zoom beim Halten das Ziel nicht unter dem Zeiger verschieben.
- `AudioContext.resume()` bei `pointerdown` **und** `pointerup`, da Touch erst beim Abheben freischaltet.
- iOS Safari kann nicht vibrieren, Vibration also nie als einziges Signal.

### Kamera
- Bildwinkel aus dem freien Bereich berechnen: `2·atan(max(halbeH·H/h, halbeB·H/b)/Abstand)`, dann `setViewOffset`.
- Startwert Zielen: Position (0, 1.70, 1.75), Blick aufs Bull, 36° hochkant und 22° quer, Zoom beim Halten 1,2×.
- Gegnerkamera auf die −x-Seite stellen, sonst verdeckt der Wurfarm das Gesicht.

### KI (Schritt H)
Simuliert mit 501, Doppel-Out und den Ringmaßen aus dem Plan, ohne Stimmung, Druck und Abpraller. Neu berechnen, sobald `settleLanding()` steht.

| Streuung mm | 10 | 12 | 15 | 18 | 22 | 27 | 33 | 40 | 50 |
|---|---|---|---|---|---|---|---|---|---|
| 3-Dart-Schnitt | 91,4 | 78,4 | 63,8 | 53,6 | 44,6 | 37,7 | 32,1 | 26,4 | 21,1 |

- Landung = Ziel + Neigung + Normalverteilung. Spieler und KI laufen danach durch dieselbe Funktion `settleLanding()`.
- Finish-Wege per Suche erzeugen. Kein Weg mit drei Darts: 159, 162, 163, 165, 166, 168, 169.
- Frühe Karriere mit 170 oder 301, weil 501 bei niedrigem Schnitt zu lange dauert.

### Figuren (Schritte E, F, I, M, N, U)
- **Knochen:** `root, hips, spine, chest, neck, head`; je Arm `clavicle, upperArm, foreArm, foreArmTwist, hand`; je Hand `thumb_1-3, index_1-3, middle_1-3, ringPinky_1-2`; je Bein `thigh, shin, foot, toe`. Halter `socket_dart_R`, `socket_dart_L`, `socket_head`.
- Endung `_L/_R`, nie `.L`, weil Three.js Punkte aus Namen entfernt. Höchstens 4 Gewichte je Punkt.
- Gliedmaßen je Figur nur ±10 % verändern, Hüfthöhe skalieren, Kontaktposen je Figur neu backen.
- **Blender-Aufruf:** `blender.exe --background --factory-startup --python-exit-code 1 --python tools/characters/build.py -- --id kalle`
- **glTF-Export:** `export_apply=True`, `export_influence_nb=4`, `export_def_bones=False` (behält Halter), `export_animation_mode='ACTIONS'`, `export_force_sampling=True`, `export_vertex_color='NAME'`, Draco aus.
- Der Export ignoriert Pose-Marker: Ereignisse wie `release` in `clips.json` schreiben. Aktionen brauchen einen Slot, sonst fehlen sie.
- **Komprimieren:** `prune --keep-leaves true`, dann `meshopt --quantization-volume scene`, sonst passt das gemeinsame Skelett nicht mehr.
- **Loslassen im Clip:** ruhig Bild 14 von 36, hart 9 von 26, hoher Bogen 18 von 44, eigener Arm Bild 2 von 20 (30 Bilder/s). Fehlt das Ereignis, am Clipende erzwingen.
- Kopfdrehung nach `mixer.update` addieren und vor dem nächsten Update zurücksetzen, sonst summiert sie sich.
- `SkeletonUtils.clone` erzeugt ein Skelett je Mesh, danach wieder auf eines zusammenführen.
- `frustumCulled = false` bei Figuren.

### Budgets auf dem Zielgerät
Höchstens 90 Zeichenaufrufe, 120.000 Dreiecke und 96 MB Texturspeicher. Gegner 6.000 bis 8.000 Dreiecke und 500 KB, eigener Arm 3.000 Dreiecke, gemeinsame Clips 350 KB.

### Speicherformat
Neuer Schlüssel `dart-strike-save` mit `version: 2`. Aus `dart-strike-state-v1` Einstellungen, Tutorialstatus, Dartname und Farben übernehmen, `bestScores` verwerfen, alten Schlüssel als Sicherung behalten.
