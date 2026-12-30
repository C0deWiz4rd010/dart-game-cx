import type { Text } from '../../i18n/lang';
import type { greiferDe } from './greifer.de';
import type { PlushId } from '../../game/arcade/plush';

/** Namen der Plüschtiere und alles, was auf der Anzeige des Greifautomaten steht. */
export const greiferEn: Text<typeof greiferDe> = {
  toys: {
    krake: ['Krakel', 'Hat acht Arme und trifft trotzdem nur die Eins.'],
    pommes: ['Fritz', 'Riecht nach nichts. Leider.'],
    donut: ['Donnie', 'Sein Bull ist ein Loch. Er steht dazu.'],
    geist: ['Buhmann', 'Erschrickt vor sich selbst.'],
    pilz: ['Knolle', 'Steht seit Jahren am selben Fleck und ist zufrieden.'],
    ente: ['Matrose Quak', 'War noch nie auf See. Erzählt aber davon.'],
    hai: ['Happs', 'Beißt nicht. Knabbert höchstens am Flight.'],
    kaktus: ['Piksi', 'Der Einzige hier mit zwanzig eigenen Spitzen.'],
    hund: ['Bulli junior', 'Sieht dem Hund von Kalle verdächtig ähnlich.'],
    zwanzig: ['Bullseye-Benno', 'Kuschelt gern, zuckt aber bei Pfeilen.'],
    drache: ['Drago Doppel-Out', 'Spuckt Feuer, aber nur bei Doppel 16.'],
    fledermaus: ['Flix', 'Kommt aus der Nachtschicht. Mehr darf er nicht sagen.']
  } satisfies Record<PlushId, readonly [name: string, line: string]>,
  attract: ['GREIF ZU!', '12 TIERE GESUCHT', '3 VERSUCHE', 'MITTIG GREIFEN!'],
  tries: 'GRIFFE',
  isNew: 'NEU!',
  slip: 'NEIIIN!',
  slipSub: 'ABGERUTSCHT',
  miss: 'DANEBEN',
  missSub: 'KNAPP IST AUCH VORBEI',
  grip: 'SITZT!',
  weak: 'OB DAS HÄLT?',
  help: 'LOTTE HILFT',
  helpSub: 'GREIFER NACHGESTELLT',
  haul: (n: number) => (n === 1 ? 'Kommt ins Regal:' : `${n} Tiere kommen ins Regal:`)
};
