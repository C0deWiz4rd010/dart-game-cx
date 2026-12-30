import type { Text } from '../../i18n/lang';
import type { sponsorsDe } from './sponsors.de';
import type { BrandId } from '../../game/bar/sponsors';

/** Erfundene Marken und Werbung in der Spielwelt. */
export const sponsorsEn: Text<typeof sponsorsDe> = {
  brands: {
    post: { name: 'Swift Arrow', trade: 'Parcels', slogan: ['Gets there.', 'Usually in the 5.'], small: 'We only deliver up to 170' },
    pudding: { name: 'King Wobble', trade: 'Jelly', slogan: ['Shakes like you', 'on a double.'], small: 'No Dutch courage' },
    bett: { name: 'Snorewell', trade: 'Beds', slogan: ['Three in a bed?', 'Plenty of room.'], small: 'Singles welcome too' },
    chips: { name: 'Crunchley’s', trade: 'Extra loud', slogan: ['Louder than', 'any 180.'], small: 'Do not open mid-throw' },
    schirm: { name: 'Nearmiss', trade: 'Insurance', slogan: ['We pay when', 'the wall loses.'], small: 'Except Mondays' }
  } satisfies Record<BrandId, { name: string; trade: string; slogan: readonly [string, string]; small: string }>,
  /** Der grüne Platz um die Scheibe, je Runde ein Satz, der letzte gehört dem Finale. */
  ring: {
    halle: ['Your advert here', 'This space is still going', 'Sold! To Charlie’s nan'],
    palast: ['Your advert here', 'Royally dear, hence still free', 'Last chance! Charlie’s haggling', 'Sold! To Charlie’s nan'],
    zelt: ['Your advert here', 'Today only: adverts at beer prices', 'This space is still sober']
  },
  /** Ohne Turnier spricht das Haus. `name` steht unten, `sides` links und rechts, sichtbar nur am breiten Bildschirm. */
  house: {
    kneipe: {
      name: 'The Arrow',
      sides: ['Keep calm', 'No slate'],
      lines: ['Don’t go blaming the wall', 'Aim first, excuses after', 'Near miss buys the round', 'The 20’s at the top. Still.', 'Charlie saw the whole thing', 'Old Wally got chucked out of here', 'Hit it and you’re right']
    },
    halle: { name: 'Town Hall', sides: ['Smile, please', 'We’re rolling'], lines: ['Hush, please. Nerves at work', 'Cheering starts at 180', 'The stage won’t bite'] },
    palast: { name: 'Crown Palace', sides: ['Posture, please', 'Crowns straight'], lines: ['Here every dart takes a bow', 'Even kings hit the 1', 'Kindly aim majestically'] },
    hafen: { name: 'The Salty Ghost', sides: ['Port', 'Starboard'], lines: ['Man over board!', 'Hold on first, then throw', 'Swaying is just aiming differently', 'Wet darts fly too'] }
  },
  presents: (name: string): string => `Presented by ${name}`,
  ad: 'Advert'
};
