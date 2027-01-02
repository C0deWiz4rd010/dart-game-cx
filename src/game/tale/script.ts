import type { SoundId } from '../audio/synth';
import type { PoseId } from '../bar/guests';
import type { VenueId } from '../bar/sites';
import type { FigureId } from '../characters/figures';
import type { ClipId, Expression } from '../characters/types';
import type { Vec3 } from '../throw/flightPath';

// Das Drehbuch: Wer steht wo, wer sagt was, was zeigt die Kamera. Die Texte liegen in `ui/texts/tale/`.

export type Who = FigureId | 'self';

/** Platz einer Figur in einer Szene. */
export interface Mark {
  who: FigureId;
  x: number;
  z: number;
  /** Blickrichtung des Körpers. 0 schaut von der Scheibe weg. Ohne Angabe wendet sie sich dem Spieler zu. */
  heading?: number;
  /** Ohne Angabe steht sie einfach da. */
  pose?: PoseId;
  seat?: number;
  up?: number;
}

/** Gegenstände, die groß ins Bild kommen. Gebaut von tools/blender/requisiten.py. */
export type ShowId = 'brief' | 'siegel' | 'vertrag' | 'quittung' | 'scheck' | 'tasse' | 'lutscher' | 'jugendfoto' | 'loecher' | 'anonym' | 'uhrzettel' | 'steckdosen' | 'ehrentafel' | 'klaviertaste' | 'lebkuchenherz' | 'formular' | 'pfennig' | 'lupe';

/** `wide` zeigt alle, `two` Sprecher und Gegenüber von der Seite, `close` nur das Gesicht. */
export type ShotId = 'wide' | 'two' | 'close';

export interface Say {
  /** `null` erzählt, ohne dass jemand spricht. */
  who: Who | null;
  text: string;
  face?: Expression;
  clip?: ClipId;
  /** Ohne Angabe wechselt die Kamera von selbst zwischen nah und zu zweit. */
  shot?: ShotId;
  /** Wen er dabei ansieht, sonst den Spieler oder wer zuletzt sprach. */
  to?: Who;
  /** Wie die anderen dabei schauen. */
  react?: Partial<Record<Who, Expression>>;
  sound?: SoundId;
  /** Liegt während dieses Satzes groß vor einem. */
  show?: ShowId;
  /** Ab hier ist es dunkel oder wieder hell. */
  dark?: boolean;
}

export interface Answer {
  text: string;
  /** Merkt sich die Wahl, siehe `TaleState.flags`. */
  flag?: string;
  /** Wer ab jetzt in deiner Ecke steht. */
  corner?: FigureId;
  /** Was darauf folgt, bevor es gemeinsam weitergeht. */
  then?: readonly Say[];
}

export interface Ask {
  ask: readonly Answer[];
  /** Darüber steht ein Feld für den Namen, die erste Antwort übernimmt ihn. `{name}` wird überall ersetzt. */
  name?: boolean;
}

export type Beat = Say | Ask;
export const isAsk = (beat: Beat): beat is Ask => 'ask' in beat;

/** Was die Bühne von einer Szene wissen muss. */
export interface SceneSet {
  site: VenueId;
  self: { x: number; z: number; heading: number };
  cast: readonly Mark[];
  /** Blick über alle zu Beginn und am Ende. */
  wide: { eye: Vec3; target: Vec3 };
  /** Beginnt im Dunkeln. */
  dark?: boolean;
  /** Das Haus ist gerettet, Urkunde und Andenken sind schon da. */
  isSaved?: boolean;
}

/** Was die Geschichte bisher ausmacht. Danach richtet sich, wer mitkommt und was gesagt wird. */
export interface SoFar {
  flags: ReadonlySet<string>;
  corner?: FigureId;
}

/** Alle Szenen eines Kapitels. Manche hängen davon ab, wer in der Ecke steht. */
export type SceneBook = Record<string, Scene | ((soFar: SoFar) => Scene)>;
export const sceneIn = (book: SceneBook, id: string, soFar: SoFar): Scene | undefined => {
  const scene = book[id];
  return typeof scene === 'function' ? scene(soFar) : scene;
};

export interface Scene extends SceneSet {
  /** Mit den bisherigen Entscheidungen. */
  beats(flags: ReadonlySet<string>): readonly Beat[];
}
