import type { Text } from '../../i18n/lang';
import type { nightDe } from './night.de';
import type { NightModeId } from '../../game/flow/modeEngine';

/** Alles, was die NACHTSCHICHT sagt. Auf der Röhre steht es in Großbuchstaben. */
export const nightEn: Text<typeof nightDe> = {
  name: 'NACHTSCHICHT',
  slogans: ['NACHTSCHICHT', 'Flix hängt durch', 'Bitte leise treffen', 'Erst beißen, dann zahlen', 'Hier brennt kein Licht', 'Münze rein, Albtraum raus', 'Schlaf wird überschätzt', 'Tagsüber geschlossen'],
  start: 'Gute Nacht!',
  turn: (name: string) => (name === 'Du' ? 'Du bist dran' : name),
  miss: 'Daneben',
  misses: ['Wand getroffen', 'Autsch, sagt die Wand', 'Flix gähnt', 'Das war Absicht?'],
  bounce: 'Abgeprallt!',
  echo: { away: (n: number) => `${n} weg`, hot: 'Heiß!', warm: 'Warm', cold: 'Eiskalt', swarm: 'Ich höre was', caught: 'Gefangen!', left: (n: number) => (n === 1 ? 'Nur noch ein Versteck' : `${n} Verstecke`) },
  fuse: { out: (n: number) => `${n} ist aus`, shock: 'Bzzt!', shockSmall: 'War schon dunkel', wake: (n: number) => (n > 0 ? 'Es werde Licht' : 'Brennt noch alles'), last: 'Zappenduster!', lit: (n: number) => (n === 1 ? '1 Lampe' : `${n} Lampen`) },
  bite: { bitten: 'Schlürf!', from: (name: string, n: number) => `${n} von ${name}`, dry: 'Blutleer', garlic: 'Knoblauch!', garlicSmall: 'Keiner beißt dich', dawn: 'Es dämmert', prey: (name: string) => `Beute: ${name}`, safe: 'Knoblauch' },
  spin: { spin: 'Festhalten!', top: (n: number) => `Oben: ${n}`, dizzy: 'Mir ist schlecht' },
  points: (n: number) => `+${n}`,
  win: (name: string) => (name === 'Du' ? 'Du gewinnst!' : `${name} gewinnt!`),
  solo: 'Feierabend!',
  playoff: 'Stechen!',
  timeUp: 'Zeit ist um!',
  fromBull: (mm: number | null) => (mm === null ? 'Autsch!' : `${Math.round(mm)} mm`),

  card: {
    title: 'NACHTSCHICHT',
    greet: 'Flix hängt schon. Was wird gespielt?',
    pick: 'Welches Spiel?',
    who: 'Wer spielt mit?',
    kinds: { solo: 'Allein', rivals: 'Gegen Gäste', people: 'Freunde am Gerät' },
    count: 'Wie viele?',
    start: 'Licht aus!',
    best: (points: number) => `Rekord ${points}`,
    noBest: 'Noch kein Rekord',
    rules: 'So geht’s',
    alone: 'allein',
    against: (names: string) => `gegen ${names}`,
    needsTwo: 'Zum Beißen braucht es jemanden',
    change: 'Ändern'
  },
  unveil: {
    ready: 'Du hast den DART-O-MAT besiegt. Lotte hält dir einen Zipfel der Plane hin.',
    pull: 'Plane wegziehen',
    pullText: 'Auf drei. Drei!',
    lotte: ['Tadaa! Die NACHTSCHICHT. Eigenbau.', 'Der da oben ist Flix. Nicht füttern.', 'Pit Pixel ist ein bisschen neidisch.']
  },
  short: {
    echo: 'Fang den Falter im Dunkeln',
    fuse: 'Jede Zahl zählt nur einmal',
    bite: 'Saug den anderen Punkte ab',
    spin: 'Der Zahlenring dreht sich'
  } satisfies Record<NightModeId, string>
} as const;
