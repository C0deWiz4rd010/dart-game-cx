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
    weltraum: { title: 'SPACE', goal: 'Shoot down the formation and catch the lasers. A boss is waiting after every fourth wave.', a: 'Fire', touch: 'Drag the ship with your finger. It fires all by itself.', drag: 'Drag here', keys: 'Arrows or A and D to steer, Space to shoot.' },
    keksklau: { title: 'COOKIE HEIST', goal: 'Stuff your sack and get it home to the mouse hole. A fuller sack means more points, but slower legs.', touch: 'Swipe the way you want the mouse to run.', drag: 'Swipe here', keys: 'Arrows or WASD.' },
    faust: { title: 'FIST KING', goal: 'He announces every punch. Dodge the other way or duck, then hit him while he’s wide open.', a: 'Punch', b: 'Hook', touch: 'Arrows to dodge, down to duck.', keys: 'Arrows or WASD to dodge, Space to punch, Shift for the hook.' },
    flipper: { title: 'COMET CHASE', goal: 'Hit C O M E T, then dash to the moon base. Every chapter takes you closer to the comet.', touch: 'Tap left or right to flip. Hold right to pull the plunger. Swipe up to nudge the table.', keys: 'Arrows or A and D to flip, hold Space to pull the plunger, W to nudge the table.' },
    hockey: { title: 'AIR HOCKEY', goal: 'First to seven goals wins.', touch: 'Push your mallet with your finger. A quick push makes a hard shot.', keys: 'The mallet follows the mouse. Or use arrows or WASD, Space for a boost. Two players: arrows against WASD.' },
    ping: { title: 'PING', goal: 'Don’t let a ball off the round table. Play it through the middle and it counts double, then treble.', touch: 'Slide your bat to and fro with your finger. Hit on the move and the ball gets spin.', keys: 'The bat follows the mouse. Or use the left and right arrows. Two players: arrows against A and D.' },
    rennen: { title: 'TURBO 3000', goal: 'Nine kilometres through town, docks and hills. Every gate gives you more time.', a: 'Turbo', b: 'Brake', touch: 'Put your thumb anywhere and drag sideways. Tuck in behind cars or shave past them to fill the turbo.', keys: 'Arrows or A and D to steer, Space for turbo, Shift to brake. Slipstreaming and close passes top it up.' },
    greifer: { title: 'GRAB IT!', goal: 'Twelve soft toys fancy a spot on the shelf. Grab them square in the middle. You get three goes.', a: 'Grab', touch: 'Steer the claw with the pad. The ring shows where it’ll grab.', keys: 'Arrows or WASD to move, Space to grab. The ring shows where.' },
    block: { title: 'BLOCK DROP', goal: 'Build full rows. Clear a block with a dartboard on it and you get a bonus throw.', a: 'Turn', b: 'Drop', touch: 'Arrows to slide, buttons to turn and drop.', keys: 'Arrows or WASD to slide, up to turn, Shift to drop.' }
  } as Partial<Record<MachineId, GameText>>,
  /** Der verhüllte zweite Dartautomat. */
  cover: {
    text: 'Something big is humming under the sheet. Two pointy ears are poking up against the cloth, and look: did it just blink?',
    peek: 'Peek under',
    peekText: 'Just a tiny look',
    lotte: ['Hands off! He’s still asleep.', 'Beat the DART-O-MATIC first. Then we’ll talk.', 'He doesn’t like light. Or nosiness.', 'The display’s round. That’s all you’re getting.', 'No, it is not a cat.']
  },
  flippers: { left: 'Left', right: 'Right' },
  broken: 'The machine’s on the blink. Give it another go in a moment.',
  start: 'Insert token',
  free: (n: number) => (n === 1 ? '1 free play left today' : `${n} free plays left today`),
  tokens: (n: number) => (n === 1 ? '1 token' : `${n} tokens`),
  none: 'Out of tokens. There are three more free plays tomorrow.',
  roll: (tokens: number, coins: number) => `${tokens === 1 ? '1 token' : `${tokens} tokens`} for ${coins === 1 ? '1 coin' : `${coins} coins`}`,
  poor: 'You haven’t got the coins for that.',
  easy: 'Easy mode',
  easyNote: 'no records',
  ranking: 'Top scores',
  pause: 'Pause',
  resume: 'Resume',
  leave: 'Stop',
  close: 'Close',
  again: 'One more go',
  over: 'The end',
  best: 'New record!',
  passed: (names: readonly string[]) => `${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]} overtaken!`,
  points: (n: number) => (n === 1 ? '1 point' : `${n.toLocaleString('en-GB')} points`),
  tickets: (n: number) => (n === 1 ? '+1 ticket' : `+${n} tickets`),
  held: (n: number) => (n === 1 ? '1 ticket' : `${n} tickets`),
  full: 'No more tickets today, but you can play on.',
  next: (missing: number) => (missing === 1 ? '1 more point for more tickets' : `${missing.toLocaleString('en-GB')} more points for more tickets`),
  stick: { links: 'Left', rechts: 'Right', hoch: 'Up', runter: 'Down' }
};
