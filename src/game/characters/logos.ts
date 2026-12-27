/** Eigene Zeichen für das Shirt, als Linienzüge auf 100 × 100. Fläche = Akzentfarbe, Kontur dunkel. */
export interface Logo {
  id: string;
  name: string;
  path: string;
  /** Aussparungen, dunkel gefüllt. */
  cut?: string;
}

const circle = (x: number, y: number, r: number): string => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

export const LOGOS: readonly Logo[] = [
  {
    id: 'pfeil', name: 'Pfeil',
    path: 'M12 88L30 58L42 70ZM34 56L56 34L66 44L44 66ZM56 30L62 8L78 6L76 22L94 24L90 40L70 44Z',
    cut: 'M44 57L56 45L58 47L46 59Z'
  },
  {
    id: 'scheibe', name: 'Scheibe',
    path: `${circle(50, 50, 43)}`,
    cut: 'M50 14a36 36 0 0 1 25.5 10.5L61 39a15.6 15.6 0 0 0-11-4.6ZM86 50a36 36 0 0 1-10.5 25.5L61 61a15.6 15.6 0 0 0 4.6-11ZM50 86a36 36 0 0 1-25.5-10.5L39 61a15.6 15.6 0 0 0 11 4.6ZM14 50a36 36 0 0 1 10.5-25.5L39 39a15.6 15.6 0 0 0-4.6 11ZM43 50a7 7 0 1 0 14 0a7 7 0 1 0-14 0Z'
  },
  { id: 'blitz', name: 'Blitz', path: 'M60 6L18 56L44 56L34 94L82 40L54 40L74 6Z' },
  { id: 'krone', name: 'Krone', path: 'M12 28L32 46L50 16L68 46L88 28L80 72L20 72ZM20 78L80 78L80 88L20 88Z', cut: 'M44 60L50 52L56 60L50 68Z' },
  { id: 'stern', name: 'Stern', path: 'M50 6L63 36L95 39L71 61L78 93L50 76L22 93L29 61L5 39L37 36Z' },
  {
    id: 'flamme', name: 'Flamme',
    path: 'M52 4C56 24 82 36 82 64C82 82 68 95 50 95C32 95 18 82 18 64C18 50 26 42 32 30C36 40 40 44 44 44C50 36 46 20 52 4Z',
    cut: 'M51 52C54 62 64 66 64 76C64 84 58 89 50 89C42 89 36 84 36 76C36 68 48 64 51 52Z'
  }
];

export const logoById = (id: string | null): Logo | null => LOGOS.find((logo) => logo.id === id) ?? null;

const INK = '#3a3a3a';

/** Zeichnet auf durchsichtigen Grund. Hell wird später mit der Akzentfarbe malgenommen. */
export const drawLogo = (ctx: CanvasRenderingContext2D, logo: Logo, x: number, y: number, size: number): void => {
  ctx.save();
  ctx.translate(x + size * 0.06, y + size * 0.06);
  ctx.scale((size * 0.88) / 100, (size * 0.88) / 100);
  const shape = new Path2D(logo.path);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 11;
  ctx.stroke(shape);
  ctx.fillStyle = '#ffffff';
  ctx.fill(shape);
  if (logo.cut) {
    ctx.fillStyle = INK;
    ctx.fill(new Path2D(logo.cut));
  }
  ctx.restore();
};

/** Bis zu sechs Sterne im flachen Bogen über dem Zeichen, wie auf dem Trikot eines Meisters. */
export const drawStars = (ctx: CanvasRenderingContext2D, count: number, x: number, y: number, size: number): void => {
  const star = LOGOS.find(({ id }) => id === 'stern') as Logo;
  const wide = size * 0.19;
  const step = Math.min(size * 0.155, (size * 0.8) / Math.max(count, 1));
  for (let i = 0; i < count; i += 1) {
    const off = i - (count - 1) / 2;
    drawLogo(ctx, star, x + size / 2 + off * step - wide / 2, y + size * 0.03 + off * off * size * 0.014, wide);
  }
};
