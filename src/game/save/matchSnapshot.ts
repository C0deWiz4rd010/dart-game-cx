import { isCupId } from '../career/career';
import { engineFor } from '../flow/matchSetup';
import type { MatchState } from '../flow/matchFlow';
import type { KeyValue } from './SaveStore';
import { asRecord } from './schema';

export const MATCH_KEY = 'dart-strike-match';
export const CUP_KEY = 'dart-strike-turnier';

const PHASES = ['intro', 'handover', 'aiming', 'botAiming', 'flight', 'landed', 'visitEnd', 'unitEnd'];
const isCount = (value: unknown): boolean => typeof value === 'number' && Number.isInteger(value) && value >= 0;
const isCounts = (value: unknown, length: number): boolean => Array.isArray(value) && value.length === length && value.every(isCount);

/** Grobe Prüfung eines gespeicherten Matches. Im Zweifel beginnt lieber ein neues, als dass ein kaputtes hängt. */
export const parseMatch = (value: unknown): MatchState | null => {
  const raw = asRecord(value);
  const format = asRecord(raw.format);
  const seats = Array.isArray(raw.seats) ? raw.seats.map(asRecord) : [];
  const n = seats.length;
  const valid =
    raw.v === 1 &&
    (n === 1 || n === 2) &&
    seats.every((seat) => (seat.kind === 'human' || seat.kind === 'bot') && typeof seat.name === 'string') &&
    seats.some((seat) => seat.kind === 'human') &&
    PHASES.includes(raw.phase as string) &&
    (raw.seat === 0 || raw.seat === n - 1) &&
    (raw.starter === 0 || raw.starter === n - 1) &&
    [raw.seed, raw.unitNo, raw.visitNo, raw.throwId].every(isCount) &&
    isCounts(raw.unitDarts, n) &&
    isCounts(raw.unitsWon, n) &&
    [raw.visitDarts, raw.stuck, raw.stats].every(Array.isArray) &&
    (raw.stats as unknown[]).length === n &&
    (raw.visitDarts as unknown[]).length <= 3 &&
    isCount(raw.unitsToWin);
  if (!valid) return null;
  try {
    const fresh = asRecord(engineFor(format.mode as never).init(format as never, n, 0));
    const mode = asRecord(raw.mode);
    return Object.entries(fresh).every(([key, sample]) => typeof mode[key] === typeof sample && Array.isArray(mode[key]) === Array.isArray(sample))
      ? (value as MatchState)
      : null;
  } catch {
    return null;
  }
};

/** Merkt sich das laufende Match in einem eigenen Eintrag, damit es den Spielstand nie beschädigen kann. */
export class MatchSnapshot {
  constructor(private readonly storage: KeyValue | null, private readonly key = MATCH_KEY) {}

  load(): MatchState | null {
    try {
      return parseMatch(JSON.parse(this.storage?.getItem(this.key) ?? 'null'));
    } catch {
      return null;
    }
  }

  save(state: MatchState | null): void {
    try {
      this.storage?.setItem(this.key, JSON.stringify(state));
    } catch {
      // Ohne Speicher geht nur das Weiterspielen nach einem Neustart verloren.
    }
  }
}

/** Alle offenen Matches. Das Turnier hat einen eigenen Platz, damit kein anderes Spiel es verdrängt. */
export class OpenMatches {
  private readonly free: MatchSnapshot;
  private readonly cup: MatchSnapshot;

  constructor(storage: KeyValue | null) {
    this.free = new MatchSnapshot(storage);
    this.cup = new MatchSnapshot(storage, CUP_KEY);
    // Früher lag beides auf demselben Platz.
    const old = this.free.load();
    if (old && isCupId(old.matchId)) {
      if (!this.cup.load()) this.cup.save(old);
      this.free.save(null);
    }
  }

  /** Das Turnier steht vorn. */
  list(): MatchState[] {
    return [this.cup.load(), this.free.load()].filter((state) => state !== null);
  }

  find(matchId: string): MatchState | null {
    return this.list().find((state) => state.matchId === matchId) ?? null;
  }

  /** `null` räumt den Platz, auf dem dieses Match liegt. */
  save(matchId: string, state: MatchState | null): void {
    (isCupId(matchId) ? this.cup : this.free).save(state);
  }

  clear(): void {
    this.free.save(null);
    this.cup.save(null);
  }
}
