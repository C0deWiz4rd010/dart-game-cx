import type { Division, SeasonEnd, Twist } from '../../game/career/season';
import type { FameRank } from '../../game/rpg/fame';

const divisions = ['Kreisliga', 'Bezirksliga', 'Oberliga'] as const;
const ranks = ['Stammkraft', 'Lokalgröße', 'Publikumsliebling', 'Stadtgespräch', 'Ehrenmitglied', 'Kneipenlegende', 'Unvergessen'] as const;
const rims = { bronze: 'Bronzener Rand', silber: 'Silberner Rand', gold: 'Goldener Rand', neon: 'Leuchtender Rand' } as const;

/** Texte zur Kneipenliga und zum Ruhm. */
export const seasonDe = {
  title: 'Kneipenliga',
  divisions: divisions as Readonly<Record<Division, string>>,
  twists: {
    finale: ['Finale furioso', 'Der letzte Spieltag zählt doppelt.'],
    doppelIn: ['Doppel-In', 'Jedes Leg beginnt erst mit einem Doppel.'],
    automat: ['Am Automaten', 'Alle Spiele laufen in der Spielhalle.'],
    blitz: ['Blitzsaison', 'Ein einziges Leg entscheidet.'],
    fair: ['Gleiche Bedingungen', 'Training, Schliff, Teile und Talente ruhen.'],
    lang: ['Langer Abend', 'Drei Legs zum Sieg.']
  } as Record<Twist, readonly [name: string, text: string]>,
  /** Kurz auf dem Wimpel. */
  flag: (n: number) => `${n}.`,
  season: (no: number) => `Saison ${no + 1}`,
  day: (day: number) => `Spieltag ${day + 1}`,
  dayOf: (day: number, all: number) => `Spieltag ${day + 1} von ${all}`,
  next: (day: number, name: string) => `Spieltag ${day + 1}: ${name}`,
  against: (name: string) => `Kneipenliga gegen ${name}`,
  start: 'Saison beginnen',
  again: 'Neue Saison',
  coming: (division: Division, twist: Twist) => `Als Nächstes: ${divisions[division]}, ${seasonDe.twists[twist][0]}. ${seasonDe.twists[twist][1]}`,
  intro: 'Acht Leute, sieben Spieltage, jeder gegen jeden. Die ersten zwei steigen auf, absteigen kann niemand.',
  locked: (level: number) => `Öffnet nach deinem ersten Turnier oder ab Stufe ${level}.`,
  finalDay: 'Dieser Spieltag zählt doppelt.',
  you: 'Du',
  head: ['Platz', 'Name', 'Spiele', 'Legs', 'Punkte'] as const,
  short: ['', '', 'Sp', 'Legs', 'Pkt'] as const,
  diff: (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0'),
  results: (day: number) => `Ergebnisse vom ${day + 1}. Spieltag`,
  score: (own: number, other: number) => `${own}:${other}`,
  place: (place: number) => `Platz ${place}`,
  standing: (place: number, division: Division) => `Platz ${place} in der ${divisions[division]}`,
  marks: { up: 'Aufstiegsplatz' },
  discard: { title: 'Ligaspiel aufgeben?', text: 'Der Spieltag zählt als Niederlage. Lass es sonst einfach liegen, du kannst jederzeit weiterspielen.', confirm: 'Aufgeben', cancel: 'Später weiter' },
  end: {
    kicker: 'Siegerehrung',
    title: ({ place, division }: SeasonEnd) => (place === 1 ? `Meister der ${divisions[division]}!` : `Platz ${place} in der ${divisions[division]}`),
    up: (division: Division) => `Aufstieg in die ${divisions[division]}`,
    stay: (division: Division) => `Du bleibst in der ${divisions[division]}. Absteigen kann hier niemand.`,
    pennant: 'Dein Wimpel hängt jetzt in der Kneipe.',
    coins: (coins: string) => `Preisgeld: ${coins}`,
    fame: (n: number) => `+${n} Ruhm`
  },
  fame: {
    title: 'Ruhm',
    of: (n: number) => `${n} Ruhm`,
    name: (rank: number) => (rank <= 0 ? '' : rank <= ranks.length ? ranks[rank - 1] : `${ranks[ranks.length - 1]} mit ${rank - ranks.length === 1 ? 'einem Stern' : `${rank - ranks.length} Sternen`}`),
    kicker: 'Dein Ruf wächst',
    reward: ({ rim, glow }: FameRank, glowName: (id: string) => string) => (rim ? `${rims[rim]} um deine Stufe` : glow ? `Leuchtfarbe ${glowName(glow)}` : ''),
    star: 'Ein weiterer Stern neben deinem Namen',
    next: (left: number, name: string) => `Noch ${left} bis „${name}“`,
    text: 'Ruhm bringt die Liga, nach Stufe 30 auch jede Erfahrung. Er ändert nur dein Aussehen.'
  },
  pennants: (titles: readonly number[]) => titles.flatMap((n, i) => (n > 0 ? [`${n === 1 ? '' : `${n}-mal `}Meister der ${divisions[i as Division]}`] : [])).join(', ')
};
