import type { Clue } from '../game/tale/clues';
import type { AppInstall } from '../appInstall';
import type { FullView } from '../fullscreen';
import type { CallerId } from '../game/audio/caller';
import type { SoundId } from '../game/audio/synth';
import type { CareerMatch } from '../game/career/career';
import type { Guise } from '../game/characters/figures';
import type { Outside } from '../game/bar/outside';
import type { Evening } from '../game/bar/evenings';
import type { Newsroom } from './paper/press';
import type { MatchState } from '../game/flow/matchFlow';
import type { MatchFormat } from '../game/flow/modeEngine';
import type { ProfileId, SaveV2 } from '../game/save/schema';
import type { BoardId, Field } from '../game/rules/board';
import type { Guest } from '../game/three/arcade/stage';
import type { Pixel } from '../game/bar/TapGesture';
import type { Steering } from '../game/bar/Stroll';
import type { DecorId } from '../game/bar/decor';
import type { CardId, PlaceId, TargetId } from '../game/bar/places';
import type { Spot } from '../game/bar/floor';
import type { SiteId } from '../game/bar/sites';
import type { Sign } from '../game/bar/signs';
import type { FigureId } from '../game/characters/figures';
import type { CharacterView } from '../game/characters/types';
import type { Say, SceneSet, Who } from '../game/tale/script';
import type { MatchRequest } from './screens/setup';

/** Was die Bildschirme vom Spiel wissen und verlangen dürfen. */
export interface AppPort {
  readonly save: SaveV2;
  /** Wessen Einstellungen gerade gelten: im Match die des Werfers. */
  readonly turn: ProfileId;
  change(edit: (save: SaveV2) => void): void;
  /** Name und Fotos für den Kneipenboten. */
  readonly newsroom: Newsroom;
  /** Zeitungspapier raschelt. */
  rustle(): void;
  play(request: MatchRequest): void;
  /** Wechselt auf eine neue Fassung, `null`, solange keine bereitliegt. */
  readonly update: (() => void) | null;
  /** Ablegen als App und Stand des Offline-Speichers. */
  readonly install: AppInstall;
  readonly full: FullView;
  /** Startet das Tutorial. */
  learn(): void;
  /** Startet ein Match aus `openMatches`. */
  playCareer(matchId: string): void;
  /** Format des laufenden Matches, `null` im Menü. */
  playing(): MatchFormat | null;
  /** Startet einen Schritt der Arcade-Liga, Kennung aus `career/league.ts`. */
  playLeague(stepId: string): void;
  /** Startet den Automaten der Woche. */
  playWeekly(): void;
  /** Tritt gegen den eigenen besten Durchgang an, Schlüssel aus `extras/ghosts.ts`. */
  playGhost(key: string): void;
  /** Piepser einer Spielertaste am Automaten. */
  beep(key: number): void;
  /** Ein einzelner Klang zu etwas, das man im Menü tut. */
  sound(id: SoundId): void;
  /** Hörprobe eines Ansagers, so wie er in der Halle klingt. `false`, wenn sie nicht zu laden war. */
  hearCaller(voice: CallerId, gain: number): Promise<boolean>;
  /** Bricht die Hörprobe ab. */
  hushCaller(): void;
  /** Offene Matches, die weitergehen können. Ein Turniermatch steht vorn. */
  openMatches(): MatchState[];
  resume(matchId: string): void;
  /** Verwirft ein offenes Match. Im Turnier ist das eine Niederlage, also vorher fragen. */
  discard(matchId: string): void;
  readonly bar: BarPort;
  reset(): void;
  /** Das eigene Porträt. Es füllt sich, sobald die Figur geladen ist. */
  portrait(): HTMLElement;
  /** Kurze Meldung am oberen Rand. */
  tell(text: string, sub?: string): void;
  /** Ersetzt den Spielstand durch einen mitgebrachten. Der jetzige bleibt als `previous` aufgehoben. */
  adopt(save: SaveV2, matches: readonly unknown[]): void;
  /** Holt, was ein zweiter Tab inzwischen gespeichert hat. */
  sync(): void;
  /** Der Stand vor dem letzten Tausch, `null` ohne Tausch. */
  readonly previous: SaveV2 | null;
  /** Holt ihn zurück. Der jetzige wird dabei selbst zu `previous`. */
  goBack(): void;
  /** Malt die Felder der echten Scheibe im Menü an, ohne Angabe ist sie wieder wie immer. */
  paintBoard(paint?: (field: Field) => string | null): void;
  /** Stellt einen Gegner hinter das Menü, `null` räumt die Bühne. Ein Karriere-Match bringt seinen Ort mit. */
  preview(who: string | Guise | null, match?: CareerMatch, board?: BoardId): void;
}

/** Bedienung der begehbaren Bar. */
export interface BarPort {
  tap(at: Pixel): void;
  /** Bringt die Figur ohne Weg zu einem Ort oder Gast. Danach kommt `onArrive`. */
  visit(id: TargetId): void;
  /** So viel verdeckt die Karte am rechten und am unteren Rand, in Bildpunkten. */
  cover(right: number, bottom: number): void;
  /** Mit wem gerade die Karte offen ist. Der redet dann nicht nebenher. */
  attend(id: CardId | null): void;
  /** Ein Automat füllt den Bildschirm, dahinter steht alles still. */
  rest(on: boolean): void;
  /** Rechnet die Klänge der Spielhallengeräte. */
  tune(): void;
  /** Lädt eine Figur, wie sie heute angezogen ist. Wer sie bekommt, räumt sie auch weg. */
  figure(id: FigureId): Promise<CharacterView>;
  /** Malt ein Spielgerät in 3D auf die große Leinwand. */
  paint(guest: Guest): void;
  /** Wessen Schild man auch von weitem sieht. */
  call(ids: ReadonlySet<TargetId>): void;
  /** Kauft ein Stück Einrichtung, stellt es auf und führt den Spieler davor. */
  furnish(id: DecorId): void;
  /** Führt vor ein Stück, das schon da ist. */
  look(id: DecorId): void;
  /** Bleibt stehen, etwa solange die Liste offen ist. */
  halt(): void;
  /** Kürzt den gemeinsamen Weg zur Scheibe ab. */
  hurry(): void;
  /** Bricht ihn ab, der Gast geht zurück. */
  stay(): void;
  /** Stellt eine Szene der Geschichte auf, sobald der Raum das nächste Mal aufgeht. Ist er offen, wechselt er gleich. `null` räumt sie wieder ab. */
  stage(scene: SceneSet | null): void;
  /** Was in diesem Raum gerade für die Geschichte gesucht wird. */
  readonly clues: readonly Clue[];
  /** Vor einem liegt eine Spur, kein Bierdeckel. */
  readonly isAtClue: boolean;
  /** Führt zur Spur. */
  seekClue(): void;
  /** Räumt die Szene ab und öffnet den Raum, in dem eine Spur liegt. */
  search(site: SiteId): void;
  /** Die Szene, die gerade steht. */
  readonly scene: SceneSet | null;
  /** Der nächste Satz: Kamera, Gesten und Mienen dazu. */
  cue(say: Say, readMs: number): void;
  /** Wo dessen Kopf im Bild ist. */
  headAt(who: Who): Pixel | null;
  /** Wo man gerade herumgeht. */
  readonly site: SiteId;
  /** Orte dort, in der Reihenfolge der Liste. */
  readonly places: readonly PlaceId[];
  /** Für den Lageplan: wo man steht, wohin man schaut und wo die Gäste gerade sind. */
  whereabouts(): { self: { at: Spot; heading: number }; guests: { id: FigureId; at: Spot }[] };
  /** Der Weg zu einem Ort oder Gast, so wie man ihn gehen würde. */
  routeTo(id: TargetId): Spot[];
  /** Malt das eigene Gesicht, sobald das nächste Bild entsteht. */
  portrait(canvas: HTMLCanvasElement): void;
  /** Im Palast: über den Laufsteg zur Bühne, das Publikum jubelt. */
  parade(): void;
  /** Hinüber zum anderen Ort. Der Bildschirm ist dabei schon dunkel, danach kommt `onReady`. */
  travel(site: SiteId): void;
  /** Beginnt ein Turnier. Die Gegner kommen dazu auf die Bühne, also ebenfalls nur im Dunkeln. */
  startCup(): void;
  /** Am Hafen: eine Welle hebt den Boden. */
  heave(): void;
  /** In der Halle: die Plane über dem zweiten Automaten wegziehen. */
  unveil(): void;
  /** Was draußen vor dem Fenster los ist. */
  readonly outside: Outside;
  /** Haucht die Scheibe an und malt etwas hinein: Herz, Gesicht oder Dartscheibe. */
  breathe(motif: number): void;
  /** Was heute Besonderes los ist, sonst `null`. */
  readonly evening: Evening | null;
  /** Strom wieder an, oder noch einmal aus. */
  power(on: boolean): void;
  /** Die ganze Kneipe freut sich. Mit `cake` gehen die Kerzen auf der Torte aus. */
  celebrate(cake: boolean): void;
  /** Am Hafen: das Nebelhorn. */
  toot(): void;
  /** Dem Publikum zuwinken. */
  wave(): void;
  /** Wer heute da ist. */
  readonly present: readonly FigureId[];
  /** Wen man an diesem Ort heute antrifft. Bei Turnieren zählt nur, wer einen erwartet. */
  folk(site: SiteId): readonly FigureId[];
  /** Wen man heute in der Kneipe trifft, auch ohne schon dort zu sein. */
  readonly tonight: readonly FigureId[];
  turn(yaw: number, pitch: number): void;
  /** Kamera heran (unter 1) oder weg (über 1). */
  zoom(by: number): void;
  /** Ein Bierdeckel liegt in Reichweite. */
  readonly mat: boolean;
  /** Hebt ihn auf. */
  pick(): void;
  /** Der Kater ist in Reichweite. */
  readonly cat: boolean;
  pet(): void;
  /** Kamera zurück hinter die Figur. */
  center(): void;
  /** Wendet sich dem zu, was man schon vor sich hat. Danach kommt `onArrive`. */
  address(id: TargetId): void;
  /** Geht zu Fuß zu einem Ort oder Gast. */
  approach(id: TargetId): void;
  steer(steering: Steering): void;
  /** Bei „Weniger Bewegung“: Der Bildschirm blendet ab, ruft `run` auf und blendet wieder auf. */
  onJump: (run: () => void) => void;
  /** Man steht davor: Zeit für die Karte. */
  onArrive: (id: TargetId) => void;
  /** Der Gegner kommt mit zur Scheibe, gleich danach beginnt das Spiel. */
  onDuel: () => void;
  /** Einmal je Bild: Schilder in Bildpunkten und was man vor sich hat. */
  onSigns: (signs: readonly Sign[], near: TargetId | null) => void;
  /** Der Raum steht, die Blende darf auf. */
  onReady: () => void;
}
