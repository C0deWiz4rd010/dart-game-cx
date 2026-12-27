import type { MatchState, Seat } from '../flow/matchFlow';
import { loadOf } from '../flow/pressure';
import { RIVALS, ARCADE_RIVALS, type RivalTraits } from './roster';

/** `calm` nichts Besonderes, `cool` eiskalt trotz Druck, `tense` nervös, `lit` blüht auf, `angry` wütend und besser, `cracked` nach zwei Patzern eingebrochen. */
export type NerveMood = 'calm' | 'cool' | 'tense' | 'lit' | 'angry' | 'cracked';

export interface Nerves {
  /** Wie im Ring am Porträt, 0 bis 1. */
  felt: number;
  mood: NerveMood;
  /** Faktor auf die Streuung bei jedem Wurf. */
  spread: number;
  /** Noch einmal obendrauf beim Schlussdoppel. */
  onDouble: number;
}

const CALM: Nerves = { felt: 0, mood: 'calm', spread: 1, onDouble: 1 };

/** Volle Last ohne Nerven: ein Viertel mehr Streuung. */
const WORST = 0.24;
/** Wer aufblüht oder wütend ist, trifft höchstens so viel besser. */
const BEST = 0.12;
/** Wen das Doppel ohnehin zittern lässt, den trifft es dort noch etwas mehr. */
const DOUBLE = 0.12;
/** Auch der Kälteste merkt noch etwas. */
const LEAK = 0.12;
const TENSE_FROM = 0.2;
const COOL_FROM = 0.35;
export const CRACKS_AFTER = 2;

const ANGERS = ['max', 'big', 'finish'];

const traitsOf = (id: string): RivalTraits | null => [...RIVALS, ...ARCADE_RIVALS].find((entry) => entry.id === id)?.traits ?? null;

/** Reine Rechnung aus dem Stand vor dem Dart. Ohne Druck im Match ist alles wie früher. */
export const nervesOf = (state: MatchState, seat: Seat): Nerves => {
  const { rivalId, practice, kind } = state.seats[seat];
  const load = loadOf(state, seat);
  const traits = kind === 'bot' && rivalId ? traitsOf(rivalId) : null;
  if (!load || !traits || load.raw === 0) return CALM;
  const raw = load.raw / 100;
  // Wer für den Abend Nerven geübt hat, spürt nur gut die Hälfte.
  const felt = raw * (1 - (1 - LEAK) * traits.nerve) * (practice === 'nerven' ? 0.6 : 1);
  const plain: Nerves = { felt, mood: felt >= TENSE_FROM ? 'tense' : traits.nerve >= 0.9 && raw >= COOL_FROM ? 'cool' : 'calm', spread: 1 + WORST * felt, onDouble: traits.doublePressure > 0 ? 1 + DOUBLE * felt : 1 };
  if (traits.temper === 'bloom') return { felt, mood: raw >= 0.2 ? 'lit' : 'calm', spread: 1 - BEST * Math.min(raw / 0.5, 1), onDouble: 1 };
  if (traits.temper !== 'rage') return plain;
  if ((state.pulse?.slips?.[seat] ?? 0) >= CRACKS_AFTER) return { felt: raw, mood: 'cracked', spread: 1 + WORST * raw, onDouble: 1 };
  const hurt = ANGERS.includes(state.pulse?.why[seat] ?? '') ? Math.min((state.pulse?.swing[seat] ?? 0) / 20, 1) : 0;
  return hurt > 0 ? { felt: Math.max(felt, 0.6 * raw), mood: 'angry', spread: 1 - BEST * hurt, onDouble: 1 } : plain;
};

/** Wer aufblüht, spürt viel, wirft aber besser. Auf der Karte zählt, was dabei herauskommt. */
const BLOOM_LEVEL = 4;

/** Eins bis fünf, für die Karte vor dem Match. */
export const nerveLevel = (id: string): number => {
  const traits = traitsOf(id);
  return traits?.temper === 'bloom' ? BLOOM_LEVEL : 1 + Math.round(4 * (traits?.nerve ?? 0.5));
};
