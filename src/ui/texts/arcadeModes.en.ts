import type { Text } from '../../i18n/lang';
import type { arcadeModesDe } from './arcadeModes.de';
import type { ArcadeModeId } from '../../game/flow/modeEngine';
import type { LuckyRule } from '../../game/flow/modes/luckyMode';

const one = (n: number, single: string, many: string): string => `${n} ${n === 1 ? single : many}`;
const you = (name: string): boolean => name === 'Du';

/** Texte der Spiele, die es nur am Automaten gibt. Tipps stehen in einer schmalen Leiste und bleiben kurz. */
export const arcadeModesEn: Text<typeof arcadeModesDe> = {
  list: {
    echo: { name: 'Echolot', text: 'Im Dunkeln sitzt ein Nachtfalter. Jeder Dart verrät, wie weit er daneben lag.' },
    fuse: { name: 'Licht aus', text: 'Jede Zahl zählt nur einmal, dann ist ihre Lampe aus. Wer ins Dunkle wirft, bekommt eine gewischt.' },
    bite: { name: 'Vampirbiss', text: 'Drei rote Zahlen: Triff sie und saug dem Reichsten Punkte ab. Das Bull ist Knoblauch.' },
    spin: { name: 'Drehwurm', text: 'Der Zahlenring dreht sich. Es zählt, was gerade darüber steht.' },
    cutthroat: { name: 'Cut-Throat', text: 'Cricket mit Bosheit: Punkte bekommen die anderen. Wer am wenigsten hat, gewinnt.' },
    shanghai: { name: 'Shanghai', text: 'Runde 1 auf die 1, Runde 7 auf die 7. Einfach, Doppel und Triple zusammen gewinnen sofort.' },
    split: { name: 'Splitscore', text: 'Jede Runde ein neues Ziel. Drei Fehlwürfe, und deine Punkte sind halbiert.' },
    killer: { name: 'Killer', text: 'Triff deine Zahl dreimal, dann nimmst du den anderen ihre Leben. Wer nicht beginnt, hat schon eine Marke.' },
    highscore: { name: 'High Score', text: 'Sieben Aufnahmen, nur deine drei besten zählen.' },
    runner: { name: 'Lauflicht', text: 'Das Licht läuft um die Scheibe und wird schneller. Ziel dorthin, wo es gleich ist.' },
    memory: { name: 'Merk dir das', text: 'Die Scheibe zeigt eine Folge, dann fragt sie dich ab. Jede Runde wird sie länger.' },
    territory: { name: 'Gebietskampf', text: 'Jeder Treffer erobert ein Feld oder baut seine Mauer höher. Das meiste Land gewinnt. Wer beginnt, besitzt schon zwei Felder.' },
    tictac: { name: 'Drei gewinnt', text: 'Die Scheibe ist das Spielfeld. Drei Marken nehmen ein Feld ein, drei Felder in einer Reihe gewinnen. Wer nicht beginnt, hat schon eine Marke in der Mitte.' },
    bomb: { name: 'Bombe', text: 'Alle gegen die Uhr: Triff die goldenen Drähte. Ein roter kostet Zeit.' },
    jackpot: { name: 'Jackpot', text: 'Jeder Dart zählt mehr, immer mehr Felder werden rot. Rot oder daneben: Topf weg. Sichern oder weiter?' },
    lucky: { name: 'Glücksfeld', text: 'Jede Runde gilt eine neue Regel, für alle dieselbe.' },
    ladder: { name: 'Leiter und Rutsche', text: 'Doppel zwei Felder, Triple drei. Grün geht hinauf, Rot rutscht ab. Wer nicht beginnt, startet auf Feld 4.' },
    boss: { name: 'Lichterduell', text: 'Acht Runden, das Leuchtfeld zählt vierfach. Der Automat trickst, aber er sagt es vorher an.' }
  } as Record<ArcadeModeId, { name: string; text: string }>,
  groups: { classic: 'Klassiker', light: 'Mit Licht', party: 'Party' },
  bank: (points: number) => `${points} sichern`,
  banked: (points: number) => `${one(points, 'Punkt', 'Punkte')} gesichert`,
  gain: (field: string, points: number) => `${field} · +${points}`,
  shut: 'Zählt nicht',
  round: (n: number, all: number) => `Runde ${n} von ${all}`,
  rows: { points: 'Punkte', lives: 'Leben', land: 'Felder', cells: 'Felder', wires: 'Drähte', bombs: 'Bomben', place: 'Feld' },
  solo: 'Geschafft!',
  wires: (n: number) => one(n, 'Draht', 'Drähte'),
  double: 'Doppel',
  triple: 'Triple',
  bull: 'Bull',
  cutthroat: { closed: (n: number, all: number) => `${n} von ${all} zu`, others: (field: string, points: number) => `${field} · +${points} für die anderen` },
  shanghai: { tip: (n: number) => `Nur die ${n} zählt`, missing: (field: string) => `Shanghai mit ${field}` },
  split: { tip: (target: string) => `Ziel: ${target}`, safe: 'Gerettet, sammle weiter', halved: (points: number) => `Halbiert! −${points}` },
  killer: {
    own: (n: number) => `Deine Zahl: ${n}`, hunt: (numbers: readonly number[]) => `Jagd: ${numbers.join(', ')}`,
    note: (marks: number, all: number) => (marks >= all ? 'Scharf' : `${marks} von ${all}`),
    arming: (n: number | string, marks: number, all: number) => `${n}: ${marks} von ${all}`, armed: 'Jetzt bist du scharf!',
    shot: (name: string, n: number) => `${name} ${you(name) ? 'verlierst' : 'verliert'} ${one(n, 'Leben', 'Leben')}`, out: (name: string) => `${name} ${you(name) ? 'bist' : 'ist'} raus!`
  },
  echo: {
    first: 'Wirf ein Echo ins Dunkle', left: (n: number) => (n === 1 ? 'Er kann nur noch hier sitzen' : `Noch ${n} Verstecke`), away: (n: number, steps: number) => `${n}: ${one(steps, 'Feld', 'Felder')} daneben`,
    off: (steps: number) => `${steps} weg`, swarm: 'Er sitzt in den grünen Feldern', caught: (points: number) => `Falter gefangen! +${points}`, moths: (n: number) => one(n, 'Falter', 'Falter')
  },
  fuse: { lit: (n: number) => `Noch ${one(n, 'Lampe', 'Lampen')} an`, out: (n: number, points: number) => `${n} ist aus · +${points}`, last: (points: number) => `Letzte Lampe! +${points}`, shock: (points: number) => (points > 0 ? `Bzzt! −${points}` : 'Bzzt! Hier war schon dunkel'), woken: (n: number) => (n === 0 ? 'Alles leuchtet noch' : `${one(n, 'Lampe', 'Lampen')} wieder an`) },
  bite: {
    tip: (necks: readonly number[]) => `Rot: ${necks.join(', ')}`, dawn: (necks: readonly number[]) => `Es dämmert · Rot: ${necks.join(', ')}`, bitten: (name: string, points: number) => `${name} gebissen! +${points}`, dry: 'Hier gibt es nichts zu saugen', garlic: 'Knoblauch! Bis zur nächsten Aufnahme sicher', safe: 'Knoblauch', prey: (name: string) => `Beute: ${name}`
  },
  spin: { tip: (n: number) => (n === 20 ? 'Die 20 steht oben' : `Oben steht die ${n}`), dizzy: 'Dreht sich nach jedem Dart' },
  highscore: { tip: 'Deine drei besten zählen' },
  runner: { tip: 'Triff das Licht', spoken: (n: number, right: boolean, seconds: number) => `Licht beginnt bei ${n} und wandert ${right ? 'im' : 'gegen den'} Uhrzeigersinn, alle ${seconds.toLocaleString('en-GB')} Sekunden ein Feld`, near: (n: number) => `Knapp! Das Licht war auf ${n}`, far: (n: number) => `Das Licht war auf ${n}` },
  memory: { watch: 'Gut merken …', ask: (n: number) => `Wirf Nr. ${n}`, wrong: (place: number, n: number) => `Nr. ${place} war die ${n}` },
  territory: {
    free: (n: number) => (n === 0 ? 'Alles vergeben' : `${one(n, 'Feld', 'Felder')} frei`), taken: (n: number) => `Die ${n} gehört dir`, wall: (n: number) => `Mauer an der ${n} verstärkt`, crack: (n: number) => `Mauer an der ${n} bröckelt`, free1: (n: number) => `Die ${n} ist wieder frei`,
    full: 'Mehr Mauer geht nicht'
  },
  tictac: { tip: 'Drei Marken je Feld', marks: (n: number, all: number) => `${n} von ${all} Marken`, taken: 'Feld erobert!', gone: 'Hier ist schon besetzt' },
  bomb: {
    info: (seconds: number, bomb: number) => `${seconds} s · Bombe ${bomb}`, tip: (n: number, all: number) => `Draht ${n} von ${all}`,
    cut: 'Draht durch!', defused: (seconds: number) => `Bombe entschärft! +${seconds} s`, wrong: 'Falscher Draht! −5 s', none: 'Kein Draht getroffen'
  },
  jackpot: { tip: (times: number, jackpot: number) => `Zählt ×${times} · Jackpot ${jackpot}`, lost: (points: number) => (points > 0 ? `${points} verspielt!` : 'Nichts im Topf'), won: (points: number) => `Jackpot! +${points}`, second: (points: number) => `Zweite Chance! ${points} bleiben` },
  ladder: { up: (n: number) => `Leiter in ${n}`, down: (n: number) => `Rutsche in ${n}`, goal: (n: number) => `Noch ${n} bis ins Ziel`, climbed: (n: number) => `Leiter! Hoch auf ${n}`, slid: (n: number) => `Rutsche! Runter auf ${n}`, at: (n: number) => `Vor auf Feld ${n}`, done: 'Im Ziel!' },
  lucky: {
    doubles: 'Doppel zählt vierfach', even: 'Nur Gerade, doppelt', odd: 'Nur Ungerade, doppelt', small: '1 bis 10 fünffach', flip: 'Verkehrt: Die 1 zählt 20', bull: 'Bull zählt vierfach',
    noRings: 'Ringe verboten', left: 'Nur links, doppelt', last: 'Dritter Dart dreifach', twins: 'Gleiche Zahl dreifach'
  } as Record<LuckyRule, string>
};
