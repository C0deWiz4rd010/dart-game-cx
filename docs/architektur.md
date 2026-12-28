# Architektur und gemeinsame Typen

Diese Datei legt fest, was mehrere Schritte gemeinsam nutzen. Sie entstand aus einer Prüfung von [plan.md](plan.md) gegen den Code (24.12.2026). Bei Widerspruch zwischen Dokument und Code gilt der Code.

## Regeln

- `src/game/{rules,flow,ai,throw,career,darts}` kennen weder DOM noch Three.js und nutzen kein `Math.random`. Ein Test prüft das.
- Regeln rechnen in mm (Ursprung im Bull, x rechts, y oben), die Darstellung in Metern. Umrechnung nur in `three/units.ts`.
- Öffentliche Zeiten sind Millisekunden mit der Endung `Ms`. Sekunden kommen nur innerhalb der Flugformeln vor.
- Ein Match gehört `flow/matchFlow.ts`. Animationen folgen dem Ablauf und können ihn nie anhalten.
- Jeder Zufallswert kommt aus `streamFor(DartKey, Zweck)`. Der Zweck `show` ist reine Optik und fließt nie in Ergebnisse ein.
- Loslass-Timing entsteht nur aus Differenzen von `event.timeStamp`, nie aus der Spieluhr.
- Für jede ladbare Datei gibt es einen Ersatz im Code. Ein fehlendes Modell darf das Spiel nicht stoppen.
- Blender liest Maße aus JSON, das aus den TypeScript-Quellen erzeugt wird. Fertige Modelle und Texturen liegen im Repo, Build und CI brauchen kein Blender.

## Gemeinsame Typen

```ts
// Fix before their first consumer (step in brackets). Rules in mm, bull = origin, x right, y up. Public times in ms.
// rules/board.ts [A]
export interface PointMm { x: number; y: number }
export type Ring = 'bull' | 'outerBull' | 'single' | 'triple' | 'double' | 'miss';
export type FieldId = string; // S1..S20, D1..D20, T1..T20, 'S25' (outer bull), 'D25' (bull), 'MISS'
export interface Field { id: FieldId; ring: Ring; segment: number | null; score: number; isDouble: boolean; area?: 'inner' | 'outer' } // D25: 50, isDouble
export const BOARD_MM: { bull: 8; outerBull: 18; tripleInner: 96; tripleOuter: 108; doubleInner: 158; doubleOuter: 170; edge: 225.5; numbers: 198 };
export function fieldAt(p: PointMm): Field;
export function centreOf(f: Field): PointMm;               // single: by area, default outer; S25: (0,13)
export function aimPoint(id: FieldId, area?: 'inner' | 'outer'): PointMm;
export function wireDistance(p: PointMm): number;          // radial wires only from r 18 to 170

// flow/GameClock.ts [B]
export interface GameClockApi { readonly nowMs: number; readonly paused: boolean; frame(rafMs: number): number; onStep(fn: (dtMs: number, nowMs: number) => void): () => void; after(ms: number, fn: () => void): () => void; pause(reason: string): void; resume(reason: string): void; holdMs(ms: number): void }
// Never used to measure release timing.

// throw/flightPath.ts [B] (metres, seconds only inside the formula)
export interface Vec3 { x: number; y: number; z: number }
export interface FlightPath { from: Vec3; to: Vec3; startDelayMs: number; durationMs: number } // from = visual start, to = hit point on z=0

// rules/rng.ts [D]
export type Purpose = 'skill' | 'settle' | 'sway' | 'mood' | 'show'; // 'show' never read by rules, flow, ai, throw
export interface DartKey { matchSeed: number; leg: number; visit: number; seat: 0 | 1; dart: 0 | 1 | 2 }
export interface Rng { next(): number; gauss(): number }
export function streamFor(key: DartKey, purpose: Purpose): Rng;

// throw/ [D]
export type AssistId = 'locker' | 'normal' | 'profi' | 'ruhig';
export type InputKind = 'touch' | 'mouse' | 'key';
export interface DartStats { precision: number; stability: number; speed: number; forgiveness: number; weightG: number } // default 68/66/64/62, 23 g
export interface TimingResult { rawMs: number; errorMs: number; effectiveMs: number; ringIndex: number } // positive = late = low
export interface ThrowBreakdown { swayMm: PointMm; timingMm: number; residualMm: PointMm; timing: TimingResult }
export interface Settled { kind: 'stuck' | 'bounce' | 'off'; field: Field; score: number; point: PointMm }
export interface SettledThrow { aim: PointMm; settled: Settled; flightMs: number; breakdown: ThrowBreakdown | null } // null for bots
export function settleLanding(raw: PointMm, stuck: readonly PointMm[], o: { bounce: boolean }, rng: Rng): Settled;

// rules/x01.ts [G]
export type OutRule = 'single' | 'double';
export interface ScoredDart { fieldId: FieldId; points: number; isDouble: boolean; bounced: boolean }
export function toScoredDart(s: Settled): ScoredDart;      // bounce/off: 0 points, isDouble false, still a thrown dart

// flow/matchFlow.ts [G]
export type Phase = 'intro' | 'handover' | 'aiming' | 'botAiming' | 'flight' | 'landed' | 'visitEnd' | 'unitEnd' | 'result' | 'aborted';
export interface MatchFormat { mode: 'x01' | 'practice' | 'challenge' | 'clock' | 'finish' | 'cricket'; start?: 170 | 301 | 501; out?: OutRule; legsToWin: number }
export interface SeatConfig { kind: 'human' | 'bot'; name: string; profile: 'owner' | 'guest' | null; rivalId: string | null; strengthOffset: number }
export interface MatchConfig { matchId: string; seed: number; format: MatchFormat; seats: SeatConfig[]; starter: 0 | 1 }
// MatchState as in the rules design (plain JSON, v: 1), plus stuck: PointMm[] and pending: SettledThrow | null.
// FlowDeps.planBotDart(state: MatchState, key: DartKey): SettledThrow
// The UI sends { t: 'continue', phase } with the phase on screen, stale ones are ignored. start/restore emit clearDarts first. planBotDart lives in ai/botPlanner.ts.
// FlowEvent / FlowEffect as in the rules design; codes only, no text. FlightSystem.land sends { t: 'landed', throwId }.

// characters/types.ts [E]
export type ClipId = 'idle' | 'watch' | 'walk' | 'stance' | 'aim' | 'throwCalm' | 'throwHard' | 'throwLob' | 'reload' | 'good' | 'c180' | 'miss' | 'bust' | 'win' | 'lose' | 'intro';
export type GestureId = string; // registered in S, clips in U
export type Expression = 'neutral' | 'blink' | 'focus' | 'cheer' | 'grin' | 'angry' | 'shocked' | 'smile' | 'sad' | 'smug' | 'nervous' | 'squint' | 'wink' | 'talkA' | 'talkB' | 'relief';
export interface AvatarConfig { version: 1; head: 0 | 1 | 2; hair: 0 | 1 | 2 | 3 | 4; outfit: 0 | 1 | 2; accessory: 0 | 1 | 2 | null; colors: { skin: string; hair: string; top: string; bottom: string; accent: string }; logo: string | null }
// CharacterView as in the characters design; FallbackActor implements it too.

// flow/feedback.ts [G kinds, K table]
export type FeedbackKind = 'matchWin' | 'legWin' | 'bust' | 'oneEighty' | 'bigVisit' | 'finishChance' | 'nearMiss' | 'bounceOut' | 'visitTotal' | 'dart';
export interface Reaction { clip: ClipId | GestureId; face: Expression; rival: { clip: ClipId | GestureId; face: Expression }; shot: ShotId | null; sound: SoundId[]; haptic: HapticId | null; holdMs: number }

// save/schema.ts [D]
export type Handedness = 'left' | 'right';
export interface DartLoadout { name: string; barrelId: string; tipShape: string; flightShape: string; gripPattern: string; flightPattern: string; colors: { tip: string; barrel: string; shaft: string; flight: string } }
export interface PlayerProfile { name: string; handedness: Handedness; assist: AssistId; timingErrorsMs: Record<InputKind, number[]>; dart: DartLoadout; avatar: AvatarConfig | null }
export interface SettingsV2 { sound: boolean; vibration: boolean; quality: 'auto' | 'low' | 'medium' | 'high'; aimGain: number; reducedMotion: 'system' | 'on' | 'off'; palette: 'classic' | 'colorblind'; pressToThrow: boolean }
export interface SaveV2 { version: 2; revision: number; updatedAt: string; settings: SettingsV2; tutorialVersion: 0 | 1 | 2; owner: PlayerProfile; guest: PlayerProfile; bests: Record<string, number | null>; stats: LifetimeStats; career: CareerState; wallet: { coins: number; unlocked: string[] }; daily: { day: string; goalId: string; progress: number; done: boolean } | null; achievements: Record<string, string>; tuningLog: LegLog[] }
// Keys: dart-strike-save, dart-strike-save.bak, dart-strike-save-corrupt, dart-strike-match (resume snapshot). dart-strike-state-v1 is never changed.
// average.ts: threeDartAverage = 3 * points / darts thrown, pooled; 'Staerke' always means the 501 double-out average.
```

## Oberfläche

- `src/ui/Shell.ts` baut einmal beim Start Szene, Match-Anzeige und alle Bildschirme auf. Sie bleiben im Dokument und werden nur ein- und ausgeblendet (`hidden` und `inert`).
- `src/ui/router.ts` wechselt zwischen ihnen. Die Zurück-Taste des Geräts geht genau einen Schritt zurück, ein Neuladen beginnt auf der Startseite.
- Bildschirme (`src/ui/screens/*`) kennen das Spiel nur über `AppPort` aus `src/ui/port.ts`. `GameApp` erfüllt ihn. Ein neuer Bildschirm braucht eine Kennung in `ScreenId` und einen Eintrag in `Shell.ts`.
- Optionen und Hilfe über einem Match halten nur die Uhr an. Jeder andere Bildschirm schließt das Match. „Weiterspielen“ öffnet es aus dem gesicherten Stand, der nach jedem Dart geschrieben wird.
- Das Ergebnis baut `ui/hud/slip.ts` als Zettel. Jeder Druck zeigt sofort die Endwerte. Karten brauchen `position: relative`, sonst liegt die durchsichtige Wurffläche darüber und fängt die Klicks.
- Kurze Meldungen in Menüs zeigt `AppPort.tell`, im Match die Tafel über `GameApp.notice`.

## Spielstand umziehen

- `src/game/save/transfer.ts` packt und liest den Text, `ui/screens/transfer.ts` enthält die Dialoge. Gelesen wird immer durch `parseSave`, also Feld für Feld.
- `SaveStore.replace` hebt den alten Stand samt offenen Matches unter `KEYS.previous` auf und vergibt eine höhere Revision, damit ein zweiter Tab den neuen Stand übernimmt. `GameApp.swapSave` schließt vorher das laufende Match.

## Oberfläche

- Farben und Formen stehen in `src/styles/tokens.css`, `base.css` enthält Knöpfe und Kacheln. Jeder Knopf hat eine Fläche (`--top`) und einen Fuß (`--foot`).
- `createFrame` baut jeden Menübildschirm. Mit `stage` legt ein Bildschirm Bedienung über die Szene, so macht es die Startseite mit Namensschild und Pfeilen.
- Bildsymbole, Logo und App-Symbole kommen aus `tools/blender/icons.py`: `node tools/blender/build.mjs icons --only=pokal,logo`, ohne `--only` alle in etwa 40 Sekunden. Im Code liefert sie `picture(id)`. `tools/icons.mjs` ist der alte Zeichner und wird nicht mehr gebraucht.

## Raum

- `tools/blender/room.py` baut die Kneipe, `halle.py` die Stadthalle. Beide nutzen `raumkit.py`: Materialien, Formen und das Backen des Cycles-Lichts in zwei Bilder (`wand` um die Scheibe, `raum` für den Rest) nach `public/assets/room/`. Neu backen: `node tools/blender/build.mjs room halle --samples=96`, etwa fünf Minuten je Raum. `--preview --samples=14` zeigt in 20 Sekunden Ansichten in `assets-src/.build/raum/`.
- Das Publikum trägt im Netz das Merkmal `gruppe` 1 bis 3 und wird nach dem Backen in drei Netze getrennt, damit es im Spiel hüpfen kann.
- `GameApp.setVenue` wechselt Raum und Klang, der Ort kommt aus `venueOf`. Es liegt immer nur ein Raum im Bildspeicher.
- `src/game/three/room.ts` lädt ihn unbeleuchtet, also mit zwei Zeichenaufrufen. Fehlt eine Datei, erscheint ein einfacher Raum aus Code.

## Ansager

- Zu hören nur bei Stadt- und Kronenmeisterschaft (`career.kind === 'cup'`), nur auf Englisch, und erst wenn man ihn einschaltet. Vor dem ersten großen Turnier fragt `ui/callerAsk.ts` einmal, danach steht die Antwort in `settings.caller`.
- `audio/caller.ts` entscheidet als reine Rechnung, was gerufen wird. `audio/Announcer.ts` lädt die gewählte Stimme, wählt eine Fassung und spricht. Der Jubel in `GameApp.crowd` wartet auf `leftMs`.
- Je Stimme liegt eine Datei in `public/assets/ansager`, darin Ruf an Ruf. `audio/ansager.json` nennt Anfang und Länge in Bytes. Entpackt wird immer nur der Ruf, der gleich dran ist.
- Gegen den Automatenklang: Jeder Satz ist am Stück gesprochen und nie aus Wörtern geklebt, häufige Zahlen gibt es mehrfach und nie zweimal gleich hintereinander, dazu schwanken Pause und Tempo ein wenig.
- Neue Aufnahmen packt `node tools/audio/ansager.mjs <ordner>`. Erzeugt werden sie außerhalb des Repos mit VoxCPM2 (Apache 2.0). `tests/callerFiles.test.mjs` prüft, dass keine Zahl fehlt.

## Leistung und Offline

- `QualityGovernor` bekommt im Match jede Bildzeit und wird vor dem ersten Dart einer Aufnahme gefragt. `resolveQuality` liefert danach überall die gemessene Stufe.
- `ui/frameLoop.ts` zeichnet. Ein einzelner Fehler hält das Spiel nicht an, erst mehrere hintereinander melden sich. `systems/FramePacer.ts` drosselt: Menüs zeigen rund 30 Bilder, sonst sind es bei 120 Hz nur 60. Zielen und Flug laufen so schnell wie der Bildschirm.
- `systems/deviceTier.ts` merkt sich die gemessene Stufe je Gerät, getrennt vom Spielstand.
- `three/programs.ts` hält Shader über Raumwechsel hinweg fest. Neue Materialien vor dem ersten Wurf mit anmelden, sonst stockt er.
- `index.html` enthält den Ladebildschirm samt Fehlermeldung, `src/ui/loading.ts` blendet ihn aus. Nach einem Grafikverlust baut `BoardScene` nur das Umgebungslicht neu, alles andere lädt Three.js selbst.
- `src/sw.js` ist eine Vorlage. `vite.config.ts` schreibt beim Bauen die Liste aller Dateien mit Fingerabdruck hinein. Im Dev-Server gibt es keinen Offline-Speicher.
- `src/appInstall.ts` weiß, ob das Spiel als App läuft und wie es sich ablegen lässt, und hält im Match den Bildschirm an. Android und Rechner liefern ein Angebot des Browsers, auf iPhone und iPad erscheint eine Anleitung. Die Bildschirme fragen `app.install`.
- `sw.js` meldet beim Auffüllen seinen Stand an die Seite, die Optionen zeigen ihn. Als installierte App füllt es gleich nach dem Laden auf, im Browser nach zwölf Sekunden, und nur in Menüs, nie im Match oder in der Bar.
- `./?start=karriere`, `modi` und `gegner` öffnen gleich den passenden Bildschirm, für die Kurzbefehle am App-Symbol.
- Die Bilder für den Installationsdialog in `public/vorschau/` und die Galerie im README (`docs/bilder/`) nimmt `node tools/vorschau.mjs` im Dev-Server auf. Sie gehören nicht zum Offline-Speicher.
- Prüfen lässt sich das Update nur mit Grafikeinheit oder gedrosselter Bildrate: Zeichnet Chrome ohne Fenster mit dem Prozessor, fragt es `sw.js` nicht neu ab.

## Darts

- `src/game/darts/catalogue.ts` beschreibt alle Sets als Daten, `form.ts` rechnet daraus den fertigen Umriss. Spielmodell (`three/dartFactory.ts`) und Blender (`tools/blender/dart.py`) nutzen dieselbe Form, sonst passen die gebackenen Bilder nicht. Nach jeder Änderung an Form, Farbe oder Zone neu backen: `node tools/blender/build.mjs dart --sets=<id>`, ohne `--sets` alle in etwa 80 Sekunden.
- Je Set liegen fünf Bilder in `public/assets/dart/`: `farbe`, `relief`, `metall` (Rauheit in Grün, Metall in Blau), `flight` und `bild` für die Werkstatt. Fehlen sie, erscheint der Dart in den Grundfarben des Sets.
- Ein Dart kostet zwei Zeichenaufrufe. Der gespeicherte Schlüssel heißt weiter `barrelId`, gelesen wird er nur über `dartSetById`.
- Eigene Würfe zählt `career/stats.ts`. `GameApp` bucht nach jeder Aufnahme und jedem Leg. Beim Verlassen kommt für das Set auch die offene Aufnahme dazu, alles andere holt `startRecorder` beim Weiterspielen nach.

## Karriere

- Ein Karriere-Match erkennt man an seiner `matchId` (`ladder:heinz:0`, `cup:7:1`). `matchById` findet es damit auch nach dem Neuladen wieder. Nach einem Sieg und nach jeder Turnierrunde ist die Kennung verbraucht, `bookById` zahlt deshalb nie zweimal.
- Im Turnier wachsen die Gegner mit `cupsWon`, in der Leiter mit den Siegen gegen sie (`cupOpponentAt`, `opponentAt`). Messen mit `tools/balance/ladder.mjs`. Die Kronenmeisterschaft nutzt dieselben Regeln mit `kind: 'krone'`, 16 Plätzen und `crownsWon`.
- Was ein Sieg bringt, steht nur in `matchCoins`, `cardCoins` und `leagueWinCoins`. Anzeige und Buchung nutzen dieselben Funktionen.
- Beim Verlassen schreibt `OpenMatches.keep` den Stand nur, wenn kein anderer Tab weiter ist.
- Gestartet wird nur über `openMatches` und `careerConfig`. `rematchConfig` vergibt eine neue Kennung und gilt für freie Spiele.
- `GameApp` bucht in der Phase `result`: erst `bookRecord` für das letzte Leg, dann `bookById`. Die Ergebniskarte kommt später und zeigt nur an.
- Turniergäste und Rückkehrer sind Figuren in anderen Farben (`Guise` mit `baseId` und `palette`). `dressed` mischt sie mit den Grundfarben. Im Match steht als `rivalId` die Grundfigur, Name und Stärke stehen am Platz.
- Nach Änderungen an `outfits` in `ladder.ts` die Porträts neu aufnehmen: Dev-Server starten, dann `node tools/characters/portraits.mjs`.

### Kneipenliga und Ruhm

- Regeln in `career/season.ts`, ohne Bildschirm und ohne Three. Gespeichert werden nur Startzahl, Klasse, eigene Ergebnisse, Titel und Ruhm (`career.season`). Spielplan, fremde Ergebnisse und Tabelle rechnet `tableOf` immer neu aus der Startzahl.
- Ein Ligaspiel heißt `saison:<Startzahl>:<Tag>`. Es läuft durch dieselben Wege wie Leiter und Turnier (`openMatches`, `matchById`, `bookById`, `forfeit`) und hat einen eigenen Platz in `OpenMatches`.
- Neue Besonderheiten kommen in `TWISTS` und `seasonFormat`, der Text nach `season.de.ts`. Hinten anfügen, sonst ändert sich eine laufende Saison.
- Ruhm (`rpg/fame.ts`) wird nie gespeichert, sondern gerechnet: Ruhm der Liga plus Erfahrung über Stufe 30. Gespeichert ist nur, welcher Rang schon gefeiert wurde (`famed`).

### Erzrivale

- Alles steht in `career.feud` (`career/feud.ts`): knappe Spiele je Figur, offene Frage, laufende Serie, Pfand, Bilanz der Serien. Ein Abend heißt `rivale:<Startzahl>:<Abend>` und läuft durch dieselben Wege wie ein Ligaspiel, mit eigenem Platz im Zwischenspeicher.
- Was geübt wurde (`ai/practice.ts`), hängt am Match und am Platz (`SeatConfig.practice`), nie an der Figur selbst. Sprechblase, Duellkarte und KI lesen denselben Wert, deshalb stimmt, was die Figur sagt.
- Ein verspieltes Trikot (`characters/jersey.ts`) überdeckt nur die Farbe beim Zeichnen. Der gespeicherte Avatar ändert sich nicht.
- In der Kneipe zeichnet `BarTrophies` Tabelle und Wimpel, die Daten liefert `leagueSlate`.

## Avatar

- Eine Beschreibung für Blender und Spiel: `src/game/characters/avatar.json`. Reihenfolge der Listen = Nummern im Spielstand, also nur hinten anfügen und die Grenzen in `schema.ts` (`parseAvatar`) mitziehen.
- Bausteine bauen: `node tools/characters/all.mjs avatar` (alle), einzeln `avatar-kopf-N`, `avatar-haar-N[-kappe]`, `avatar-outfit-N`, `avatar-zubehoer-N`, `arm-trikot`, `arm-college`. `--form` lässt das Backen weg, `--sheet=kopf-haar-outfit-zubehoer,…` zeichnet Kontrollbilder nach `assets-src/.build/figuren/`.
- Laufzeit: `avatarSpec` macht aus dem Spielstand eine gewöhnliche `FigureSpec` mit `parts`. `CharacterLibrary` lässt sie von `buildAvatar` zusammensetzen: ein Netz `geo_body`, dazu `geo_face` vom Kopf, Karten auf festen Plätzen (`PLACES`). Alle Bausteine teilen Skelett und Quantelung.
- Die Kennung enthält Teile und Logo, aber keine Farben. Umfärben läuft nur über `setColours`.
- Fehlt Kopf oder Outfit, erscheint die Ersatzfigur. Fehlende Haare oder Extras entfallen.
- Bühne: `BoardScene.self` ist der eigene Avatar, `BoardScene.rival` das Gegenüber (Gegner oder Gast). `RivalShow` führt Regie für beide, die Einstellung `duel` zeigt sie nebeneinander.
- Budget zu zweit gemessen: 11 Zeichenaufrufe, 47.000 Dreiecke, 78 MB Texturen, mit zwei verschiedenen Ärmeln rund 89 MB von 96 MB. Für größere Karten ist kein Platz mehr.

## Bar

Erreichbar über „Reingehen“ auf der Startseite, zum Testen auch direkt mit `?bar`. Plan und Etappen in [plan-bar.md](plan-bar.md).

- `src/game/bar/` rechnet ohne DOM und Three.js: `floor.ts` (Grundriss, Wegsuche), `Walker.ts` (Gehen, Drehen, Anhalten), `camera.ts` (Blick über die Schulter, bleibt vor Wänden), `Stroll.ts` (Figur und Kamera zusammen, Tasten), `TapGesture.ts` (Tipp oder Ziehen).
- Bedienung in `ui/screens/bar.ts`: Tasten, Mausrad, Ziehen und Tippen auf der Bühne, der Daumenknopf in `joystick.ts` hat einen eigenen Zeiger und erscheint nur ohne Maus. `Steering` sammelt beides je Bild.
- `.screen` lässt Zeiger zum 3D-Bild durch. Die Regel `.screen :is(button, …)` in `screens.css` nimmt alles Bedienbare davon aus. Prüfen lässt sich das nur mit echten Zeigern oder `elementFromPoint`, denn `element.click()` trifft immer.
- `tests/barRoom.test.mjs` vergleicht die Grundrisse mit `kneipe-bar.glb` und `halle-bar.glb` und sucht mit Strahlen aus der Kamera nach Lücken. Wer in `room.py` oder `bar_teile.py` Möbel verschiebt, muss `PUB` in `floor.ts` anpassen, für `halle.py` und `halle_teile.py` gilt `HALL` in `sites.ts`.
- `src/game/bar/guests.ts` legt Plätze, Haltungen und Treffpunkte fest, `src/game/three/BarGuest.ts` setzt die Figur darauf, gibt ihr ein Glas und lässt sie trinken und grüßen. Die Abstände zum Glas stehen auch in `grip` in `tools/characters/clips.py`. Vorschau der Haltungen: `npm run characters -- heinz --bar --draft`.
- Fällt eine der beiden Fassungen der Kneipe aus, springt die andere ein. Erst wenn beide fehlen, kommt der Ersatzraum aus Code.
- Der Raum der Bar ist eine eigene Datei: `node tools/blender/build.mjs bar` baut `kneipe-bar` mit den Bildern `wand`, `raum` und `vorn`. `BoardScene.setRoom` tauscht ihn gegen den Match-Raum, Gäste laden erst danach.
- Kaufbare Stücke baut `node tools/blender/build.mjs einrichtung` aus `einrichtung.py`: je Stück ein Netz in `einrichtung.glb`, alle teilen ein Bild, dazu die kleinen Bilder `deko-*.webp` für Kalles Liste. `src/game/bar/decor.ts` hält Lage, Hindernis und Standpunkt, `BarDecor.ts` zeigt, was gekauft ist. Geladen wird nur, wenn einem etwas gehört. Preise stehen als `deko:…` in `UNLOCKS`.
- Die Partie der Gäste: `src/game/bar/PubGame.ts` rechnet sie ohne Three.js mit Regeln und KI des Matches, `src/game/three/BarGame.ts` führt Regie, `GuestWalk.ts` bewegt einen Gast und bringt ihn zurück an seinen Platz (auch beim Weg zum eigenen Match), `ChalkScore.ts` schreibt den Stand an. Standpunkte stehen in `src/game/bar/oche.ts`.
- Kneipe und Halle sind zwei Einträge in `SITES` (`src/game/bar/sites.ts`): Grundriss, Raum für die Kamera, Orte, Gästeplätze, Tür und Licht. `BarStage` kennt nur den Eintrag. `GameApp.pubCall` und `hallCall` stellen zusammen, wer da ist und was zu sehen ist, `GameApp.travel` wechselt im Dunkeln hinüber.
- Zeichen an Schildern, in „Wohin?“ und auf der Startseite kommen alle aus `callOf` und `pubNews` in `src/game/career/calls.ts`, `ui/screens/callMarks.ts` macht daraus Bilder.
- `src/game/bar/memory.ts` liest aus `album.last` und der Bilanz, woran sich ein Gast erinnert, die Sätze stehen in `ui/texts/memory.de.ts`. `BarStage.remarks` lässt sie im Vorbeigehen sagen, solange kein Dialog offen ist (`hushed`) und der Gast im Bild steht.
- Die Halle: `node tools/blender/build.mjs halle-bar` baut den Raum. `src/game/career/hall.ts` bestimmt die Teilnehmer auf der Bühne und den Inhalt der Tafel, `CupBoard.ts` zeichnet sie. Turniergegner wie Paul stehen dort unter der Kennung ihrer Figur, ihr Name kommt aus `hallGuests`. Das Backen dauert gut zehn Minuten. Mit `--samples=1 --size=256` steht die Form in etwa 20 Sekunden für `tests/barRoom.test.mjs` und `tests/roomFiles.test.mjs` bereit, danach muss der volle Lauf folgen.
- „Wohin?“: `ui/screens/planCard.ts` legt Nadeln und Gesichter über das Bild des Raums. `bar/roomPlan.ts` rechnet Meter in Bildpunkte um und ist zugleich die Vorlage für Blender (`build.mjs plan stadt`, wenige Sekunden). Nach jedem Umbau eines Raums `plan` neu bauen.
- Die Spielhalle: `spielhalle.py` und `spielhalle_teile.py` bauen beide Fassungen (`build.mjs spielhalle spielhalle-bar`, gut 15 Minuten). Grundriss und Plätze stehen in `bar/arcade.ts`, Karten in `ui/screens/arcadeCards.ts`. Die laufenden Bildschirme sind ein eigenes Netz `schirme` mit acht Bildern aus Aseprite (`three/arcadeScreens.ts`), die Leuchtröhren pulsieren über die Farbe ihres Materials (`Room.animate`). Kaufbare Stücke mit `site: 'spielhalle'` baut `ArcadeDecor.ts`, die Bestenliste zeichnet `ScoreBoard.ts`.
- Der Kronenpalast: `palast.py` und `palast_teile.py` bauen beide Fassungen (`build.mjs palast palast-bar`, etwa 7 Minuten). `DREIECKE=1` davor zeigt im Protokoll, welcher Stoff wie viele Dreiecke kostet. Grundriss in `bar/palace.ts`, wer dort steht und wann er öffnet in `career/venues.ts`, Einmarsch in `RivalShow.march` und `PalaceShow.ts`. `?palast` spielt jedes Match dort.
- `src/game/three/BarStage.ts` hält Figur, Gäste, Licht und Kamera. `BoardScene.enterBar` räumt dafür Gegner, Wurfarm und ungenutzte Darts weg, `leaveBar` stellt das Match-Licht wieder her.
- `CharacterLibrary.create(spec, look, size)`: `guest` verkleinert die Bilder beim Laden, `self` nur den Mund, `full` gilt fürs Match. Die Größe gehört zum Schlüssel im Zwischenspeicher.
- Der Clip `walk` läuft auf der Stelle. Seine Schrittlänge steht als `stride` in `clips.json`, `walkPace` macht daraus das Tempo, bei dem kein Fuß rutscht (`tests/gait.test.mjs`). `turn` ist das Drehen auf der Stelle.
- Nur die Clips neu bauen: `node tools/characters/all.mjs --clips`, dauert unter 20 Sekunden.
- Die Bar misst die Grafikstufe für sich und stellt sie nur um, wenn niemand geht. Beim Verlassen gilt wieder die Stufe aus dem Match.
- Orte stehen in `src/game/bar/places.ts`, `signs.ts` legt die Schilder ohne Überdeckung ins Bild. Was die Karte eines Orts oder Gasts anbietet, steht in `src/ui/screens/barCards.ts`. `BarTrophies.ts` zeigt Pokale und bestes Leg.
- Karten liegen über `router.cover` im Verlauf des Browsers, `uncover` nimmt sie weg. Der Browser geht erst einen Augenblick später zurück, bis dahin warten weitere Wechsel im Router. `leave` führt aus Match und Ergebniskarte zurück in die Bar, wenn man von dort kam.
- Jeder Start eines freien Spiels oder Karriere-Matches aus der Bar läuft durch `GameApp.unlessOpen` (fragt vor dem Überschreiben) und `withRival` (ein stehender Gegner geht mit, `BarStage.walkToBoard`).
- `Chatter.ts` steuert die Gespräche, die Texte stehen in `src/ui/texts/talks.de.ts`. `Footfall.ts` sagt, wann ein Fuß aufsetzt. `Ambience.place` stellt Stimmen und Musik nach dem Standort ein.

## Spiele am Automaten

- Jeder Modus ist eine `ModeEngine` in `flow/modes/`, eingetragen in `modes/arcadeModes.ts`. Runden, Punkte und Gleichstand kommen aus `modes/rounds.ts`.
- Starthilfen gegen den Vorteil des Anwurfs vergibt `beginVisit`, solange `isOpening` gilt, also genau einmal vor der allerersten Aufnahme.
- `worth` sagt, was ein Feld gerade wert ist. Mehr braucht die KI nicht, `ai/planWorth.ts` sucht damit den besten Zielpunkt.
- `lights` liefert Ziele und Farben für die Lampen. `tick` läuft nur, solange ein Mensch zielt oder sein Dart fliegt.
- Anzeige, Tipps und Meldungen stehen je Modus in `ui/hud/arcadeViews.ts`, Texte in `ui/texts/arcadeModes.de.ts`.
- Die Arcade-Liga (`career/league.ts`) erkennt ihre Matches an der `matchId` (`liga:<Schritt>:<Siege>`). Dadurch zahlt ein Sieg nur einmal, auch nach dem Fortsetzen.
- Der DART-O-MAT ist ein Gegner ohne Figur: Porträt, Kamera und Flug aus der Klappe behandelt `GameApp.ts` gesondert (`isMachine`).

## Werte und Wachstum

- `rpg/` rechnet ohne Oberfläche: `gear.ts` (woher ein Wert kommt), `setLevel.ts` (Stufen eines Sets), `parts.ts` (Anbauteile), `player.ts` (Spielerstufe, Übungen, Talente), `state.ts` (prüft den Spielstand Feld für Feld).
- `SeatConfig.gear` hält die Werte beim Matchstart fest. Der Wurf bekommt daraus `throwParams` und für den Augenblick `tweakOf` (Eigenart, Nerven, Ausdauer).
- `SaveV2.rpg` ist optional. Fehlt es, rechnet `rpgOf` die Erfahrung aus der Statistik hoch.
- `ModeEngine.applyDart` bekommt als vierte Angabe den ganzen Wurf mit seiner Aufschlüsselung. Nur Probewurf und Übungen nutzen sie.
- Übungen: `flow/modes/drillMode.ts` rechnet Ziele in mm allein aus Startwert und Stand, `drillView` sagt der Szene, was vor der Scheibe hängt. `three/DrillProps.ts` zeigt es und lässt fallen, was im neuen Stand fehlt. `rpg/drills.ts` kennt Sterngrenzen und Lottes Rat.
- Die Requisiten baut `tools/blender/uebung.py`, die Sterne misst `node tools/balance/drills.mjs`.

## Album und Orden

- `album/` rechnet ohne Oberfläche: `rivals.ts` (was man über einen Gegner weiß), `medals.ts`, `coasters.ts`. `award.ts settle` ist die einzige Stelle, die Orden, Deckel und Reihen vergibt. Sie rechnet immer im frischen Spielstand, damit ein zweiter Tab nichts überschreibt.
- Noch nicht gezeigte Ehrungen stehen in `SaveV2.unseen`. Die Oberfläche zeigt sie als Fenster, wenn gerade niemand wirft.
- Orden baut `tools/blender/orden.py`, die Vitrine in der Kneipe zeigt `three/MedalCase.ts`.

## Extras

- `extras/keeper.ts` hört im Match dieselben Effekte wie die Statistik und verteilt sie an Aufträge, Geist, Woche und besten Wurf. Jedes Extra ist eine reine Funktion.
- Ein Geist ist die Liste der eigenen Würfe. Dieselben Regeln darauf angewendet ergeben wieder denselben Durchgang.
- Der Automat der Woche folgt aus der Kalenderwoche, ohne Server. Ziele misst `tools/balance/weekly.mjs`.

## Gepackte Modelle

- Unbewegte Modelle liegen mit `EXT_meshopt_compression` in `public/assets`. `tools/blender/build.mjs` packt nach jedem Bau, `tools/glb.mjs` kann es auch einzeln. Tests lesen sie über `readGlb`.
- Figuren mit Skelett bleiben ungepackt.
