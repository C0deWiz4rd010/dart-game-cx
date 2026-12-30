import type { Text } from '../../i18n/lang';
import type { recordsDe } from './records.de';
/** {g} ist der Name des Geräts. */
const lines: Record<string, { lost: readonly string[]; ahead: readonly string[] }> = {
  heinz: { lost: ['Mein Platz bei {g} ist weg. Endlich Ruhe.', '{g}? Da war ich eh nur aus Versehen gut.'], ahead: ['Bei {g} stehe ich vor dir. Ich!', 'Mein Trick bei {g}: Brille auf.'] },
  mia: { lost: ['Du hast mich bei {g} überholt?! Revanche!', 'Mein Rekord bei {g}! Das ist Diebstahl!'], ahead: ['{g} gehört mir. Versuch es doch!', 'Bei {g} fliegen meine Finger!'] },
  kalle: { lost: ['{g} hast du mir weggeschnappt. Prost trotzdem.', 'Bei {g} bin ich raus. Mein Daumen ist satt.'], ahead: ['Bei {g} häng ich dich noch ab.', '{g}? Reine Kneipenschule.'] },
  bruno: { lost: ['Du bist bei {g} vorbei. Stark.', 'Mein {g}. Ich hol es mir zurück.'], ahead: ['{g}: Nur Kraft zählt.', 'Bei {g} kommt keiner an mir vorbei.'] },
  selma: { lost: ['Mein Wert bei {g} war ein Messfehler. Deiner?', '{g}: Ich rechne das noch einmal nach.'], ahead: ['{g} ist lösbar. Ich habe es gelöst.', 'Bei {g} trennt uns nur Mathematik.'] },
  rex: { lost: ['{g}? Den Rekord hab ich dir geschenkt.', 'Bei {g} hat mich das Blitzlicht geblendet.'], ahead: ['Mein Name leuchtet bei {g}. Schön, oder?', '{g}? Autogramme gibt es später.'] },
  lotte: { lost: ['Mein {g}-Rekord! Nach all den Jahren. Respekt.', 'Du hast mich bei {g} geschlagen. Stolz bin ich.'], ahead: ['{g} habe ich selbst eingestellt. Streng dich an.', 'Bei {g} steht mein Name. Noch.'] }
};
const passedLines: Record<string, string> = {
  heinz: 'Heinz merkt es erst morgen.', mia: 'Mia will sofort Revanche.', kalle: 'Kalle trinkt darauf.', bruno: 'Bruno knurrt.',
  selma: 'Dr. Frost prüft das Gerät auf Fehler.', rex: 'Rex behauptet, er habe dich gewinnen lassen.', lotte: 'Lotte zieht den Hut.'
};

export const recordsEn: Text<typeof recordsDe> = { lines, passed: (who: string): string => passedLines[who] ?? '' };
