// Messwerkzeug für erzeugte Klänge, ohne Zusatzpakete.

/** Leistung je Frequenzband der ganzen Aufnahme. Radix-2-Transformation mit Nullen aufgefüllt. */
export const powerSpectrum = (samples: Float32Array, sr: number): { hz: number; power: Float64Array } => {
  let n = 1024;
  while (n < samples.length) n *= 2;
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  re.set(samples);
  for (let i = 1, j = 0; i < n; i += 1) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) [re[i], re[j]] = [re[j], re[i]];
  }
  for (let size = 2; size <= n; size *= 2) {
    const step = (-2 * Math.PI) / size;
    for (let k = 0; k < size / 2; k += 1) {
      const c = Math.cos(step * k);
      const s = Math.sin(step * k);
      for (let a = k; a < n; a += size) {
        const b = a + size / 2;
        const x = re[b] * c - im[b] * s;
        const y = re[b] * s + im[b] * c;
        re[b] = re[a] - x;
        im[b] = im[a] - y;
        re[a] += x;
        im[a] += y;
      }
    }
  }
  return { hz: sr / n, power: Float64Array.from({ length: n / 2 }, (_, i) => re[i] ** 2 + im[i] ** 2) };
};

/** Anteil der Energie zwischen zwei Frequenzen, 0 bis 1. */
export const share = (samples: Float32Array, sr: number, from: number, to: number): number => {
  const { hz, power } = powerSpectrum(samples, sr);
  let inside = 0;
  let all = 0;
  power.forEach((p, i) => {
    all += p;
    if (i * hz >= from && i * hz < to) inside += p;
  });
  return inside / all;
};

export const centroid = (samples: Float32Array, sr: number): number => {
  const { hz, power } = powerSpectrum(samples, sr);
  let sum = 0;
  let all = 0;
  power.forEach((p, i) => {
    sum += p * i * hz;
    all += p;
  });
  return sum / all;
};

/** Lautstärkeverlauf: Effektivwert je Fenster. */
export const levels = (samples: Float32Array, sr: number, windowMs = 4): number[] => {
  const size = Math.round((sr * windowMs) / 1000);
  return Array.from({ length: Math.floor(samples.length / size) }, (_, w) => {
    let sum = 0;
    for (let i = w * size; i < (w + 1) * size; i += 1) sum += samples[i] ** 2;
    return Math.sqrt(sum / size);
  });
};

/** Zeitpunkt der größten Energie in einem gleitenden Fenster von 1 ms. */
export const attackMs = (samples: Float32Array, sr: number): number => {
  const size = Math.round(sr / 1000);
  let sum = 0;
  let max = 0;
  let at = 0;
  for (let i = 0; i < samples.length; i += 1) {
    sum += samples[i] ** 2 - (i >= size ? samples[i - size] ** 2 : 0);
    if (sum > max) [max, at] = [sum, i];
  }
  return ((at - size / 2) / sr) * 1000;
};

/** Energieanteil der fünf stärksten schmalen Spitzen (je ±20 Hz). Reine Töne liegen nahe 1, Rauschen weit darunter. */
export const tonality = (samples: Float32Array, sr: number): number => {
  const { hz, power } = powerSpectrum(samples, sr);
  const all = power.reduce((sum, p) => sum + p, 0);
  const reach = Math.round(20 / hz);
  let inside = 0;
  for (let peak = 0; peak < 5; peak += 1) {
    const top = power.reduce((best, p, i) => (p > power[best] ? i : best), 0);
    for (let i = Math.max(0, top - reach); i <= Math.min(power.length - 1, top + reach); i += 1) {
      inside += power[i];
      power[i] = 0;
    }
  }
  return inside / all;
};

/** A-bewerteter Pegel der lautesten 50 ms in dB, optional nur oberhalb von `from` wie bei einem kleinen Lautsprecher. */
export const loudness = (samples: Float32Array, sr: number, from = 0): number => {
  const size = Math.round(sr * 0.05);
  let max = 0;
  for (let at = 0; at === 0 || at + size <= samples.length; at += Math.round(size / 5)) {
    const { hz, power } = powerSpectrum(samples.slice(at, at + size), sr);
    let sum = 0;
    power.forEach((p, i) => {
      const f2 = (i * hz) ** 2;
      const a = (1.2589 * 12194 ** 2 * f2 * f2) / ((f2 + 20.6 ** 2) * Math.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2));
      if (i * hz >= from) sum += p * a * a;
    });
    max = Math.max(max, sum / power.length / size);
  }
  return 10 * Math.log10(max);
};

/** Zeit vom lautesten Fenster, bis der Pegel endgültig um `db` gefallen ist. */
export const decayMs = (samples: Float32Array, sr: number, db = 20, windowMs = 4): number => {
  const level = levels(samples, sr, windowMs);
  const max = Math.max(...level);
  const last = level.reduce((found, v, i) => (v > max * 10 ** (-db / 20) ? i : found), 0);
  return (last - level.indexOf(max) + 1) * windowMs;
};

export const peakOf = (samples: Float32Array): number => samples.reduce((max, v) => Math.max(max, Math.abs(v)), 0);

/** Größte Ähnlichkeit zweier Klänge bei bis zu 1 ms Versatz. 1 heißt gleich. */
export const similarity = (a: Float32Array, b: Float32Array, sr: number): number => {
  const energy = (x: Float32Array): number => x.reduce((sum, v) => sum + v * v, 0);
  const norm = Math.sqrt(energy(a) * energy(b));
  const reach = Math.round(sr / 1000);
  let best = 0;
  for (let lag = -reach; lag <= reach; lag += 1) {
    let sum = 0;
    for (let i = Math.max(0, -lag); i < a.length && i + lag < b.length; i += 1) sum += a[i] * b[i + lag];
    best = Math.max(best, Math.abs(sum) / norm);
  }
  return best;
};
