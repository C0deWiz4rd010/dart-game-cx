export interface SharpScreen {
  /** Hier hinein malt das Spiel, ein Punkt je Pixel. */
  ink: CanvasRenderingContext2D;
  /** Füllt den Platz so gut es geht. */
  fit(width: number, height: number): void;
  show(): void;
}

/** Vergrößert Pixelbilder auf jede Größe. Erst hart auf das nächste ganze Vielfache, dann weich herunter: So bleiben alle Pixel gleich groß. */
export const sharpScreen = (canvas: HTMLCanvasElement, w: number, h: number): SharpScreen | null => {
  const small = document.createElement('canvas');
  const big = document.createElement('canvas');
  const [ink, middle, out] = [small, big, canvas].map((one) => one.getContext('2d'));
  if (!ink || !middle || !out) return null;
  small.width = w;
  small.height = h;
  const show = (): void => {
    middle.imageSmoothingEnabled = false;
    middle.drawImage(small, 0, 0, big.width, big.height);
    out.drawImage(big, 0, 0, canvas.width, canvas.height);
  };
  return {
    ink,
    show,
    fit(width, height) {
      const ratio = window.devicePixelRatio || 1;
      const scale = Math.max(Math.min((width * ratio) / w, (height * ratio) / h), 1);
      const whole = Math.ceil(scale - 0.01);
      big.width = w * whole;
      big.height = h * whole;
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      canvas.style.width = `${canvas.width / ratio}px`;
      canvas.style.height = `${canvas.height / ratio}px`;
      show();
    }
  };
};
