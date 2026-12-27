import { dartSetById } from '../../src/game/darts/catalogue';
import { STYLE_IDS } from '../../src/game/rpg/style';
import type { AssistId } from '../../src/game/throw/assist';
import { best, fullBody, grown } from './measureGrowth';
import { HUMANS, NO_BODY, measureSet, sparkCount } from './measureSets';

const percent = (value: number): string => `${value >= 0 ? '+' : ''}${(100 * value).toFixed(1)}`;

/** Wirkung jedes Stils allein, sofort benutzt und fürs Doppel gespart, dazu Kniffe je Leg. Am Ende alles zusammen. */
export const runStyles = (legs: number, assist: AssistId, setId = 'stammgast'): void => {
  const { stats } = dartSetById(setId);
  const top = Object.fromEntries(HUMANS.map((player) => [player.id, best(player, assist, Math.round(legs / 3), 20261227, setId)]));
  for (const style of STYLE_IDS) {
    const cells = HUMANS.map((player) => {
      const seed = 20261228;
      const plain = measureSet(stats, player, assist, legs, seed);
      const [now, finish] = (['now', 'finish'] as const).map((use) => {
        Object.assign(sparkCount, { used: 0, legs: 0 });
        return { gain: measureSet(stats, player, assist, legs, seed, { ...NO_BODY, style, use }) / plain - 1, use, each: sparkCount.used / sparkCount.legs };
      });
      const { polish, trait } = top[player.id];
      const all = measureSet(grown(setId, 1, polish), player, assist, legs, seed, { ...fullBody(trait), style, use: now.gain > finish.gain ? 'now' : 'finish' }) / plain - 1;
      return `${player.id} ${percent(now.gain)} (${now.each.toFixed(1)}) | ${percent(finish.gain)} (${finish.each.toFixed(1)}) | alles ${percent(all)}`;
    });
    console.log(`${assist}/${style}`.padEnd(18), cells.map((cell) => cell.padEnd(48)).join(''));
  }
};
