import { planBotDart } from '../../src/game/ai/botPlanner';
import { PRACTICES, practiceOf, type Practice } from '../../src/game/ai/practice';
import { RIVALS } from '../../src/game/ai/roster';
import { createMatch, skipToHuman, type FlowDeps } from '../../src/game/flow/matchFlow';
import { botSeat, engineFor, matchConfig, x01Format } from '../../src/game/flow/matchSetup';
import { hashInts } from '../../src/game/rules/rng';

const DEPS: FlowDeps = { engine: engineFor('x01'), planBotDart };

/** Die Figur mit Übung gegen sich selbst ohne. Beide Plätze beginnen gleich oft. */
const versusSelf = (id: string, practice: Practice | undefined, count: number): { won: number; gain: number } => {
  let [won, own, other, ownDarts, otherDarts] = [0, 0, 0, 0, 0];
  for (let i = 0; i < count; i += 1) {
    const seat = i % 2;
    const seats = [0, 1].map((n) => ({ ...botSeat(String(n), id), ...(n === seat && practice && { practice }) }));
    const { state } = skipToHuman(createMatch(matchConfig(x01Format(301, 'double', 2), seats, hashInts(20261227, i >> 1)), DEPS), DEPS);
    won += state.unitsWon[seat] > state.unitsWon[1 - seat] ? 1 : 0;
    own += state.stats[seat].points;
    ownDarts += state.stats[seat].darts;
    other += state.stats[1 - seat].points;
    otherDarts += state.stats[1 - seat].darts;
  }
  return { won: won / count, gain: (3 * own) / ownDarts - (3 * other) / otherDarts };
};

export const run = (count: number): void => {
  console.log(`Siegquote gegen sich selbst ohne Übung, ${count} Matches, 301 Doppel-Out bis 2 Legs. In Klammern: Punkte mehr je Aufnahme`);
  console.table(RIVALS.map(({ id, traits }) => {
    const heard = new Set([0, 1, 2].map((evening) => practiceOf(traits, evening)));
    return { id, ...Object.fromEntries(PRACTICES.map((practice) => {
      const { won, gain } = versusSelf(id, practice, count);
      return [practice, `${(won * 100).toFixed(1)} % (${gain >= 0 ? '+' : ''}${gain.toFixed(1)})${heard.has(practice) ? '' : ' –'}`];
    })) };
  }));
};
