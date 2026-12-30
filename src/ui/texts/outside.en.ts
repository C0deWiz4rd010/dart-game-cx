import type { Text } from '../../i18n/lang';
import type { outsideDe } from './outside.de';
import type { Outside, Weather } from '../../game/bar/outside';

const HOUR = ['The sun’s sinking behind the church tower.', 'Dusk. Lights are coming on across the way.', 'It’s dark out.'] as const;
const WEATHER: Record<Weather, string> = {
  klar: 'The sky’s clear.',
  nebel: 'Fog’s hanging between the houses.',
  regen: 'It’s raining. The street’s all shiny.',
  schnee: 'It’s snowing. There’s a good inch on the sill already.'
};
const POSTERS = ['A poster on the pillar says ‘Darts night, every Friday’.', 'There’s a Pub League poster on the pillar.', 'A poster on the pillar plugs the Town Championship.', 'The crown’s all over the pillar. Crown Palace tournament.'] as const;

export const outsideEn: Text<typeof outsideDe> = {
  view: ({ dusk, weather, poster, fireworks }: Outside, full: boolean): string =>
    [fireworks ? 'Fireworks over the rooftops!' : HOUR[Math.round(dusk)], full && !fireworks ? 'Full moon. Is that something flying?' : WEATHER[weather], POSTERS[poster]].join(' '),
  breathe: 'Breathe on glass',
  drawn: ['A heart. It’s already dripping.', 'A face. It grins back.', 'A dartboard. Nearly round.']
};
