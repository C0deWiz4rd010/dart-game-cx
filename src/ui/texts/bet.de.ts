import type { Bet } from '../../game/extras/bet';
import { fieldById } from '../../game/rules/board';

const doubleOf = (id: string): string => (id === 'D25' ? 'dem Bull' : `Doppel ${fieldById(id).segment}`);

/** Checkout-Wette mitten im Match. */
export const betDe = {
  kicker: 'Wette am Tresen',
  /** So fordert jeder heraus. */
  dares: {
    heinz: 'Hör mal, das schaffst du nie. Oder etwa doch?',
    mia: 'Wetten, du traust dich nicht?',
    kalle: 'Ich leg was drauf. Aber nur, wenn es genau so klappt.',
    bruno: 'Da zittert doch jeder. Beweis mir das Gegenteil!',
    lotte: 'Kleines Spielchen? Der Einsatz geht auf mich.'
  } as Record<string, string>,
  task: ({ field, rest }: Pick<Bet, 'field' | 'rest'>): string => (field ? `Beende dieses Leg mit ${doubleOf(field)}` : `Mach deine ${rest} in dieser Aufnahme aus`),
  prize: 'Dein Preis',
  free: 'Klappt es nicht, kostet dich das nichts.',
  take: 'Abgemacht!',
  leave: 'Lieber nicht',
  from: (name: string) => `Wette mit ${name}`,
  won: 'Wette gewonnen!',
  lost: (name: string) => `${name} grinst. Wette verloren`,
  band: (won: number, all: number) => `Geschenk nach ${all} gewonnenen Wetten, bisher ${won}`,
  bandComing: (name: string, won: number, all: number) => `${name}: gibt es nach ${all} gewonnenen Wetten im Match, bisher ${won}`
} as const;
