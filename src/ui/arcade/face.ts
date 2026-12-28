import type { Game, MachineId, Pad } from '../../game/arcade/core';
import type { ArcadeState } from '../../game/arcade/purse';
import type { SoundId } from '../../game/audio/synth';
import type { Rng } from '../../game/rules/rng';
import type { PictureId } from '../picture';
import type { AppPort } from '../port';

/** Wie man am Handy spielt: `finger` zieht etwas hinter sich her, `wisch` gibt eine Richtung vor, `pult` hat Steuerkreuz und Knöpfe, `tisch` zwei Bildschirmhälften, `schieber` führt einen Schläger, auch mit der Maus ohne Drücken, `lenkrad` lenkt, wohin der Daumen zieht. */
export type Touch = 'finger' | 'wisch' | 'pult' | 'tisch' | 'schieber' | 'lenkrad';

/** Was man von einem Gerät sieht. Der Rahmen `cabinet.ts` kümmert sich um Einwurf, Pause und Ergebnis. */
export interface Face {
  /** Kommt ins Glas. */
  glass: Node[];
  /** Ersetzt den Namen oben, etwa durch eine Leuchtanzeige. */
  sign?: HTMLElement;
  /** Fingerstelle in Spielpunkten. */
  at?(x: number, y: number): Pad['point'];
  /** Das Glas hat eine neue Größe. */
  fit(glass: HTMLElement): void;
  /** `ahead`: Zeit seit dem letzten gerechneten Schritt in Sekunden. */
  paint(game: Game, dtMs: number, ahead: number, isPlaying: boolean): void;
  /** Überschrift und große Zeile auf der Ergebniskarte, wenn „Ende“ und Punkte nicht reichen. */
  verdict?(game: Game): readonly [title: string, line: string];
  /** Steht nach dem Spiel über der Bestenliste, etwa was man gewonnen hat. */
  haul?(game: Game): Node | null;
  /** Eine neue Partie beginnt. */
  begin?(): void;
  dispose(): void;
}

export interface Device {
  touch: Touch;
  /** Aufdruck auf der Blende. */
  art: PictureId;
  /** 3D-Geräte zeigen die große Leinwand hinter dem Glas. */
  isSolid?: true;
  make(rng: Rng, easy: boolean, state: ArcadeState): Game;
  /** Auswahl auf der Karte vor dem Einwurf. `onChange` baut das Spiel neu auf. */
  menu?(app: AppPort, onChange: () => void): Node;
  /** `null`, wenn etwas nicht geladen werden konnte. */
  open(app: AppPort, title: string): Promise<Face | null> | Face | null;
  /** Eigene Klänge statt der üblichen. */
  sounds?: Partial<Record<string, SoundId>>;
}
export type Devices = Partial<Record<MachineId, Device>>;
