import type { Text } from '../../i18n/lang';
import type { cabinetDe } from './cabinet.de';
import type { MachineId } from '../../game/arcade/core';

interface GameText {
  title: string;
  /** Worum es geht, in einem Satz. */
  goal: string;
  /** Was die Knöpfe tun, in der Reihenfolge des Pults. */
  a?: string;
  b?: string;
  touch: string;
  /** Steht auf der Blende, wo man mit dem Finger spielt. */
  drag?: string;
  keys: string;
}

/** Spielautomaten der Halle. */
export const cabinetEn: Text<typeof cabinetDe> = {
  games: {
    weltraum: { title: 'WELTRAUM', goal: 'Schieß die Formation ab und fang die Laser. Nach jeder vierten Welle wartet ein Boss.', a: 'Feuer', touch: 'Zieh das Schiff mit dem Finger. Es schießt von allein.', drag: 'Hier ziehen', keys: 'Pfeile oder A und D lenken, Leertaste schießt.' },
    keksklau: { title: 'KEKSKLAU', goal: 'Stopf den Sack voll und bring ihn heim ins Mauseloch. Je voller, desto mehr Punkte, aber auch langsamer.', touch: 'Wisch in die Richtung, in die die Maus laufen soll.', drag: 'Hier wischen', keys: 'Pfeile oder WASD.' },
    faust: { title: 'FAUSTKÖNIG', goal: 'Er sagt jeden Schlag an. Weich zur anderen Seite aus oder duck dich, dann triff ihn, solange er offen steht.', a: 'Schlag', b: 'Haken', touch: 'Pfeile weichen aus, unten duckt sich weg.', keys: 'Pfeile oder WASD weichen aus, Leertaste schlägt, Umschalt für den Haken.' },
    flipper: { title: 'KOMETENJAGD', goal: 'Triff K O M E T, dann ab in die Mondbasis: Jedes Kapitel bringt dich näher an den Kometen.', touch: 'Links und rechts tippen schlägt. Rechts halten zieht den Abzug. Nach oben wischen stupst den Tisch an.', keys: 'Pfeile oder A und D schlagen, Leertaste halten zieht den Abzug, W stupst den Tisch an.' },
    hockey: { title: 'LUFTNUMMER', goal: 'Lufthockey: Wer zuerst sieben Tore hat, gewinnt.', touch: 'Schieb deinen Schläger mit dem Finger. Schnell geschoben heißt fest geschossen.', keys: 'Der Schläger folgt der Maus. Oder: Pfeile und WASD, Leertaste gibt Schub. Zu zweit: Pfeile gegen WASD.' },
    ping: { title: 'PING', goal: 'Lass keinen Ball vom runden Tisch. Durch die Mitte gespielt zählt er doppelt, dann dreifach.', touch: 'Schieb deinen Schläger mit dem Finger hin und her. Im Schwung getroffen bekommt der Ball Drall.', keys: 'Der Schläger folgt der Maus. Oder: Pfeile links und rechts. Zu zweit: Pfeile gegen A und D.' },
    rennen: { title: 'TURBO 3000', goal: 'Neun Kilometer durch Stadt, Hafen und Berge. Jedes Tor schenkt dir Zeit.', a: 'Turbo', b: 'Bremse', touch: 'Leg den Daumen irgendwohin und zieh zur Seite. Hinter anderen Wagen und knapp daran vorbei füllt sich der Turbo.', keys: 'Pfeile oder A und D lenken, Leertaste gibt Turbo, Umschalt bremst. Windschatten und knappes Überholen füllen ihn auf.' },
    greifer: { title: 'GREIF ZU!', goal: 'Zwölf Plüschtiere wollen ins Regal. Wer mittig zupackt, gewinnt. Du hast drei Griffe.', a: 'Greifen', touch: 'Mit dem Kreuz fährst du den Greifer. Der Ring zeigt, wo er zupackt.', keys: 'Pfeile oder WASD fahren, Leertaste greift. Der Ring zeigt, wo.' },
    block: { title: 'BLOCKSTURZ', goal: 'Bau volle Reihen. Räumst du einen Stein mit Dartscheibe ab, gibt es einen Bonuswurf.', a: 'Drehen', b: 'Fallen', touch: 'Pfeile schieben, die Knöpfe drehen und lassen fallen.', keys: 'Pfeile oder WASD schieben, hoch dreht, Umschalt lässt fallen.' }
  } as Partial<Record<MachineId, GameText>>,
  /** Der verhüllte zweite Dartautomat. */
  cover: {
    text: 'Etwas Großes brummt unter dem Tuch. Oben drücken zwei spitze Ohren gegen den Stoff, und da: Hat es gerade geblinzelt?',
    peek: 'Drunterschauen',
    peekText: 'Nur ganz kurz',
    lotte: ['Finger weg! Der schläft noch.', 'Schlag erst den DART-O-MAT. Dann reden wir.', 'Er mag kein Licht. Und keine Neugier.', 'Rund ist die Anzeige. Mehr sag ich nicht.', 'Nein, das ist keine Katze.']
  },
  flippers: { left: 'Links', right: 'Rechts' },
  broken: 'Der Automat ist gerade kaputt. Versuch es gleich noch einmal.',
  start: 'Marke einwerfen',
  free: (n: number) => (n === 1 ? 'Noch 1 Freispiel heute' : `Noch ${n} Freispiele heute`),
  tokens: (n: number) => (n === 1 ? '1 Spielmarke' : `${n} Spielmarken`),
  none: 'Keine Marke mehr. Morgen gibt es wieder drei Freispiele.',
  roll: (tokens: number, coins: number) => `${tokens === 1 ? '1 Marke' : `${tokens} Marken`} für ${coins === 1 ? '1 Münze' : `${coins} Münzen`}`,
  poor: 'Dafür reichen deine Münzen nicht.',
  easy: 'Leichter Modus',
  easyNote: 'ohne Rekord',
  ranking: 'Bestenliste',
  pause: 'Pause',
  resume: 'Weiterspielen',
  leave: 'Aufhören',
  close: 'Schließen',
  again: 'Noch ein Spiel',
  over: 'Ende',
  best: 'Neuer Rekord!',
  passed: (names: readonly string[]) => `${names.length > 1 ? `${names.slice(0, -1).join(', ')} und ${names[names.length - 1]}` : names[0]} überholt!`,
  points: (n: number) => (n === 1 ? '1 Punkt' : `${n.toLocaleString('en-GB')} Punkte`),
  tickets: (n: number) => (n === 1 ? '+1 Los' : `+${n} Lose`),
  held: (n: number) => (n === 1 ? '1 Los' : `${n} Lose`),
  full: 'Heute gibt es keine Lose mehr, spielen geht weiter.',
  next: (missing: number) => (missing === 1 ? 'Noch 1 Punkt bis zu mehr Losen' : `Noch ${missing.toLocaleString('en-GB')} Punkte bis zu mehr Losen`),
  stick: { links: 'Links', rechts: 'Rechts', hoch: 'Hoch', runter: 'Runter' }
};
