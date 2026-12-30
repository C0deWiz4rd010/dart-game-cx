import * as THREE from 'three';
import { pictureUrl } from '../../ui/picture';
import { sponsorsText } from '../../ui/texts/sponsors';
import { BRANDS, BRAND_IDS, type BrandId } from '../bar/sponsors';
import { pixelsText } from '../../ui/texts/pixels';

const [W, H] = [176, 142];
/** So oft zeichnet der Fernseher neu. Echte Röhren flimmern auch. */
const FRAME_MS = 140;
const DART_MS = 520;
const TURN_MS = 2600;
const START = 501;
/** Nach so viel Spiel kommt Werbung, und so lange bleibt sie. */
const AD_EVERY_MS = 26000;
const AD_MS = 4200;
const VISITS = [60, 45, 100, 85, 140, 41, 121, 81, 95, 180, 58, 134, 26, 100, 60, 137];
const DOTS = [[0, -21], [2, -23], [-2, -20], [9, 12], [-13, -9], [0, 1], [15, -8]] as const;

/** Der Röhrenfernseher überträgt aus dem Kronenpalast. Gezeichnet wird auf eine kleine Leinwand, grob wie damals. */
export class PubTv {
  readonly map: THREE.CanvasTexture;
  /** 180 oder Matchgewinn. */
  onBig: () => void = () => undefined;
  private readonly pen: CanvasRenderingContext2D;
  private names: readonly [string, string] = ['', ''];
  private rest = [START, START];
  private turn = 0;
  private visit = 0;
  private ms = 0;
  private owedMs = FRAME_MS;
  private caption = '';
  private playedMs = 0;
  private isAd = false;
  private ad = -1;
  private readonly art = new Map<BrandId, HTMLImageElement>();

  constructor(private readonly random: () => number = Math.random) {
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [W, H];
    this.pen = canvas.getContext('2d') as CanvasRenderingContext2D;
    this.map = new THREE.CanvasTexture(canvas);
    this.map.colorSpace = THREE.SRGBColorSpace;
    // Die Lagen kommen aus Blender und zählen von oben.
    this.map.flipY = false;
    this.next();
  }

  tune(names: readonly [string, string]): void {
    this.names = names;
    this.rest = [241 + Math.floor(this.random() * 200), 241 + Math.floor(this.random() * 200)];
    this.owedMs = FRAME_MS;
  }

  private next(): void {
    this.visit = VISITS[Math.floor(this.random() * VISITS.length)];
    this.ms = 0;
  }

  update(dtMs: number, calm: boolean): void {
    this.ms += dtMs;
    this.owedMs += dtMs;
    this.playedMs += dtMs;
    if (this.isAd) {
      if (this.ms < AD_MS) return this.paint(calm);
      this.isAd = false;
      this.playedMs = 0;
      this.next();
    }
    if (this.ms >= TURN_MS) {
      const left = this.rest[this.turn] - this.visit;
      if (left <= 60) {
        this.caption = pixelsText.tv.leg;
        this.rest = [START, START];
        this.onBig();
      } else {
        this.rest[this.turn] = left;
        this.caption = this.visit === 180 ? '180!' : '';
        if (this.visit === 180) this.onBig();
      }
      this.turn = 1 - this.turn;
      this.next();
      // Nie mitten im Jubel.
      if (this.playedMs >= AD_EVERY_MS && !this.caption) this.startAd();
    }
    this.paint(calm);
  }

  private paint(calm: boolean): void {
    // Bei „Weniger Bewegung“ wechselt nur ab und zu das Bild.
    if (this.owedMs < (calm ? 1300 : FRAME_MS)) return;
    this.owedMs = 0;
    if (this.isAd) this.drawAd(calm);
    else this.draw(calm);
    this.map.needsUpdate = true;
  }

  /** Kurze Werbepause mit einer der erfundenen Marken. */
  private startAd(): void {
    this.isAd = true;
    this.ms = 0;
    this.ad = this.ad < 0 ? Math.floor(this.random() * BRAND_IDS.length) : (this.ad + 1) % BRAND_IDS.length;
    const brand = BRAND_IDS[this.ad];
    if (this.art.has(brand)) return;
    const image = new Image();
    image.src = pictureUrl(BRANDS[brand].picture);
    this.art.set(brand, image);
  }

  private drawAd(calm: boolean): void {
    const { pen: c } = this;
    const brand = BRAND_IDS[this.ad];
    const { ground, band, ink } = BRANDS[brand];
    const { name, slogan } = sponsorsText.brands[brand];
    c.fillStyle = ground;
    c.fillRect(0, 0, W, H);
    // Strahlen wie in alten Werbefilmen
    c.fillStyle = 'rgba(255,255,255,0.45)';
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4 + (calm ? 0 : this.ms / 2400);
      c.beginPath();
      c.moveTo(48, 62);
      c.lineTo(48 + 200 * Math.cos(a), 62 + 200 * Math.sin(a));
      c.lineTo(48 + 200 * Math.cos(a + 0.36), 62 + 200 * Math.sin(a + 0.36));
      c.fill();
    }
    const image = this.art.get(brand);
    const size = 78 + (calm ? 0 : Math.round(3 * Math.sin(this.ms / 180)));
    if (image?.complete && image.naturalWidth > 0) c.drawImage(image, 48 - size / 2, 58 - size / 2, size, size);
    c.fillStyle = band;
    c.fillRect(0, 106, W, 36);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#fff6e2';
    c.font = '900 23px Impact, "Arial Black", sans-serif';
    c.fillText(name.toUpperCase(), W / 2, 125, W - 12);
    c.fillStyle = ink;
    c.font = '900 15px Impact, "Arial Black", sans-serif';
    slogan.forEach((line, i) => (calm || this.ms > 500 + i * 600) && c.fillText(line, 132, 46 + i * 20, 82));
    c.fillStyle = 'rgba(0,0,0,0.13)';
    for (let y = 0; y < H; y += 3) c.fillRect(0, y, W, 1);
  }

  private draw(calm: boolean): void {
    const { pen: c } = this;
    const box = (color: string, x: number, y: number, w: number, h: number): void => {
      c.fillStyle = color;
      c.fillRect(Math.round(x), Math.round(y), w, h);
    };
    const words = (text: string, size: number, color: string, x: number, y: number, align: CanvasTextAlign = 'left', most = W): void => {
      c.font = `900 ${size}px Impact, "Arial Black", sans-serif`;
      c.textAlign = align;
      c.textBaseline = 'middle';
      c.fillStyle = color;
      c.fillText(text, x, y, most);
    };
    // Bühne in Rot und Gold, davor das Publikum
    box('#4a1226', 0, 0, W, H);
    for (let x = 0; x < W; x += 16) box('#5f1a32', x, 0, 8, 100);
    box('#d9a441', 0, 0, W, 15);
    words(pixelsText.tv.title, 11, '#2a0d16', W / 2, 8, 'center', W - 8);
    const [bx, by] = [58, 60];
    for (const [r, color] of [[35, '#120d10'], [28, '#e9dcc0'], [27, '#1d1a1c'], [25, '#e9dcc0'], [15, '#b3231c'], [13, '#1d1a1c'], [4, '#17683f'], [2, '#d8302a']] as const) {
      c.beginPath();
      c.arc(bx, by, r, 0, Math.PI * 2);
      c.fillStyle = color;
      c.fill();
    }
    for (let i = 0; i < 20; i += 2) {
      c.beginPath();
      c.moveTo(bx, by);
      c.arc(bx, by, 25, ((i - 0.5) * Math.PI) / 10, ((i + 0.5) * Math.PI) / 10);
      c.fillStyle = 'rgba(233,220,192,0.5)';
      c.fill();
    }
    const thrown = Math.min(Math.floor(this.ms / DART_MS), 3);
    for (let i = 0; i < thrown; i += 1) {
      const [dx, dy] = this.visit === 180 ? DOTS[i] : DOTS[(this.visit + i * 3) % DOTS.length];
      box('#ffd76a', bx + dx - 1, by + dy - 1, 4, 4);
      box('#ffffff', bx + dx + 2, by + dy - 3, 3, 2);
    }
    // Wer wirft, holt aus
    const arm = calm || thrown >= 3 ? 0 : (this.ms % DART_MS) / DART_MS;
    const shirt = this.turn === 0 ? '#2f6fb5' : '#3a8a55';
    box(shirt, 126, 62, 22, 34);
    box('#e0a77e', 129, 44, 16, 17);
    box('#3a2418', 129, 41, 16, 6);
    box('#e0a77e', 116 - 8 * arm, 58 - 6 * arm, 14 + 8 * arm, 6);
    for (let i = 0; i < 15; i += 1) {
      const jump = calm ? 0 : this.caption ? Math.abs(Math.sin(this.ms / 130 + i * 2)) * 6 : Math.sin(this.ms / 500 + i) * 1.4;
      box(['#1b0b14', '#2a1020', '#22101f'][i % 3], i * 12 - 3, 98 - jump, 10, 14);
      if (this.caption && i % 3 === 0) box('#1b0b14', i * 12, 88 - jump, 3, 12);
    }
    // Anzeige
    box('#10131f', 0, 108, W, 34);
    this.names.forEach((name, i) => {
      if (this.turn === i) box('#26335c', 0, 109 + i * 16, W, 15);
      words(name.toUpperCase(), 11, '#f4ead2', 8, 117 + i * 16, 'left', 118);
      words(String(this.rest[i]), 13, '#ffd76a', W - 8, 117 + i * 16, 'right');
    });
    if (thrown >= 3 && !this.caption) words(String(this.visit), 20, '#ffffff', 108, 30, 'center');
    if (this.caption && this.ms < 1700) {
      box('#d9a441', 88, 20, 66, 22);
      words(this.caption, 18, '#3a1015', 121, 32, 'center');
    } else if (this.ms >= 1700) this.caption = '';
    // Zeilen der Röhre
    c.fillStyle = 'rgba(0,0,0,0.13)';
    for (let y = 0; y < H; y += 3) c.fillRect(0, y, W, 1);
  }

  dispose(): void {
    this.map.dispose();
  }
}
