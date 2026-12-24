import type { PointMm } from '../../game/rules/board';

const SIZE = 150;
const RANGE_MM = 60;
const KEEP = 60;

/** Trefferwolke für `?debug`: Abweichung der letzten Würfe vom Ziel, Kreise bei 20, 40 und 60 mm. */
export class HitCloud {
  private readonly canvas = document.createElement('canvas');
  private points: PointMm[] = [];

  constructor() {
    this.canvas.width = SIZE;
    this.canvas.height = SIZE;
    this.canvas.className = 'debug-cloud';
    document.body.append(this.canvas);
  }

  /** Streuung als Text: Mittelwert und Standardabweichung je Achse in mm. */
  add(offset: PointMm): string {
    this.points = [...this.points, offset].slice(-KEEP);
    this.draw();
    const n = this.points.length;
    const mean = (axis: 'x' | 'y'): number => this.points.reduce((sum, p) => sum + p[axis], 0) / n;
    const mx = mean('x');
    const my = mean('y');
    const sigma = Math.sqrt(this.points.reduce((sum, p) => sum + (p.x - mx) ** 2 + (p.y - my) ** 2, 0) / (2 * n));
    return `n ${n} · Mitte ${mx.toFixed(0)}/${my.toFixed(0)} · Streuung ${sigma.toFixed(1)} mm`;
  }

  private draw(): void {
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;
    const middle = SIZE / 2;
    const k = middle / RANGE_MM;
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    for (const r of [20, 40, 59]) {
      ctx.beginPath();
      ctx.arc(middle, middle, r * k, 0, Math.PI * 2);
      ctx.stroke();
    }
    this.points.forEach((p, i) => {
      ctx.fillStyle = i === this.points.length - 1 ? '#ffd27a' : '#6fe3c0';
      ctx.fillRect(middle + p.x * k - 2, middle - p.y * k - 2, 4, 4);
    });
  }
}
