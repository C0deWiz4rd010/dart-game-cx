import type { Text } from '../../i18n/lang';
import type { storyDe } from './story.de';
import type { StoryLine, StoryVisit } from '../../game/flow/matchStory';
import { fieldById } from '../../game/rules/board';
import { fieldName } from '../strings.en';

/** Matchkurve auf dem Kneipenzettel. */
export const storyEn: Text<typeof storyDe> = {
  chart: (start: number) => `Match chart: scores from ${start} down to zero`,
  pick: 'Pick a visit',
  leg: (n: number) => `Leg ${n}`,
  hint: 'Tap the chart to see each visit',
  marks: { bust: 'bust', chance: 'finish missed' },
  line: (line: StoryLine, names: readonly string[]): string => {
    switch (line.kind) {
      case 'legs':
        return `Turned it round from ${line.own}–${line.other} in legs`;
      case 'turn':
        return line.score > 0 ? `Turning point: visit ${line.no}, scoring ${line.score}` : `The turning point came in visit ${line.no}`;
      case 'late':
        return 'Behind until the last visit, then checked out';
      case 'chances':
        return `${names[line.seat]}: ${line.count === 1 ? '1 dart' : `${line.count} darts`} missed at the finish`;
      case 'close':
        return `Close one! Just ${line.rest === 1 ? '1 point' : `${line.rest} points`} short at the end`;
      case 'ahead':
        return 'In front from the first visit to the last';
      case 'top':
        return `Best visit: ${line.score} in visit ${line.no}${names.length > 1 ? ` (${names[line.seat]})` : ''}`;
    }
  },
  visit: ({ no, darts, score, rest, bust, chances }: StoryVisit, name: string, leg: number | null): string => {
    const where = [name, leg === null ? '' : `Leg ${leg}`, `visit ${no}`].filter(Boolean).join(', ');
    const fields = darts.map((id) => (id === 'MISS' ? 'miss' : fieldName(fieldById(id)))).join(', ');
    const points = score === 1 ? '1 point' : `${score} points`;
    const end = bust ? `bust, still ${rest} left` : rest === 0 ? `${points}, leg won` : `${points}, ${rest} left`;
    const missed = !bust && chances > 0 ? `. ${chances === 1 ? '1 dart' : `${chances} darts`} missed at the finish` : '';
    return `${where}: ${fields}. ${end}${missed}`;
  }
};
