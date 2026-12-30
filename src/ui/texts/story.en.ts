import type { Text } from '../../i18n/lang';
import type { storyDe } from './story.de';
import type { StoryLine, StoryVisit } from '../../game/flow/matchStory';
import { fieldById } from '../../game/rules/board';
import { fieldName } from '../strings.en';

/** Matchkurve auf dem Kneipenzettel. */
export const storyEn: Text<typeof storyDe> = {
  chart: (start: number) => `Matchkurve: Reste von ${start} bis null`,
  pick: 'Aufnahme auswählen',
  leg: (n: number) => `Leg ${n}`,
  hint: 'Tipp auf die Kurve für einzelne Aufnahmen',
  marks: { bust: 'überworfen', chance: 'Finish vergeben' },
  line: (line: StoryLine, names: readonly string[]): string => {
    switch (line.kind) {
      case 'legs':
        return `Nach ${line.own}:${line.other} Legs noch gedreht`;
      case 'turn':
        return line.score > 0 ? `Die Wende: Aufnahme ${line.no} mit ${line.score} Punkten` : `Die Wende kam in Aufnahme ${line.no}`;
      case 'late':
        return 'Bis zur letzten Aufnahme hinten, dann ausgemacht';
      case 'chances':
        return `${names[line.seat]}: ${line.count} Darts aufs Finish vergeben`;
      case 'close':
        return `Knapp! Am Ende fehlten nur ${line.rest} Punkte`;
      case 'ahead':
        return 'Vorn von der ersten bis zur letzten Aufnahme';
      case 'top':
        return `Stärkste Aufnahme: ${line.score} in Aufnahme ${line.no}${names.length > 1 ? ` (${names[line.seat]})` : ''}`;
    }
  },
  visit: ({ no, darts, score, rest, bust, chances }: StoryVisit, name: string, leg: number | null): string => {
    const where = [name, leg === null ? '' : `Leg ${leg}`, `Aufnahme ${no}`].filter(Boolean).join(', ');
    const fields = darts.map((id) => (id === 'MISS' ? 'daneben' : fieldName(fieldById(id)))).join(', ');
    const end = bust ? `überworfen, Rest bleibt ${rest}` : rest === 0 ? `${score} Punkte, Leg gewonnen` : `${score} Punkte, Rest ${rest}`;
    const missed = !bust && chances > 0 ? `. ${chances === 1 ? 'Ein Dart' : `${chances} Darts`} aufs Finish vergeben` : '';
    return `${where}: ${fields}. ${end}${missed}`;
  }
};
