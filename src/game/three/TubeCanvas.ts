import { FLIX_POSES, FLIX_SIZE, type FlixPose, type Ink } from '../flow/tube/beam';
import type { TubeScreen } from '../flow/tube/tubeScreen';
import type { Dot } from '../flow/dotScenes';

export const TUBE_PX = 288;
const MID = TUBE_PX / 2;
/** Die Einheit ist etwas kleiner als das Bild, damit der Rand nicht abgeschnitten wird. */
const UNIT = MID * 0.965;
/** So viel bleibt vom letzten Bild stehen. Das Nachleuchten macht aus Strichen einen Strahl. */
const AFTERGLOW = 0.42;
/** Ein Strich ohne Länge bliebe unsichtbar, Satzzeichen sind aber genau das. */
const DOT = 0.05;

/** Malt die runde Röhre auf eine Leinwand. Dieselbe Leinwand hängt am Gerät und liegt flach vor der Scheibe. */
export class TubeCanvas implements Ink {
  readonly el = document.createElement('canvas');
  private readonly pen: CanvasRenderingContext2D | null;
  private sheet: HTMLImageElement | null = null;

  constructor(readonly screen: TubeScreen) {
    this.el.width = this.el.height = TUBE_PX;
    this.el.setAttribute('aria-hidden', 'true');
    this.pen = this.el.getContext('2d');
    const image = new Image();
    image.src = `${import.meta.env.BASE_URL}assets/board/flix.png`;
    // Ohne Flix geht es auch.
    void image.decode().then(() => void (this.sheet = image), () => undefined);
  }

  paint(): void {
    const { pen, screen } = this;
    if (!pen) return;
    pen.globalCompositeOperation = 'source-over';
    pen.fillStyle = `rgba(7, 2, 16, ${screen.calm ? 1 : 1 - AFTERGLOW})`;
    pen.fillRect(0, 0, TUBE_PX, TUBE_PX);
    pen.globalCompositeOperation = 'lighter';
    pen.lineCap = pen.lineJoin = 'round';
    screen.paint(this);
    // Außerhalb der Röhre ist nichts, und zum Rand hin wird das Glas dunkler.
    pen.globalCompositeOperation = 'destination-in';
    pen.beginPath();
    pen.arc(MID, MID, MID - 0.5, 0, Math.PI * 2);
    pen.fillStyle = '#000';
    pen.fill();
  }

  stroke(points: readonly number[], [r, g, b]: Dot, power: number): void {
    const { pen } = this;
    if (!pen || power <= 0) return;
    pen.beginPath();
    pen.moveTo(MID + points[0] * UNIT, MID + points[1] * UNIT);
    for (let i = 2; i < points.length; i += 2) pen.lineTo(MID + points[i] * UNIT + DOT, MID + points[i + 1] * UNIT);
    pen.strokeStyle = `rgba(${r}, ${g}, ${b}, ${Math.min(0.2 * power, 0.4)})`;
    pen.lineWidth = 7;
    pen.stroke();
    pen.strokeStyle = `rgba(${r}, ${g}, ${b}, ${Math.min(0.85 * power, 1)})`;
    pen.lineWidth = 1.9;
    pen.stroke();
  }

  flix(pose: FlixPose, frame: number, x: number, y: number, half: number): void {
    const { pen, sheet } = this;
    if (!pen || !sheet) return;
    // Ganze Punkte, sonst werden die Kanten ungleich.
    const size = Math.max(1, Math.round((half * 2 * UNIT) / FLIX_SIZE)) * FLIX_SIZE;
    pen.imageSmoothingEnabled = false;
    pen.globalCompositeOperation = 'source-over';
    pen.drawImage(sheet, frame * FLIX_SIZE, FLIX_POSES[pose].row * FLIX_SIZE, FLIX_SIZE, FLIX_SIZE, Math.round(MID + x * UNIT - size / 2), Math.round(MID + y * UNIT - size / 2), size, size);
    pen.globalCompositeOperation = 'lighter';
  }
}
