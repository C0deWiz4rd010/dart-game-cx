import type { Text } from '../../i18n/lang';
import type { sponsorsDe } from './sponsors.de';
import type { BrandId } from '../../game/bar/sponsors';

/** Erfundene Marken und Werbung in der Spielwelt. */
export const sponsorsEn: Text<typeof sponsorsDe> = {
  brands: {
    post: { name: 'Pfeilschnell', trade: 'Paketdienst', slogan: ['Kommt an.', 'Meistens in der 5.'], small: 'Zustellung nur bis 170' },
    pudding: { name: 'Wackelkönig', trade: 'Götterspeise', slogan: ['Zittert wie du', 'vorm Doppel.'], small: 'Ohne Zielwasser' },
    bett: { name: 'Schnarchwerk', trade: 'Matratzen', slogan: ['Drei im Bett?', 'Platz genug.'], small: 'Auch für Einzelspieler' },
    chips: { name: 'Kracher-Chips', trade: 'Extra laut', slogan: ['Lauter als', 'jede 180.'], small: 'Bitte nicht beim Wurf öffnen' },
    schirm: { name: 'Daneben', trade: 'Versicherung', slogan: ['Wir zahlen, wenn', 'die Wand verliert.'], small: 'Außer montags' }
  } satisfies Record<BrandId, { name: string; trade: string; slogan: readonly [string, string]; small: string }>,
  /** Der grüne Platz um die Scheibe, je Runde ein Satz, der letzte gehört dem Finale. */
  ring: {
    halle: ['Hier könnte Ihre Werbung stehen', 'Hier ist immer noch frei', 'Verkauft! An Kalles Oma'],
    palast: ['Hier könnte Ihre Werbung stehen', 'Königlich teuer, daher noch frei', 'Letzte Chance! Kalle verhandelt', 'Verkauft! An Kalles Oma'],
    zelt: ['Hier könnte Ihre Werbung stehen', 'Nur heute: Werbung zum Bierpreis', 'Dieser Platz ist noch nüchtern']
  },
  /** Ohne Turnier spricht das Haus. `name` steht unten, `sides` links und rechts, sichtbar nur am breiten Bildschirm. */
  house: {
    kneipe: {
      name: 'Zum Pfeil',
      sides: ['Ruhig Blut', 'Kein Anschreiben'],
      lines: ['Die Wand kann nichts dafür', 'Erst zielen, dann Ausreden', 'Knapp daneben zahlt die Runde', 'Die 20 ist oben. Immer noch.', 'Kalle hat alles gesehen', 'Hier flog schon Opa Willi raus', 'Wer trifft, hat recht']
    },
    halle: { name: 'Stadthalle', sides: ['Bitte lächeln', 'Kamera läuft'], lines: ['Ruhe bitte, hier wird gezittert', 'Jubel ab 180 Punkten', 'Die Bühne beißt nicht'] },
    palast: { name: 'Kronenpalast', sides: ['Haltung bitte', 'Krone richten'], lines: ['Hier verneigt sich jeder Dart', 'Auch Könige treffen die 1', 'Bitte majestätisch zielen'] },
    hafen: { name: 'Zum Klabauter', sides: ['Backbord', 'Steuerbord'], lines: ['Mann über Board!', 'Erst festhalten, dann werfen', 'Wer schwankt, zielt nur anders', 'Nasse Darts fliegen auch'] }
  },
  presents: (name: string): string => `Präsentiert von ${name}`,
  ad: 'Anzeige'
};
