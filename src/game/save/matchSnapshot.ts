import { isCupId, isStoryId } from '../career/career';
import { isPractice } from '../ai/practice';
import { isHouse } from '../career/house';
import { isFeudId } from '../career/feud';
import { isSeasonId } from '../career/season';
import { isPulse } from '../flow/pressure';
import { isTentLog } from '../flow/tent';
import { engineFor } from '../flow/matchSetup';
import { MAX_SEATS, type MatchState } from '../flow/matchFlow';
import type { KeyValue } from './SaveStore';
import { isGear } from '../rpg/gear';
import { isSpark } from '../rpg/style';
import { asRecord } from './schema';
import { namesText, profileName } from '../../ui/texts/names';

export const MATCH_KEY = 'dart-strike-match';
export const CUP_KEY = 'dart-strike-turnier';
export const SEASON_KEY = 'dart-strike-liga';
export const FEUD_KEY = 'dart-strike-rivale';
export const TALE_KEY = 'dart-strike-geschichte';

const PHASES = ['intro', 'handover', 'aiming', 'botAiming', 'flight', 'landed', 'visitEnd', 'unitEnd'];
const isCount = (value: unknown): boolean => typeof value === 'number' && Number.isInteger(value) && value >= 0;
const isCounts = (value: unknown, length: number): boolean => Array.isArray(value) && value.length === length && value.every(isCount);

const isPlayoff = (value: unknown, n: number): boolean => {
  const { seats, mm, round } = asRecord(value);
  return Array.isArray(seats) && seats.length > 1 && seats.every((seat) => isCount(seat) && seat < n) && Array.isArray(mm) && mm.length === seats.length && isCount(round);
};

/** Wer die Sprache wechselt, trifft im offenen Match dieselben Leute unter ihrem anderen Namen. */
const inLanguage = (state: MatchState): MatchState => ({
  ...state,
  seats: state.seats.map((seat) => ({ ...seat, name: seat.kind === 'human' ? profileName(seat.name) : ((namesText as Record<string, unknown>)[seat.rivalId ?? ''] as string | undefined) ?? seat.name }))
});

/** Grobe Prüfung eines gespeicherten Matches. Im Zweifel beginnt lieber ein neues, als dass ein kaputtes hängt. */
export const parseMatch = (value: unknown): MatchState | null => {
  const raw = asRecord(value);
  const format = asRecord(raw.format);
  const seats = Array.isArray(raw.seats) ? raw.seats.map(asRecord) : [];
  const n = seats.length;
  const valid =
    raw.v === 1 &&
    n >= 1 &&
    n <= MAX_SEATS &&
    seats.every((seat) => (seat.kind === 'human' || seat.kind === 'bot') && typeof seat.name === 'string' && (seat.gear === undefined || isGear(seat.gear)) && (seat.practice === undefined || isPractice(seat.practice))) &&
    seats.some((seat) => seat.kind === 'human') &&
    PHASES.includes(raw.phase as string) &&
    [raw.seat, raw.starter].every((seat) => isCount(seat) && (seat as number) < n) &&
    [raw.seed, raw.unitNo, raw.visitNo, raw.throwId].every(isCount) &&
    isCounts(raw.unitDarts, n) &&
    isCounts(raw.unitsWon, n) &&
    [raw.visitDarts, raw.stuck, raw.stats].every(Array.isArray) &&
    (raw.stats as unknown[]).length === n &&
    (raw.visitDarts as unknown[]).length <= 3 &&
    isCount(raw.unitsToWin) &&
    (raw.playoff === undefined || isPlayoff(raw.playoff, n)) &&
    (raw.spark === undefined || isSpark(raw.spark)) &&
    (raw.pulse === undefined || isPulse(raw.pulse, n)) &&
    (format.house === undefined || isHouse(format.house, n)) &&
    (raw.tent === undefined ? format.tent === undefined : isTentLog(raw.tent, n));
  if (!valid) return null;
  try {
    const fresh = asRecord(engineFor(format.mode as never).init(format as never, n, 0));
    const mode = asRecord(raw.mode);
    return Object.entries(fresh).every(([key, sample]) => typeof mode[key] === typeof sample && Array.isArray(mode[key]) === Array.isArray(sample))
      ? inLanguage(value as MatchState)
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

/** Alle offenen Matches. Turnier, Duell, Liga und Geschichte haben je einen eigenen Platz, damit kein anderes Spiel sie verdrängt. */
export class OpenMatches {
  private readonly free: MatchSnapshot;
  private readonly cup: MatchSnapshot;
  private readonly season: MatchSnapshot;
  private readonly feud: MatchSnapshot;
  private readonly tale: MatchSnapshot;

  constructor(storage: KeyValue | null) {
    this.free = new MatchSnapshot(storage);
    this.cup = new MatchSnapshot(storage, CUP_KEY);
    this.season = new MatchSnapshot(storage, SEASON_KEY);
    this.feud = new MatchSnapshot(storage, FEUD_KEY);
    this.tale = new MatchSnapshot(storage, TALE_KEY);
    // Früher lag alles auf demselben Platz.
    const old = this.free.load();
    const home = old && this.slot(old.matchId);
    if (old && home && home !== this.free) {
      if (!home.load()) home.save(old);
      this.free.save(null);
    }
  }

  private slot(matchId: string): MatchSnapshot {
    return isCupId(matchId) ? this.cup : isSeasonId(matchId) ? this.season : isFeudId(matchId) ? this.feud : isStoryId(matchId) ? this.tale : this.free;
  }

  /** Das Turnier steht vorn, dann Duell, Liga und Geschichte. */
  list(): MatchState[] {
    return [this.cup.load(), this.feud.load(), this.season.load(), this.tale.load(), this.free.load()].filter((state) => state !== null);
  }

  find(matchId: string): MatchState | null {
    return this.list().find((state) => state.matchId === matchId) ?? null;
  }

  /** `null` räumt den Platz, auf dem dieses Match liegt. */
  save(matchId: string, state: MatchState | null): void {
    this.slot(matchId).save(state);
  }

  /** Beim Verlassen. Hat inzwischen ein anderer Tab weitergespielt, aufgehört oder neu begonnen, gilt dessen Stand. */
  keep(matchId: string, state: MatchState): void {
    const there = this.slot(matchId).load();
    if (there && there.seed === state.seed && there.run === state.run && there.matchId === state.matchId && there.throwId <= state.throwId) this.save(matchId, state);
  }

  /** Setzt aufgehobene Matches wieder ein, was nicht mehr lesbar ist, fällt weg. */
  restore(matches: readonly unknown[]): void {
    this.clear();
    for (const raw of matches) {
      const state = parseMatch(raw);
      if (state) this.save(state.matchId, state);
    }
  }

  clear(): void {
    this.free.save(null);
    this.cup.save(null);
    this.season.save(null);
    this.feud.save(null);
    this.tale.save(null);
  }
}
