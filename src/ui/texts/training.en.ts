import type { Text } from '../../i18n/lang';
import type { trainingDe } from './training.de';
import type { Advice } from '../../game/rpg/drills';
import type { SkillId } from '../../game/rpg/state';

const many = (n: number, one: string, more: string): string => `${n} ${n === 1 ? one : more}`;

/** Texte der Trainingsecke. */
export const trainingEn: Text<typeof trainingDe> = {
  title: 'Training',
  mode: 'Übung',
  tile: 'Sechs Übungen mit Lotte',
  start: (name: string) => `${name} starten`,
  back: 'Zum Training',
  today: (left: number) => (left > 0 ? `Heute ${left === 1 ? 'zählt noch eine Übung' : `zählen noch ${left} Übungen`} voll, danach die Hälfte.` : 'Heute zählen weitere Übungen noch zur Hälfte.'),
  advice: 'Lottes Rat',
  value: (name: string, n: number) => `${name}: ${n} von 6`,
  next: (points: number, value: number) => `Noch ${points.toLocaleString('en-GB')} ${points === 1 ? 'Übungspunkt' : 'Übungspunkte'} bis ${value}`,
  effect: (what: string, now: string, next: string | null, level: number) => `${what} Jetzt ${now}${next === null ? '' : `, mit Stufe ${level} ${next}`}.`,
  onward: (name: string, points: number, left: number, level: number) => `${name}: +${points.toLocaleString('en-GB')}, noch ${left.toLocaleString('en-GB')} bis Stufe ${level}`,
  full: 'Höher geht es nicht. Üben bringt weiter Erfahrung.',
  best: (stars: number) => (stars === 0 ? 'Noch kein Stern' : `Bestes Ergebnis: ${many(stars, 'Stern', 'Sterne')}`),
  stars: (n: number) => `${n} von 3 Sternen`,
  need: (list: readonly number[]) => `Sterne ab ${list[0]}, ${list[1]} und ${list[2]} Punkten`,
  result: ['Das wird noch', 'Ein Stern!', 'Zwei Sterne!', 'Drei Sterne!'],
  points: (name: string, n: number) => `${name}: +${n.toLocaleString('en-GB')} ${n === 1 ? 'Übungspunkt' : 'Übungspunkte'}`,
  raised: (name: string, value: number) => `${name} steigt auf ${value}!`,
  none: 'Ohne Stern gibt es keine Punkte. Gleich noch einmal?',
  dart: (n: number, all: number) => `Dart ${n} von ${all}`,
  time: (seconds: number) => `${seconds} s`,
  drills: {
    auge: { name: 'Dosenwerfen', text: 'Neun Darts. Jede getroffene Dose macht der nächsten Platz, und die ist kleiner.', tip: 'Triff die Dose' },
    ruhe: { name: 'Wasserglas', text: 'Sechs Darts aufs Bull. Halte mindestens zwei Sekunden, also bis zum zweiten Ringschluss. Je ruhiger dein Zielpunkt am Bull steht, desto weniger schwappt über.', tip: 'Zwei Sekunden halten' },
    arm: { name: 'Ballonwand', text: '40 Sekunden. So viele Ballons wie möglich.', tip: 'Triff die Ballons' },
    timing: { name: 'Metronom', text: 'Neun Darts. Lass genau dann los, wenn das Pendel durch die Mitte schwingt. Wohin du triffst, ist egal.', tip: 'Loslassen im Takt' },
    nerven: { name: 'Letzter Pfeil', text: 'Fünfmal ein einziger Dart auf ein Doppel, und die halbe Halle brüllt. Knapp daneben in derselben Zahl zählt auch ein bisschen.', tip: 'Triff das Doppel' },
    ausdauer: { name: 'Marathon', text: '30 Darts, nach jedem leuchtet eine andere Zahl. Der Arm wird mit jedem Dart schwerer.', tip: 'Triff das Licht' }
  } as Record<SkillId, { name: string; text: string; tip: string }>,
  says: {
    spread: 'Du zielst gut, aber die Pfeile streuen. Stell dich mal vor die Dosen.',
    sway: 'Deine Hand zittert mehr als mein alter Flipper. Nimm das Wasserglas.',
    timing: 'Du lässt mal zu früh, mal zu spät los. Hör dir den Takt an.',
    finish: 'Bis zum Doppel läuft es, dann wirst du nervös. Das kann man üben.',
    tired: 'Du hältst zu lange, da wird jeder Arm müde. Ab zum Marathon.',
    throws: '', lowest: 'Fang da an, wo du am wenigsten geübt hast.'
  } as Record<Advice['why'], string>,
  idle: 'Zählt bei „Ruhig“ nicht',
  calmHand: 'Bei deiner Wurfhilfe „Ruhig“ zählt kein Timing. Arm und Timing kannst du dir sparen, solange du so spielst.',
  quickArm: 'Dein Timing sitzt schon besser. Ein schnellerer Pfeil verzeiht den Rest, also ab an die Ballons.',
  done: 'Mehr kann ich dir nicht beibringen. Aber anschauen darfst du mir weiter.',
  at: (places: readonly string[]) => `Vor: ${places.join(', ')}`,
  hits: {
    can: 'Dose getroffen!', canMiss: 'Die Dose steht noch', pop: 'Peng!', popMiss: 'Kein Ballon getroffen',
    dry: 'Kein Tropfen verschüttet!', drops: 'Ein paar Tropfen', splash: 'Es schwappt über', spilled: 'Alles verschüttet', short: 'Zu kurz gehalten',
    beat: 'Genau im Takt!', near: 'Fast im Takt', off: 'Neben dem Takt', early: 'zu früh', late: 'zu spät',
    double: 'Eiskalt! Doppel getroffen', almost: 'Knapp! Die Zahl stimmt', nerves: 'Daneben', lit: 'Licht getroffen!', dark: (n: number) => `Verlangt war die ${n}`
  },
  water: (percent: number) => `Glas ${percent} %`
};
