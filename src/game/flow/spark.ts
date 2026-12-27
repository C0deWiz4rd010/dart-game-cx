import { boardOf } from '../rules/board';
import { sparkAfter, sparkUsed, newSpark, type Spark, type SparkDart, type StyleId } from '../rpg/style';
import { meantPoint } from '../throw/resolveThrow';
import type { SettledThrow } from '../throw/settleLanding';
import type { MatchConfig, MatchState } from './matchFlow';
import { planField } from './rest';

/** Übungen messen eine einzelne Fertigkeit, dort stört ein Kniff. */
export const firstSpark = ({ format, seats }: Pick<MatchConfig, 'format' | 'seats'>): Spark | undefined => (format.mode !== 'drill' && seats.some(({ gear }) => gear?.style) ? newSpark() : undefined);

/** Stil dessen, der gerade wirft. Im Stechen zählt nur die eigene Hand. */
export const styleAt = ({ spark, seats, seat, playoff }: MatchState): StyleId | null => (spark && !playoff ? (seats[seat].gear?.style ?? null) : null);

const dartOf = (state: MatchState, { aim, settled, breakdown }: SettledThrow): SparkDart => {
  const left = breakdown?.leftMm ?? breakdown?.swayMm;
  return {
    aimed: boardOf(state.format).fieldAt(meantPoint(aim, breakdown)),
    hit: settled.kind === 'stuck' && settled.field.ring !== 'miss' ? settled.field : null,
    plan: planField(state),
    leftMm: left ? Math.hypot(left.x, left.y) : Infinity,
    onTime: breakdown?.timing.untimed ? null : breakdown?.timing.effectiveMs === 0
  };
};

/** `state` ist der Stand vor der Wertung, dort steht noch der Rest, auf den geworfen wurde. */
export const sparkStep = (state: MatchState, settled: SettledThrow): { spark: Spark; used: 'hit' | 'miss' | null; style: StyleId } | null => {
  const style = styleAt(state);
  if (!style || !state.spark) return null;
  const dart = dartOf(state, settled);
  return { style, used: sparkUsed(style, state.spark, dart), spark: sparkAfter(style, state.spark, dart) };
};
