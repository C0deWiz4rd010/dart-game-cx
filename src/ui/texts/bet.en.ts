import type { Text } from '../../i18n/lang';
import type { betDe } from './bet.de';
import type { Bet } from '../../game/extras/bet';
import { fieldById } from '../../game/rules/board';

const doubleOf = (id: string): string => (id === 'D25' ? 'dem Bull' : `Doppel ${fieldById(id).segment}`);

/** Checkout-Wette mitten im Match. */
export const betEn: Text<typeof betDe> = {
  kicker: 'Wette am Tresen',
  /** So fordert jeder heraus. */
  dares: {
    heinz: 'Hör mal, das schaffst du nie. Oder etwa doch?',
    mia: 'Wetten, du traust dich nicht?',
    kalle: 'Ich leg was drauf. Aber nur, wenn es genau so klappt.',
    bruno: 'Da zittert doch jeder. Beweis mir das Gegenteil!',
    lotte: 'Kleines Spielchen? Der Einsatz geht auf mich.'
  } as Record<string, string>,
  /** Was die Wettenden vom Rand aus dazu sagen. */
  says: {
    taken: { heinz: 'Abgemacht! Ich setz mich mal hin.', mia: 'Deal! Ich guck ganz genau hin.', kalle: 'Abgemacht. Steht auf dem Deckel.', bruno: 'Gilt! Ich hol mir ein Popcorn.', lotte: 'Der Einsatz liegt. Viel Glück!' },
    near: { heinz: 'Jetzt gilt es! Ruhig bleiben.', mia: 'Oh oh. Das ist die Chance!', kalle: 'Da ist es. Ganz in Ruhe.', bruno: 'Nicht zittern! Bloß nicht zittern!', lotte: 'Jetzt oder nie!' },
    lost: { heinz: 'Hab ich doch gesagt. Kopf hoch!', mia: 'Ha! Nächstes Mal vielleicht.', kalle: 'Schade. Kostet dich ja nichts.', bruno: 'Ich hätte auch danebengeworfen.', lotte: 'Knapp. Versuch es morgen wieder!' },
    won: { heinz: 'Donnerwetter! Hier, verdient.', mia: 'Waaas? Na gut, nimm!', kalle: 'Respekt. Versprochen ist versprochen.', bruno: 'Das glaubt mir wieder keiner!', lotte: 'Und wir haben einen Gewinn!' }
  } as Record<'taken' | 'near' | 'lost' | 'won', Record<string, string>>,
  /** Kurz auf dem Schild am Rand. */
  goal: ({ field, rest }: Pick<Bet, 'field' | 'rest'>): string => (field ? (field === 'D25' ? 'Bull' : field) : String(rest)),
  spoken: (name: string, task: string, prize: string) => `Wette mit ${name}: ${task}. Preis: ${prize}`,
  task: ({ field, rest }: Pick<Bet, 'field' | 'rest'>): string => (field ? `Beende dieses Leg mit ${doubleOf(field)}` : `Mach deine ${rest} in dieser Aufnahme aus`),
  prize: 'Dein Preis',
  free: 'Klappt es nicht, kostet dich das nichts.',
  take: 'Abgemacht!',
  leave: 'Lieber nicht',
  from: (name: string) => `Wette mit ${name}`,
  won: 'Wette gewonnen!',
  band: (won: number, all: number) => `Geschenk nach ${all} gewonnenen Wetten, bisher ${won}`,
  bandComing: (name: string, won: number, all: number) => `${name}: gibt es nach ${all} gewonnenen Wetten im Match, bisher ${won}`
} as const;
