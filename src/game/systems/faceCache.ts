const KEY = 'dart-strike-gesicht';

/** Das zuletzt gezeichnete eigene Gesicht. So steht es beim nächsten Start sofort oben links, ohne dass die Figur dafür geladen wird. */
export class FaceCache {
  /** Aussehen, das gerade auf der Leinwand ist. */
  private drawn = '';

  constructor(private readonly canvas: HTMLCanvasElement) {}

  /** Liegt dieses Aussehen schon bereit? Wenn nicht, muss es jemand zeichnen und danach `keep` aufrufen. */
  has(look: string): boolean {
    if (look === this.drawn) return true;
    try {
      const kept = JSON.parse(window.localStorage.getItem(KEY) ?? 'null') as { look?: unknown; image?: unknown } | null;
      if (kept?.look !== look || typeof kept.image !== 'string' || !kept.image.startsWith('data:image/')) return false;
      const image = new Image();
      image.onload = () => {
        // Inzwischen kann ein frisches Bild da sein.
        if (this.drawn !== look || this.canvas.dataset.fresh === look) return;
        Object.assign(this.canvas, { width: image.width, height: image.height });
        this.canvas.getContext('2d')?.drawImage(image, 0, 0);
      };
      image.src = kept.image;
      this.drawn = look;
      return true;
    } catch {
      return false;
    }
  }

  keep(look: string): void {
    this.drawn = look;
    this.canvas.dataset.fresh = look;
    try {
      window.localStorage.setItem(KEY, JSON.stringify({ look, image: this.canvas.toDataURL('image/webp', 0.9) }));
    } catch {
      // Dann wird es beim nächsten Start neu gezeichnet.
    }
  }
}
