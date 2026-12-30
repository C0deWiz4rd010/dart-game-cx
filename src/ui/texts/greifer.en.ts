import type { Text } from '../../i18n/lang';
import type { greiferDe } from './greifer.de';
import type { PlushId } from '../../game/arcade/plush';

/** Namen der Plüschtiere und alles, was auf der Anzeige des Greifautomaten steht. */
export const greiferEn: Text<typeof greiferDe> = {
  toys: {
    krake: ['Squiggle', 'Eight arms and still only hits the 1.'],
    pommes: ['Chippy', 'Smells of nothing. Sadly.'],
    donut: ['Donnie', 'His bull is a hole. He owns it.'],
    geist: ['Mr Boo', 'Gives himself a fright.'],
    pilz: ['Button', 'Same spot for years. Perfectly happy.'],
    ente: ['Sailor Quack', 'Never been to sea. Still tells the tales.'],
    hai: ['Chomp', 'Doesn’t bite. Might nibble your flight.'],
    kaktus: ['Prickle', 'The only one here with twenty tips of his own.'],
    hund: ['Bully Junior', 'Looks suspiciously like Charlie’s dog.'],
    zwanzig: ['Bullseye Benny', 'Loves a cuddle, flinches at darts.'],
    drache: ['Drago Double-Out', 'Breathes fire, but only on double 16.'],
    fledermaus: ['Flit', 'Off the night shift. Can’t say any more.']
  } satisfies Record<PlushId, readonly [name: string, line: string]>,
  attract: ['GRAB IT!', '12 PALS WANTED', '3 GOES', 'GRAB THE MIDDLE!'],
  tries: 'GRABS',
  isNew: 'NEW!',
  slip: 'NOOOO!',
  slipSub: 'IT SLIPPED',
  miss: 'MISSED',
  missSub: 'CLOSE, NO CIGAR',
  grip: 'GOT IT!',
  weak: 'WILL IT HOLD?',
  help: 'LOTTIE HELPS',
  helpSub: 'CLAW ADJUSTED',
  haul: (n: number) => (n === 1 ? 'Off to the shelf:' : `${n} toys off to the shelf:`)
};
