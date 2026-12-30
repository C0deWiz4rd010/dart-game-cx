import { Blocksturz } from '../../game/arcade/blocksturz';
import type { Game } from '../../game/arcade/core';
import { Faustkoenig } from '../../game/arcade/faustkoenig';
import { Flipper } from '../../game/arcade/flipper';
import { Greifer } from '../../game/arcade/greifer';
import { Hockey } from '../../game/arcade/hockey';
import { Keksklau } from '../../game/arcade/keksklau';
import { Ping } from '../../game/arcade/ping';
import { Fahrer, lotteGhost } from '../../game/arcade/rennFahrer';
import { Rennen } from '../../game/arcade/rennen';
import { H, W, Weltraum } from '../../game/arcade/weltraum';
import type { Rng } from '../../game/rules/rng';
import { h } from '../dom';
import type { PictureId } from '../picture';
import { rennenText } from '../texts/rennen';
import { BLOCK_H, BLOCK_W, paintBlocksturz } from './blockBild';
import type { Device, Devices, Touch } from './face';
import { FAUST_H, FAUST_W, paintFaustkoenig } from './faustBild';
import { foeMenu, openHockey } from './hockeyFace';
import { openGreifer } from './greiferFace';
import { openFlipper } from './flipperFace';
import { KEKS_H, KEKS_W, TOP, paintKeksklau } from './keksBild';
import { Pen } from './pen';
import { openPing, pingMenu } from './pingFace';
import { openRennen } from './rennFace';
import { sharpScreen } from './sharpScreen';
import { paintWeltraum } from './weltraumBild';

interface Look {
  w: number;
  h: number;
  touch: Touch;
  art: PictureId;
  /** So weit liegt das Spielfeld unter dem oberen Rand. */
  top?: number;
}

/** Automat mit Bildschirm: Das Spiel malt auf eine kleine Fläche, die scharf vergrößert wird. */
const screen = <G extends Game>({ w, h: high, touch, art, top = 0 }: Look, make: (rng: Rng, easy: boolean) => G, paint: (pen: Pen, game: G) => void): Device => ({
  touch, art, make,
  open: (_, title) => {
    const canvas = h('canvas', { class: 'cab__screen', role: 'img', 'aria-label': title, tabindex: '-1' });
    const film = sharpScreen(canvas, w, high);
    if (!film) return null;
    const pen = new Pen(film.ink, w, high);
    return {
      glass: [canvas],
      at: (x, y) => {
        const box = canvas.getBoundingClientRect();
        return { x: ((x - box.left) / box.width) * w, y: ((y - box.top) / box.height) * high - top };
      },
      fit: (glass) => film.fit(glass.clientWidth, glass.clientHeight),
      paint: (game) => {
        paint(pen, game as G);
        film.show();
      },
      dispose: () => undefined
    };
  }
});

export const DEVICES: Devices = {
  weltraum: screen({ w: W, h: H, touch: 'finger', art: 'rakete' }, (rng, easy) => new Weltraum(rng, easy), paintWeltraum),
  keksklau: screen({ w: KEKS_W, h: KEKS_H, touch: 'wisch', top: TOP, art: 'keks' }, (rng, easy) => new Keksklau(rng, easy), paintKeksklau),
  faust: screen({ w: FAUST_W, h: FAUST_H, touch: 'pult', art: 'handschuh' }, (rng, easy) => new Faustkoenig(rng, easy), paintFaustkoenig),
  block: screen({ w: BLOCK_W, h: BLOCK_H, touch: 'pult', art: 'steine' }, (rng, easy) => new Blocksturz(rng, easy), paintBlocksturz),
  rennen: {
    touch: 'lenkrad', art: 'lenkrad', make: (rng, easy, { ghost }) => new Rennen(easy, ghost ?? lotteGhost(), ghost ? rennenText.record : rennenText.lotte, new Fahrer(0.75, rng)), open: openRennen,
    sounds: { bonus: 'spring', line: 'beepDouble', bigBoom: 'jackpot', hurt: 'thwack', pick: 'arcadeTurn', level: 'arcadeWin' }
  },
  ping: {
    touch: 'schieber', art: 'ping', make: (rng, easy, { pair }) => new Ping(rng, easy, pair === true), open: openPing, menu: pingMenu,
    sounds: { punch: 'clack', block: 'rail', bigBoom: 'jackpot', hurt: 'sink', start: 'beepSingle', level: 'arcadeWin' }
  },
  hockey: {
    touch: 'schieber', art: 'puck', isSolid: true, make: (rng, easy, { hockey }) => new Hockey(rng, easy, hockey?.foe), open: openHockey, menu: foeMenu,
    sounds: { punch: 'clack', block: 'rail', bigBoom: 'jackpot', hurt: 'sink', level: 'beepBull', warn: 'beepSingle', start: 'arcadeTurn' }
  },
  greifer: {
    touch: 'pult', art: 'kralle', isSolid: true, make: (rng, easy, { plush, misses }) => new Greifer(rng, easy, plush, misses), open: openGreifer,
    sounds: { drop: 'spring', block: 'key', punch: 'thwack', turn: 'slide', hurt: 'sink', bonus: 'arcadeWin', bigBoom: 'jackpot' }
  },
  flipper: {
    touch: 'tisch', art: 'komet', isSolid: true, make: (rng, easy) => new Flipper(rng, easy), open: openFlipper,
    sounds: { turn: 'flick', shot: 'spring', boom: 'chime', punch: 'thwack', step: 'glass', drop: 'thwack', bigBoom: 'jackpot', hurt: 'sink' }
  }
};
