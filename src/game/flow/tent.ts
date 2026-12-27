import type { MatchState, Seat } from './matchFlow';

// Stimmung im Festzelt: Das Zelt schaut auf deine letzten beiden Aufnahmen. Es trägt dich, oder es pfeift dich aus. Beides gilt für jeden Platz.

/** Ab so vielen Punkten jubelt das Zelt, darunter wird gemurrt. */
const GREAT = 100;
const GOOD = 60;
const POOR = 26;
/** So viel Druck nimmt oder bringt eine Stufe Stimmung. */
const WEIGHT = 7;
export type TentMood = -2 | -1 | 0 | 1 | 2;

type Tent = Pick<MatchState, 'format' | 'tent'>;

/** Je Platz die letzten beiden Aufnahmen, die jüngste zuletzt. */
export type TentLog = readonly (readonly number[])[];

export const firstTent = (seats: number): TentLog => Array.from({ length: seats }, () => []);
export const isTentLog = (value: unknown, seats: number): value is TentLog => Array.isArray(value) && value.length === seats && value.every((row) => Array.isArray(row) && row.length <= 2 && row.every((n) => Number.isInteger(n) && n >= -2 && n <= 2));

/** Was eine Aufnahme wert ist. Ein gewonnenes Leg reißt das ganze Zelt mit. */
export const cheerOf = (score: number, bust: boolean, won: boolean): TentMood => (won || score >= GREAT ? 2 : score >= GOOD ? 1 : bust || score < POOR ? -1 : 0);

export const logVisit = (log: TentLog, seat: Seat, cheer: TentMood): TentLog => log.map((row, i) => (i === seat ? [...row, cheer].slice(-2) : row));

/** −2 heißt Pfiffe, 2 heißt das ganze Zelt singt für dich. */
export const tentMood = ({ format, tent }: Tent, seat: Seat): TentMood =>
  (format.tent && tent ? Math.min(Math.max(tent[seat].reduce((sum, n) => sum + n, 0), -2), 2) : 0) as TentMood;

/** Aufschlag auf den Druck. Er kann ihn höchstens ganz wegnehmen, ein Vorteil beim Wurf entsteht daraus nicht. */
export const tentLoad = (state: Tent, seat: Seat): number => -WEIGHT * tentMood(state, seat) || 0;
