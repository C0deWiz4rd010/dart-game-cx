import type { Text } from '../../i18n/lang';
import type { playerCardDe } from './playerCard.de';
const times = (n: number, single: string, many: string): string => (n === 1 ? single : `${n} ${many}`);

/** Spielerkarte im Match, ein Tipp auf ein Porträt öffnet sie. */
export const playerCardEn: Text<typeof playerCardDe> = {
  open: (name: string) => `Spielerkarte von ${name}`,
  close: 'Weiterspielen',
  level: (n: number) => `Spielerstufe ${n}`,
  strength: (n: number) => `Stärke ${n}`,
  match: 'In diesem Match',
  facts: { average: 'Schnitt', best: 'Beste Aufnahme', darts: 'Darts', busts: 'Überworfen', bounces: 'Abpraller' },
  visits: 'Letzte Aufnahmen',
  duel: (name: string) => `Du gegen ${name}`,
  record: (won: number, lost: number) => `${times(won, '1 Sieg', 'Siege')}, ${times(lost, '1 Niederlage', 'Niederlagen')}`,
  first: 'Euer erstes Duell',
  career: 'Insgesamt',
  careerFacts: { average: 'Schnitt', count180: '180er', finish: 'Höchstes Finish' },
  quirks: 'Eigenheiten',
  quirksOpen: 'Nach dem ersten Sieg weißt du mehr.',
  dart: 'Spielt mit',
  ownDart: 'Deine Pfeile',
  built: 'selbst gebaut',
  swap: 'Pfeile wechseln',
  swapText: 'Zwischen zwei Aufnahmen ist das erlaubt, genau wie bei den Profis.',
  swapLater: 'Du bist mitten in einer Aufnahme. Danach kannst du wechseln.',
  held: 'In der Hand',
  take: 'Nehmen',
  taken: (name: string) => `Du wirfst jetzt mit ${name}`
} as const;
