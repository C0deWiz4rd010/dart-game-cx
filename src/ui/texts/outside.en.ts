import type { Text } from '../../i18n/lang';
import type { outsideDe } from './outside.de';
import type { Outside, Weather } from '../../game/bar/outside';

const HOUR = ['Die Sonne geht hinter dem Kirchturm unter.', 'Blaue Stunde. Drüben gehen die Lichter an.', 'Draußen ist es dunkel.'] as const;
const WEATHER: Record<Weather, string> = {
  klar: 'Der Himmel ist klar.',
  nebel: 'Der Nebel hängt zwischen den Häusern.',
  regen: 'Es regnet. Die Straße glänzt.',
  schnee: 'Es schneit. Auf dem Sims liegt schon eine Handbreit.'
};
const POSTERS = ['An der Säule klebt: „Dart-Abend, jeden Freitag“.', 'An der Säule klebt das Plakat der Kneipenliga.', 'An der Säule wirbt ein Plakat für die Stadtmeisterschaft.', 'An der Säule prangt die Krone. Das Turnier im Kronenpalast.'] as const;

export const outsideEn: Text<typeof outsideDe> = {
  view: ({ dusk, weather, poster, fireworks }: Outside, full: boolean): string =>
    [fireworks ? 'Feuerwerk über den Dächern!' : HOUR[Math.round(dusk)], full && !fireworks ? 'Vollmond. Da fliegt doch was?' : WEATHER[weather], POSTERS[poster]].join(' '),
  breathe: 'Scheibe anhauchen',
  drawn: ['Ein Herz. Es läuft schon herunter.', 'Ein Gesicht. Es grinst zurück.', 'Eine Dartscheibe. Fast rund.']
};
