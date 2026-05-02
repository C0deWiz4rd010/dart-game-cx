# Dart Strike

Ein hochwertiger Mobile-First-Prototyp fuer ein browserbasiertes Dartspiel mit Three.js, TypeScript und lokaler Progress-Speicherung.

## Produktvision

`Dart Strike` soll sich wie ein schneller, eleganter Skill-Arcade-Titel anfuehlen: sofort verstaendlich, befriedigend beim ersten Treffer und trotzdem praezise genug, damit gute Wuerfe klar erlernbar sind. Die Steuerung ist fuer Touch optimiert, funktioniert aber auch sauber mit Maus auf Desktop.

## Kurzes Game Design Document

### Core Loop

1. Spieler waehlt Modus.
2. Spieler zielt per Pull-and-release-Geste.
3. Wurfstaerke und Richtung werden aus Distanz und Winkel der Geste berechnet.
4. Ein Fokus-Ring und ein leichter Timing-/Stabilitaetsfaktor erzeugen nachvollziehbare Praezision.
5. Treffer gibt Score, Feedback, Combo-Qualitaet und Modus-Fortschritt.
6. Naechster Wurf startet ohne Wartezeit.

### Zielgruppe und Session-Laenge

- Casual- bis Midcore-Mobile-Spieler
- 30 Sekunden bis 3 Minuten pro Session
- Training fuer Sandbox-Flow, Score-Modi fuer Ziele, Challenge fuer Retention

### Spielmodi

- `Freies Training`: unendlich Wuerfe, Trefferhistorie, Fokus auf Flow
- `301`: drei Wuerfe pro Aufnahme, optional Bust, schnelles Score-Chasing
- `501`: laengere Session fuer Desktop oder engagierte Mobile-User
- `Challenge`: zufaellige Zielsegmente mit Zeit- oder Wurflimit

### Game Feel Entscheidungen

- Kurzer Pull statt langer UI-Einrichtung: schneller Einstieg
- Treffer-Feedback ueber Partikel, Kameraimpuls, HUD-Callout, Sound und Vibration
- Sehr gute Treffer loesen kurze Zeitdehnung und staerkeren Impact aus
- Misses bleiben fair, weil Streuung sichtbar aus Timing, Pull-Stabilitaet und Dart-Stats kommt

## UI/UX-Konzept

### Mobile-First Layout

- Oben: kompakte Statusleiste mit Score, Modus, verbleibenden Darts
- Mitte: grosse 3D-Spielbuehne
- Unten: Daumenbereich fuer Quick Actions, Wurfhinweise und Menue
- Drawer-/Sheet-Muster fuer Settings und Customizer statt ueberladener Screens

### Bedienprinzip

- Eine Geste fuer den Kern-Loop: ziehen, loslassen, werfen
- Touch-Flächen mindestens 44px
- Linkshaender-Modus spiegelt Action-Zonen und Hilfetexte
- Onboarding als kurze Karten mit Live-Hinweisen, jederzeit ueberspringbar

### Visual Direction

- Sportlich-edles Interface mit warmem Anthrazit, tiefem Gruen, Messing-/Neon-Akzenten
- Weiche Glas-Panels statt flacher Default-Cards
- Deutliche Typo-Hierarchie fuer Score und Treffer-Callouts

## Gameplay-Mechanik-Konzept

### Input

- `Pull-and-release`: Finger/Maus zieht von Ruhepunkt nach hinten
- Laengere Pull-Distanz = mehr Kraft
- Winkel der Pull-Richtung = seitliche/vertikale Zielabweichung
- Stabilitaet des Swipes beeinflusst Streuung leicht

### Praezisionsmodell

- Basisziel ist der Mittelpunkt des Boards
- Gesture-Vektor verschiebt Zielpunkt
- Dart-Setup liefert kleine Modifikatoren auf `speed`, `precision`, `stability`, `forgiveness`
- Fokus-Oszillation erzeugt skill-basiertes Timingfenster
- Endabweichung = Gestenqualitaet + Fokusphase + Dartstats, nicht reiner Zufall

### Trefferlogik

- Board wird lokal auf XY-Ebene ausgewertet
- Radius bestimmt `double`, `triple`, `single`, `outer bull`, `bullseye`, `miss`
- Winkel bestimmt Segment per klassischer Dart-Reihenfolge:
  `20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5`
- Score-System ist als reine Funktion testbar und von Rendering getrennt

## Technische Architektur

- `src/main.ts`: App-Bootstrap
- `src/game/GameApp.ts`: Orchestrierung von Szene, Loop, State, UI und Input
- `src/game/three/`: Renderer, Kamera, Licht, Board- und Dart-Meshes
- `src/game/systems/`: Input, Throw, Score, Audio, Storage, Haptics, Responsive, FX
- `src/game/state/`: serialisierbarer State fuer Spiel, Settings und Customizer
- `src/ui/`: DOM-basierte HUD-/Panel-Renderer
- `src/styles/`: Mobile-First Design System und Komponenten

## Dateistruktur

```text
.
├─ docs/
│  └─ concept.md
├─ src/
│  ├─ game/
│  │  ├─ core/
│  │  ├─ state/
│  │  ├─ systems/
│  │  └─ three/
│  ├─ ui/
│  ├─ styles/
│  ├─ main.ts
│  └─ vite-env.d.ts
├─ index.html
├─ package.json
├─ tsconfig.json
└─ vite.config.ts
```

## Features im Prototyp

- Three.js-Szene mit stilisierter 3D-Dartscheibe
- Touch-/Mouse-Wurfmechanik
- Treffererkennung mit echten Dart-Zonen
- Training, 301, 501 und Challenge
- HUD mit Treffer-Feedback, Historie und verbleibenden Darts
- Dart-Customizer mit spielgefuehlrelevanten, fairen Stats
- Settings mit Grafikqualitaet, Sound, Vibration, Sensitivity, Linkshaender-Modus
- LocalStorage fuer Settings, Bestwerte und Dart-Design

## Entwicklung

```bash
npm install
npm run dev
npm run build
```
