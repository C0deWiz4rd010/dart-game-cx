import { botBanks, planBotDart } from '../../src/game/ai/botPlanner';
import { botSeat, engineFor, matchConfig } from '../../src/game/flow/matchSetup';
import { createMatch, skipToHuman, type FlowDeps } from '../../src/game/flow/matchFlow';
import { WEEKLY } from '../../src/game/extras/weekly';

/** Was schwache, mittlere und starke Spieler allein in den Aufgaben des Automaten der Woche schaffen. */
export const run = (count: number): void => {
  const bots: [string, string, number][] = [['Heinz', 'heinz', 0], ['Bruno', 'bruno', 0], ['Lotte', 'lotte', 0]];
  for (const { id, format, goals } of WEEKLY) {
    const engine = engineFor(format.mode);
    const deps: FlowDeps = { engine, planBotDart, botBanks };
    const cells = bots.map(([name, rival, offset]) => {
      const scores = Array.from({ length: count }, (_, i) => {
        const end = skipToHuman(createMatch(matchConfig(format, [botSeat(name, rival, offset)], 7919 * (i + 1)), deps), deps).state;
        return engine.score?.(end.mode, 0) ?? 0;
      }).sort((a, b) => a - b);
      return `${name} ${[0.2, 0.5, 0.8].map((q) => scores[Math.floor(q * count)]).join('/')}`;
    });
    console.log(id.padEnd(10), goals.join('/').padEnd(14), cells.join('   '));
  }
};
