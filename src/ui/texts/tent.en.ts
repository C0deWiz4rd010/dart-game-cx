import type { Text } from '../../i18n/lang';
import type { tentDe } from './tent.de';
/** Alles rund ums Festzelt. */
export const tentEn: Text<typeof tentDe> = {
  away: 'auswärts im Festzelt',
  /** `name` ist leer, wenn es um einen selbst geht. */
  carries: (name: string | null) => (name ? `Das Zelt singt für ${name}` : 'Das Zelt singt für dich'),
  carriesSub: 'Weiter so',
  boos: (name: string | null) => (name ? `Pfiffe für ${name}` : 'Das Zelt pfeift'),
  boosSub: 'Eine gute Aufnahme dreht die Stimmung',
  friendly: (name: string) => `Gegen ${name}`,
  locked: 'Einen Platz am Tisch gibt es nur für Leute aus dem Verein. Spiel dich dorthin.',
  hint: 'Zum Herumlaufen ist es hier zu voll. Aber die Scheibe hängt.',
  guide: {
    title: 'Stimmung im Festzelt',
    text: 'Das Zelt schaut auf deine letzten beiden Aufnahmen. Nach 60 und mehr Punkten klatscht es mit und nimmt dir Druck. Nach weniger als 26 Punkten oder einem Überwurf pfeift es, und dein Puls steigt. Für deinen Gegner gilt dasselbe.',
    tip: 'Mehr als den Druck wegnehmen kann das Zelt nicht. Besser als sonst wirft man dadurch nie.'
  }
} as const;
