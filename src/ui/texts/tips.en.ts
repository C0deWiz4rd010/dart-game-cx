import type { Text } from '../../i18n/lang';
import type { tipsDe } from './tips.de';
import type { TipId } from '../../game/save/schema';
import { pressureEn } from './pressure.en';

const list: Record<TipId, { title: string; points: readonly string[] }> = {
  automat: {
    title: 'So geht E-Dart',
    points: ['Die Kunststoffspitze rastet in den Löchern ein. Doppel und Triple sind breiter als am Steelboard.', 'Leuchtet ein Feld, ist es dein Ziel. Gezählt wird von allein.', 'Bis zu vier Leute spielen an einem Gerät, je nach Spiel auch gegen Gäste.']
  },
  werkbank: {
    title: 'Deine Werkbank',
    points: ['Jeder Wurf bringt deinen Pfeil weiter, bis Stufe 10.', 'Unterwegs gibt es Schliffpunkte, eine Veredelung und eine Eigenart.', 'Teile verschieben Werte: Was hier dazukommt, fehlt dort. Such dir aus, was zu dir passt.', 'Mit dem Probewurf merkst du den Unterschied sofort.']
  },
  sterne: {
    title: 'Sterne an deiner Scheibe',
    points: ['Die bekommst du für Zahlen, die du oft triffst.', 'Einer ist Bronze, zwei sind Silber, drei sind Gold. Sie bringen Münzen und Erfahrung, am Spiel ändern sie nichts.']
  },
  puls: { title: 'Durchatmen', points: [pressureEn.tip] },
  training: {
    title: 'Training bei Lotte',
    points: ['Sechs Übungen, jede hebt einen deiner Werte um höchstens 6.', 'Mehr Sterne bringen mehr Punkte. Die ersten fünf Übungen am Tag zählen voll, danach die Hälfte.', 'Bei „Gleiche Bedingungen“ zählt Training nicht, dann werfen alle gleich.']
  }
};

export const tipsEn: Text<typeof tipsDe> = { list, done: 'Verstanden', more: 'Mehr dazu', map: 'Zur Trefferkarte' } as const;
