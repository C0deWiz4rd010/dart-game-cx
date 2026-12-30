import type { Text } from '../../i18n/lang';
import type { extrasDe } from './extras.de';
import { fieldById } from '../../game/rules/board';
import { goalsEn } from './goals.en';
import type { ExtraNews } from '../../game/extras/keeper';
import { fieldName, one } from '../strings.en';
import { careerEn } from './career.en';

/** Je Auftrag: worum es geht und was der Gast dazu sagt. */
const errands: Record<string, readonly [string, string]> = {
  fuenfzigsieben: ['Score exactly 57 in one visit', 'Throw me a 57. That’s how old I was when I still had it.'],
  fruehstueck: ['Score exactly 26 in one visit', 'Bed and breakfast, two and six in my day. A 26, please.'],
  jahrgang: ['Hit the 19 six times', 'Everyone’s after the 20. The 19’s a lovely number an’ all.'],
  dreierlei: ['Hit three different numbers in a visit, three times', 'Same spot every time is so boring!'],
  vollekraft: ['Hit four trebles', 'Show me four trebles, quick, quick!'],
  nachbarn: ['Hit 20, 1 and 5 in one visit', 'Happens to me all the time. Can you do it on purpose?'],
  stammplatz: ['Hit the 20 twelve times', 'That 20 needs breaking in again, good and proper.'],
  zapfhahn: ['Hit the bull three times', 'Bang in the middle, like pulling a pint.'],
  feierabend: ['Win two matches', 'Two wins and this place’ll be buzzing till closing.'],
  feuchte: ['Hit five doubles', 'Doubles give me sweaty palms. You have a go.'],
  hammer: ['Score 80 or more twice', 'I want to hear it crash!'],
  amboss: ['Hit the same number with all three darts', 'Same spot, over and over. That’s forging.'],
  primzahl: ['Score a prime number of 41 or more', 'A prime number, please. At least 41. Thank you.'],
  gerade: ['Hit only even numbers in two visits', 'Odd numbers upset my records.'],
  sauber: ['Finish two legs on a double', 'Finish cleanly. Anything else is luck.'],
  dreistellig: ['Score 100 or more', 'I don’t get off my stool for less than a hundred.'],
  buehnenreif: ['Hit the red bull once', 'One bull, one round of applause. That’s showbiz.'],
  glitzer: ['Hit treble 20 three times', 'The glittery one at the top. Three times.'],
  blinken: ['Hit a treble or the red bull five times', 'Make the lamps flash, that’s what I bought them for.'],
  kassensturz: ['Score exactly 60 in one visit', 'The kitty’s 60 short. Throw it in for me.'],
  hausrekord: ['Win two matches on the machine', 'Two wins on the machine. Then I’ll believe you.'],
  muenzklang: ['Play three games in the arcade', 'The machines are bored. Give them three games.'],
  krachmacher: ['Score 5,000 points on Cookie Heist', '5,000 on Cookie Heist! The cat’s not even that fast.'],
  bauplan: ['Score 5,000 points on Block Drop', 'Block Drop, 5,000 points. Gaps are a sign of disorder.'],
  vollgas: ['Score 8,000 points on Turbo 3000', '8,000 on Turbo 3000. And wave as you pass me.'],
  nahkampf: ['Score 6,000 points on Fist King', 'Fist King. 6,000. Not with your head.']
};

const tiers = ['', 'Bronze', 'Silver', 'Gold'] as const;

/** Was zu tun ist, je Aufgabe des Automaten der Woche. */
const weekly: Record<string, string> = {
  countup: 'Eight rounds, every point counts.',
  shanghai: 'Seven rounds, each on its own number.',
  split: 'Hit the target or your score is halved.',
  highscore: 'A few rounds, as many points as you can.',
  runner: 'The target moves. Throw ahead of it.',
  memory: 'Remember the lights and throw them back.',
  jackpot: 'Bank it or push your luck?',
  lucky: 'A different rule every round.'
};

export const extrasEn: Text<typeof extrasDe> = {
  errands: {
    title: 'Errands',
    /** Über der Zettelwand, wenn auch das Tagesziel dort klebt. */
    board: 'Daily goal and errands',
    done: 'Errand done!',
    /** Beschriftung des Zettels im Match. */
    slip: (n: number): string => (n === 1 ? 'Your errand, tap to read' : `Your ${n} errands, tap to read`),
    offer: 'Take it on',
    full: (limit: number): string => `${limit > 3 ? 'Four' : 'Three'} errands are plenty. Finish one first.`,
    swap: 'Swap',
    open: (text: string, n: number, target: number): string => `Your errand: ${text}${target > 1 ? ` (${n} of ${target})` : ''}`,
    back: 'Hand it back',
    textOf: (id: string): string => errands[id]?.[0] ?? '',
    saysOf: (id: string): string => errands[id]?.[1] ?? '',
    from: (name: string): string => `For ${name}`,
    progress: (n: number, target: number): string => `${n} of ${target}`,
    none: 'The regulars in the pub and the arcade have errands for you.'
  },
  ghost: {
    title: 'Ghost duel',
    text: 'Your best go steps up again, throw for throw.',
    seat: 'Your ghost',
    motto: 'Knows your every throw',
    none: 'Play a leg to the end and your ghost will be waiting here.',
    darts: (n: number): string => one(n, 'dart', 'darts'),
    points: (n: number): string => one(n, 'point', 'points'),
    go: (name: string): string => `Ghost duel: ${name}`,
    mirror: 'Take on your reflection',
    again: 'Face the ghost again'
  },
  weekly: {
    title: 'Machine of the week',
    week: (week: string): string => `Wk\u00a0${Number(week.slice(-2))}`,
    tile: (name: string, best: number): string => `${name}: ${best}`,
    textOf: (id: string): string => weekly[id] ?? '',
    goals: (goals: readonly number[]): string => goals.map((goal, i) => `${tiers[i + 1]} from ${goal}`).join(', '),
    again: 'One more try',
    result: (score: number, best: number): string => `Machine of the week: ${one(score, 'point', 'points')}${score < best ? `, best ${best}` : ''}`,
    reached: (tier: number, coins: number): string => `${tiers[tier]} reached: +${careerEn.coins(coins)}`
  },
  best: {
    button: 'Throw of the day',
    watch: (field: string): string => `Throw of the day: ${fieldName(fieldById(field))}`
  },
  code: {
    title: 'Player buttons',
    key: (n: number): string => `Button ${n}`,
    found: 'Pixel look unlocked!',
    on: 'Turn on pixel look',
    off: 'Turn off pixel look'
  },
  /** Zeilen auf der Ergebniskarte und als Meldung. */
  news: (news: ExtraNews): string[] => {
    if (news.t === 'errand') return [`Errand done: ${errands[news.done.errand.id]?.[0]}, +${careerEn.coins(news.done.coins)}`];
    if (news.t === 'goal') return [goalsEn.line(news.news)];
    const { score, weekly: { best }, tier, coins } = news.result;
    return [extrasEn.weekly.result(score, best), ...(tier > 0 ? [extrasEn.weekly.reached(tier, coins)] : [])];
  }
};
