import type { WebGLInfo } from 'three';

export const debugEnabled = (): boolean => new URLSearchParams(window.location.search).has('debug');

/** Messanzeige für `?debug`. Zählt über alle Render-Durchgänge eines Bildes, deshalb ist autoReset aus. */
export class DebugOverlay {
  private readonly element = document.createElement('pre');
  private readonly rows = new Map<string, string>();
  private frames: number[] = [];
  private last = 0;
  private shownAt = 0;

  constructor(private readonly info: WebGLInfo) {
    info.autoReset = false;
    this.element.className = 'debug';
    this.element.dataset.ui = 'debug';
    document.body.appendChild(this.element);
  }

  set(label: string, value: string): void {
    this.rows.set(label, value);
  }

  begin(): void {
    this.info.reset();
  }

  end(now: number): void {
    if (this.last) this.frames.push(now - this.last);
    this.last = now;
    if (now - this.shownAt < 500) return;
    this.shownAt = now;
    const sorted = [...this.frames].sort((a, b) => a - b);
    const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
    const mean = sorted.reduce((sum, value) => sum + value, 0) / Math.max(sorted.length, 1);
    this.frames = [];
    const { render, memory } = this.info;
    const lines = [
      `Bild ${mean.toFixed(1)} ms · p95 ${p95.toFixed(1)} ms`,
      `Aufrufe ${render.calls} / 90 · Dreiecke ${render.triangles} / 120000`,
      `Geometrien ${memory.geometries} · Texturen ${memory.textures}`,
      ...[...this.rows].map(([label, value]) => `${label} ${value}`)
    ];
    this.element.textContent = lines.join('\n');
  }
}
