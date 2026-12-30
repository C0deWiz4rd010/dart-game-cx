import type { Text } from '../../i18n/lang';
import type { extrasDe } from './extras.de';
import { fieldById } from '../../game/rules/board';
import { goalsEn } from './goals.en';
import type { ExtraNews } from '../../game/extras/keeper';
import { fieldName, one } from '../strings.en';
import { careerEn } from './career.en';

/** Je Auftrag: worum es geht und was der Gast dazu sagt. */
const errands: Record<string, readonly [string, string]> = {
  fuenfzigsieben: ['Wirf genau 57 in einer Aufnahme', 'Wirf für mich eine 57. So alt war ich, als es noch lief.'],
  fruehstueck: ['Wirf genau 26 in einer Aufnahme', 'Bett und Frühstück, früher zwei Schilling sechs. Eine 26, bitte.'],
  jahrgang: ['Triff sechsmal die 19', 'Alle wollen die 20. Die 19 ist auch ein schönes Feld.'],
  dreierlei: ['Wirf dreimal drei verschiedene Zahlen in einer Aufnahme', 'Immer dasselbe Feld ist doch langweilig!'],
  vollekraft: ['Triff vier Triple', 'Zeig mir vier Triple, schnell, schnell!'],
  nachbarn: ['Triff 20, 1 und 5 in einer Aufnahme', 'Mir passiert das ständig. Schaffst du es mit Absicht?'],
  stammplatz: ['Triff zwölfmal die 20', 'Die 20 muss mal wieder ordentlich eingeworfen werden.'],
  zapfhahn: ['Triff dreimal das Bull', 'Mitten rein, wie beim Zapfen.'],
  feierabend: ['Gewinne zwei Matches', 'Zwei Siege, dann ist hier Stimmung bis Feierabend.'],
  feuchte: ['Triff fünf Doppel', 'Ich krieg auf Doppel feuchte Hände. Mach du mal.'],
  hammer: ['Wirf zweimal mindestens 80', 'Ich will es krachen hören.'],
  amboss: ['Triff mit allen drei Darts dieselbe Zahl', 'Immer auf dieselbe Stelle. So schmiedet man.'],
  primzahl: ['Wirf eine Primzahl ab 41', 'Eine Primzahl, bitte. Mindestens 41. Danke.'],
  gerade: ['Wirf zweimal nur gerade Zahlen', 'Ungerade Zahlen stören mein Protokoll.'],
  sauber: ['Beende zwei Legs auf einem Doppel', 'Sauber beenden. Alles andere ist Zufall.'],
  dreistellig: ['Wirf mindestens 100', 'Unter hundert steh ich gar nicht auf.'],
  buehnenreif: ['Triff einmal das rote Bull', 'Einmal Mitte, einmal Applaus. So geht Bühne.'],
  glitzer: ['Triff dreimal die Triple 20', 'Das glitzernde Feld ganz oben. Dreimal.'],
  blinken: ['Triff fünfmal Triple oder rotes Bull', 'Lass die Lampen blinken, dafür hab ich sie gekauft.'],
  kassensturz: ['Wirf genau 60 in einer Aufnahme', 'In der Kasse fehlen 60. Wirf sie mir rein.'],
  hausrekord: ['Gewinne zwei Matches am Automaten', 'Zwei Siege am Automaten. Dann glaub ich dir.'],
  muenzklang: ['Spiel drei Partien in der Spielhalle', 'Die Geräte langweilen sich. Spiel mal drei Partien.'],
  krachmacher: ['Hol 5.000 Punkte bei Keksklau', '5.000 bei Keksklau! Die Katze ist gar nicht so schnell.'],
  bauplan: ['Hol 5.000 Punkte bei Blocksturz', 'Blocksturz, 5.000 Punkte. Lücken sind ein Zeichen von Unordnung.'],
  vollgas: ['Hol 8.000 Punkte bei Turbo 3000', '8.000 bei Turbo 3000. Und wink, wenn du an mir vorbeifährst.'],
  nahkampf: ['Hol 6.000 Punkte bei Faustkönig', 'Faustkönig. 6.000. Nicht mit dem Kopf.']
};

const tiers = ['', 'Bronze', 'Silber', 'Gold'] as const;

/** Was zu tun ist, je Aufgabe des Automaten der Woche. */
const weekly: Record<string, string> = {
  countup: 'Acht Runden, jeder Punkt zählt.',
  shanghai: 'Sieben Runden, jede auf ihre eigene Zahl.',
  split: 'Triff das Ziel, sonst halbiert sich alles.',
  highscore: 'Wenige Runden, so viele Punkte wie möglich.',
  runner: 'Das Zielfeld wandert. Halte vor.',
  memory: 'Merk dir die Lichter und wirf sie nach.',
  jackpot: 'Sichern oder weiter riskieren?',
  lucky: 'Jede Runde gilt eine andere Regel.'
};

export const extrasEn: Text<typeof extrasDe> = {
  errands: {
    title: 'Aufträge',
    /** Über der Zettelwand, wenn auch das Tagesziel dort klebt. */
    board: 'Tagesziel und Aufträge',
    done: 'Auftrag erledigt!',
    /** Beschriftung des Zettels im Match. */
    slip: (n: number): string => (n === 1 ? 'Dein Auftrag, antippen zum Lesen' : `Deine ${n} Aufträge, antippen zum Lesen`),
    offer: 'Auftrag annehmen',
    full: (limit: number): string => `${limit > 3 ? 'Vier' : 'Drei'} Aufträge sind genug. Erledige erst einen davon.`,
    swap: 'Tauschen',
    open: (text: string, n: number, target: number): string => `Dein Auftrag: ${text}${target > 1 ? ` (${n} von ${target})` : ''}`,
    back: 'Auftrag zurückgeben',
    textOf: (id: string): string => errands[id]?.[0] ?? '',
    saysOf: (id: string): string => errands[id]?.[1] ?? '',
    from: (name: string): string => `Für ${name}`,
    progress: (n: number, target: number): string => `${n} von ${target}`,
    none: 'In der Kneipe und in der Spielhalle haben die Gäste Aufträge für dich.'
  },
  ghost: {
    title: 'Geisterduell',
    text: 'Dein bester Durchgang tritt noch einmal an, Wurf für Wurf.',
    seat: 'Dein Geist',
    motto: 'Kennt jeden deiner Würfe',
    none: 'Spiel ein Leg zu Ende, dann wartet hier dein Geist.',
    darts: (n: number): string => one(n, 'Dart', 'Darts'),
    points: (n: number): string => one(n, 'Punkt', 'Punkte'),
    go: (name: string): string => `Geisterduell: ${name}`,
    mirror: 'Gegen dein Spiegelbild',
    again: 'Noch einmal gegen den Geist'
  },
  weekly: {
    title: 'Automat der Woche',
    week: (week: string): string => `KW\u00a0${Number(week.slice(-2))}`,
    tile: (name: string, best: number): string => `${name}: ${best}`,
    textOf: (id: string): string => weekly[id] ?? '',
    goals: (goals: readonly number[]): string => goals.map((goal, i) => `${tiers[i + 1]} ab ${goal}`).join(', '),
    again: 'Noch ein Versuch',
    result: (score: number, best: number): string => `Automat der Woche: ${one(score, 'Punkt', 'Punkte')}${score < best ? `, Bestwert ${best}` : ''}`,
    reached: (tier: number, coins: number): string => `${tiers[tier]} geschafft: +${careerEn.coins(coins)}`
  },
  best: {
    button: 'Wurf des Tages',
    watch: (field: string): string => `Wurf des Tages: ${fieldName(fieldById(field))}`
  },
  code: {
    title: 'Spielertasten',
    key: (n: number): string => `Taste ${n}`,
    found: 'Pixel-Look freigeschaltet!',
    on: 'Pixel-Look einschalten',
    off: 'Pixel-Look ausschalten'
  },
  /** Zeilen auf der Ergebniskarte und als Meldung. */
  news: (news: ExtraNews): string[] => {
    if (news.t === 'errand') return [`Auftrag erledigt: ${errands[news.done.errand.id]?.[0]}, +${careerEn.coins(news.done.coins)}`];
    if (news.t === 'goal') return [goalsEn.line(news.news)];
    const { score, weekly: { best }, tier, coins } = news.result;
    return [extrasEn.weekly.result(score, best), ...(tier > 0 ? [extrasEn.weekly.reached(tier, coins)] : [])];
  }
};
