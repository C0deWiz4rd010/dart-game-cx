import type { Text } from '../../i18n/lang';
import type { flipperDe } from './flipper.de';
import type { ChapterId, FlipperNews, Need } from '../../game/arcade/flipper';

const points = (n: number): string => n.toLocaleString('en-GB');

/** Alles, was auf der Leuchtanzeige des Flippers steht. Kurz, denn dort passen 18 Zeichen nebeneinander. */
export const flipperEn: Text<typeof flipperDe> = {
  points,
  ball: (n: number) => `KUGEL ${n}`,
  need: { bumper: 'TÜRME', orbit: 'MOND', ramp: 'SCHWEIF', target: 'ZIELE', jackpot: 'JACKPOT' } satisfies Record<Need, string>,
  left: (n: number) => `NOCH ${n}`,
  /** Je Kapitel Titel und Auftrag. */
  chapters: {
    sonde: ['SONDE STARTEN', 'TRIFF DIE TÜRME'], mond: ['UM DEN MOND', 'LINKE BAHN ×2'], schweif: ['IM SCHWEIF', 'RAMPE ×2'], funk: ['FUNKKONTAKT', 'TRIFF DIE ZIELE'], fang: ['KOMET FANGEN!', 'RAMPE: JACKPOT']
  } satisfies Record<ChapterId, readonly [string, string]>,
  attract: ['KOMETENJAGD', 'EINE MARKE, EIN FLUG', 'FANG DEN KOMETEN!', 'TRIFF K O M E T'],
  tell: {
    target: 'TREFFER', komet: 'KOMET!', orbit: 'MOND', ramp: 'SCHWEIF', hole: 'ANGEDOCKT', gates: 'BONUS +1', jackpot: 'JACKPOT', skill: 'PUNKTLANDUNG', done: 'GESCHAFFT!', failed: 'ZU SPÄT', saved: 'GERETTET!', extra: 'EXTRAKUGEL', drain: 'AUTSCH!', tilt: 'TILT', warn: 'VORSICHT!', multi: 'MEHRKUGEL!', search: 'KUGELSUCHE', bonus: 'BONUS'
  } satisfies Partial<Record<FlipperNews['id'], string>>,
  toBase: 'AB IN DIE BASIS',
  pull: 'ABZUG ZIEHEN',
  over: 'ENDE'
};
