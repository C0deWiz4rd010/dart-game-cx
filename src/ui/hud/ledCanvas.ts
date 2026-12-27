import { SCREEN_H, SCREEN_W, type DotScreen } from '../../game/flow/dotScreen';
import { h } from '../dom';

/** Bildpunkte je Lampe. */
const LAMP = 5;

let mask: HTMLCanvasElement | null = null;
/** Schwarze Blende mit einem runden Loch je Lampe. Einmal gemalt, gilt sie für jedes Bild. */
const blind = (): HTMLCanvasElement => {
  if (mask) return mask;
  mask = h('canvas', { width: SCREEN_W * LAMP, height: SCREEN_H * LAMP });
  const pen = mask.getContext('2d');
  if (!pen) return mask;
  pen.fillStyle = '#0b0709';
  pen.fillRect(0, 0, mask.width, mask.height);
  pen.globalCompositeOperation = 'destination-out';
  pen.beginPath();
  for (let y = 0; y < SCREEN_H; y += 1) for (let x = 0; x < SCREEN_W; x += 1) {
    pen.moveTo((x + 0.5) * LAMP + 2.1, (y + 0.5) * LAMP);
    pen.arc((x + 0.5) * LAMP, (y + 0.5) * LAMP, 2.1, 0, 7);
  }
  pen.fill();
  return mask;
};

/** Malt die Punktanzeige des Automaten flach auf eine Leinwand, neu nur bei Änderungen. */
export class LedCanvas {
  readonly el: HTMLCanvasElement;
  private readonly small = h('canvas', { width: SCREEN_W, height: SCREEN_H });
  private seen = -1;

  constructor(readonly screen: Pick<DotScreen, 'pixels' | 'version'>, className: string) {
    this.el = h('canvas', { class: className, width: SCREEN_W * LAMP, height: SCREEN_H * LAMP, 'aria-hidden': 'true' });
  }

  paint(): void {
    const { screen, small, el } = this;
    if (screen.version === this.seen) return;
    const [dots, pen] = [small.getContext('2d'), el.getContext('2d')];
    if (!dots || !pen) return;
    this.seen = screen.version;
    const image = dots.createImageData(SCREEN_W, SCREEN_H);
    for (let at = 0; at < image.data.length; at += 4) {
      const lit = screen.pixels[at + 3] > 0;
      // Auch eine dunkle Lampe ist zu sehen.
      image.data[at] = lit ? screen.pixels[at] : 29;
      image.data[at + 1] = lit ? screen.pixels[at + 1] : 19;
      image.data[at + 2] = lit ? screen.pixels[at + 2] : 22;
      image.data[at + 3] = 255;
    }
    dots.putImageData(image, 0, 0);
    pen.imageSmoothingEnabled = false;
    pen.drawImage(small, 0, 0, el.width, el.height);
    pen.drawImage(blind(), 0, 0);
  }
}
