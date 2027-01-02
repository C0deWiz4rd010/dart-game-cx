import type { SiteId, VenueId } from '../bar/sites';
import type { FigureId } from '../characters/figures';
import type { MatchFormat, ModeId } from '../flow/modeEngine';
import type { RoundId } from '../flow/pressure';
import type { TierId } from '../career/ladder';
import type { ShowId } from './script';

// Der Ablauf der Geschichte: Kapitel aus Szenen, Sondermatches und kleinen Aufgaben. Was gesagt wird, steht in `ui/texts/tale/`.

/** Was an einem Match der Geschichte anders ist als sonst. */
export interface TaleRules extends Pick<MatchFormat, 'start' | 'out' | 'legsToWin' | 'only' | 'rests' | 'borrowed' | 'dim' | 'board'> {
  /** Ohne Angabe wird X01 gespielt. */
  mode?: ModeId;
}

export interface MatchStep {
  kind: 'match';
  id: string;
  site: VenueId;
  rival: FigureId;
  /** Stärker oder schwächer als in der Kneipe. */
  offset?: number;
  rules: TaleRules;
  /** Zusätzlicher Druck. */
  round?: RoundId;
  /** Auch nach einer Niederlage geht es weiter, nur anders. Gemerkt wird `<id>Sieg` oder `<id>Patt`. */
  outcome?: 'both';
}
export interface SceneStep {
  kind: 'scene';
  id: string;
  /** Wer im Raum danach winkt, wenn man von selbst vorbeikommt. */
  caller: FigureId;
  at: SiteId;
}
/** Münzen ins Spendenglas. */
export interface JarStep {
  kind: 'jar';
  id: string;
  coins: number;
}
/** Eine Spur: etwas, das in einem begehbaren Raum liegt und gefunden werden will. Danach kommt immer eine Szene. */
export interface ClueStep {
  kind: 'clue';
  id: string;
  site: SiteId;
  at: { x: number; y: number; z: number };
  /** Drehung in Grad. */
  turn: number;
  show: ShowId;
}
export type Step = SceneStep | MatchStep | JarStep | ClueStep;

/** Ein Schritt kann von früheren Entscheidungen abhängen. */
type Turn = Step | ((flags: ReadonlySet<string>) => Step);

export interface Chapter {
  id: ChapterId;
  /** So weit muss die Karriere sein. */
  needs: TierId | null;
  /** So viel kommt am Ende in die Rettungskasse. */
  jar: number;
  /** Lohn für dich. */
  coins: number;
  steps: readonly Turn[];
}
export type ChapterId = 'runde' | 'wasser' | 'zelt' | 'heim' | 'palast' | 'krone';

const scene = (id: string, caller: FigureId = 'kalle', at: SiteId = 'kneipe'): SceneStep => ({ kind: 'scene', id, caller, at });
/** Wie in der Kneipe: Jedes Feld darf beenden. */
const OPEN: TaleRules = { start: 301, out: 'single', legsToWin: 1 };

/** So viel verlangt der neue Eigentümer. */
export const RANSOM = 10000;

export const CHAPTERS: readonly Chapter[] = [
  {
    id: 'runde',
    needs: null,
    jar: 640,
    coins: 60,
    steps: [
      scene('brief'),
      // Wer den Pfeil vertritt, wirft mit den Pfeilen vom Pfeil.
      { kind: 'match', id: 'auswahl', site: 'kneipe', rival: 'heinz', rules: { ...OPEN, borrowed: 'brummbaer' } },
      scene('glas'),
      { kind: 'jar', id: 'spende', coins: 50 },
      scene('dunkel', 'mia'),
      { kind: 'match', id: 'kerzen', site: 'kneipe', rival: 'mia', rules: { ...OPEN, dim: true } },
      scene('aufbruch')
    ]
  },
  {
    id: 'wasser',
    needs: 'verein',
    jar: 2160,
    coins: 80,
    steps: [
      scene('moin', 'enno', 'hafen'),
      // Nur mit einem geraden Rest geht es mit Doppeln auf.
      { kind: 'match', id: 'boden', site: 'hafen', rival: 'joerg', offset: -8, rules: { start: 170, out: 'double', legsToWin: 1, only: 'double' } },
      scene('post', 'enno', 'hafen'),
      (flags) =>
        flags.has('feind')
          ? { kind: 'match', id: 'kante', site: 'hafen', rival: 'enno', rules: { start: 301, out: 'double', legsToWin: 1, rests: [301, 251] } }
          : { kind: 'match', id: 'flut', site: 'hafen', rival: 'enno', offset: -5, rules: { start: 301, out: 'double', legsToWin: 1 } },
      scene('topf', 'enno', 'hafen')
    ]
  },
  {
    id: 'zelt',
    needs: 'verein',
    jar: 1700,
    coins: 100,
    steps: [
      scene('blasmusik'),
      { kind: 'match', id: 'rabatt', site: 'zelt', rival: 'willi', rules: { start: 301, out: 'double', legsToWin: 1, rests: [301, 201] } },
      scene('angebot'),
      { kind: 'match', id: 'samt', site: 'zelt', rival: 'violetta', offset: -8, rules: { start: 301, out: 'double', legsToWin: 1, dim: true }, round: 'semi' },
      scene('vorhang')
    ]
  },
  {
    id: 'heim',
    needs: 'stadt',
    jar: 1500,
    coins: 120,
    steps: [
      scene('banner'),
      // Rex leiht dir seine eigenen, deine hat das Kontor.
      { kind: 'match', id: 'vorkampf', site: 'halle', rival: 'ronny', offset: -8, rules: { start: 301, out: 'double', legsToWin: 1, borrowed: 'thronfolger' } },
      scene('vertrag'),
      (flags) =>
        flags.has('rexfeind')
          ? { kind: 'match', id: 'glanz', site: 'halle', rival: 'rex', offset: -20, rules: { start: 301, out: 'double', legsToWin: 1, rests: [301, 251] }, round: 'semi' }
          : { kind: 'match', id: 'hauptkampf', site: 'halle', rival: 'rex', offset: -22, rules: { start: 301, out: 'double', legsToWin: 1 }, round: 'semi' },
      scene('heimsieg')
    ]
  },
  {
    id: 'palast',
    needs: 'stadt',
    jar: 1500,
    coins: 140,
    steps: [
      scene('nerven', 'selma'),
      { kind: 'match', id: 'puls', site: 'kneipe', rival: 'selma', offset: -12, rules: { start: 301, out: 'double', legsToWin: 1, rests: [401, 301] }, round: 'final' },
      scene('drahtseil', 'selma'),
      { kind: 'match', id: 'quali', site: 'palast', rival: 'buchhalter', offset: -14, rules: { start: 501, out: 'double', legsToWin: 1 } },
      scene('partner')
    ]
  },
  {
    id: 'krone',
    needs: 'stadt',
    // Mit den Münzen aus Kapitel 1 sind es genau zehntausend.
    jar: 2450,
    coins: 250,
    steps: [
      scene('beichte', 'heinz'),
      { kind: 'match', id: 'finale', site: 'palast', rival: 'kron', offset: -24, rules: { start: 501, out: 'double', legsToWin: 2 }, round: 'final' },
      scene('neundarter'),
      scene('zuhause')
    ]
  }
];

export const chapterOf = (id: string): Chapter | undefined => CHAPTERS.find((chapter) => chapter.id === id);
