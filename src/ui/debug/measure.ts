import { botSeat, humanSeat, x01Format } from '../../game/flow/matchSetup';
import type { InputKind } from '../../game/throw/timing';
import type { ThrowBreakdown } from '../../game/throw/resolveThrow';
import { h } from '../dom';
import type { ScreenId } from '../router';
import type { MatchRequest } from '../screens/setup';
import { measureDe as t } from './measure.de';

/** Was die Messung vom Spiel braucht. Nur mit `?messen`, der Spielstand liegt dann in einer Kopie. */
export interface MeasurePort {
  go(screen: ScreenId): void;
  play(request: MatchRequest): void;
  /** Darf man gerade werfen? */
  readonly canHold: boolean;
  hold(): void;
  release(): void;
  readonly quality: string;
  readonly drawn: { calls: number; triangles: number };
  /** Schreibt den Stand einmal und liefert die Dauer in ms. */
  saveMs(): number;
  onThrow: (breakdown: ThrowBreakdown, kind: InputKind) => void;
  onAbort: (reason: 'early' | 'cancel') => void;
}

// --- Bildspeicher -----------------------------------------------------------

const BYTES: Record<number, number> = { 0x8229: 1, 0x822b: 2, 0x881a: 8, 0x8814: 16, 0x81a5: 2, 0x81a6: 4, 0x88f0: 4, 0x8cac: 4 };
let bytes = 0;

/** Zählt mit, was auf die Grafikkarte wandert. Muss vor dem ersten Kontext laufen. */
export const watchTextures = (): void => {
  const proto = window.WebGL2RenderingContext?.prototype;
  if (!proto) return;
  const bound = new WeakMap<WebGL2RenderingContext, Map<number, WebGLTexture | null>>();
  const units = new WeakMap<WebGL2RenderingContext, number>();
  const sizes = new WeakMap<WebGLTexture, number>();
  const { texStorage2D, texImage2D, bindTexture, activeTexture, deleteTexture } = proto;
  const slot = (gl: WebGL2RenderingContext, target: number): number => (units.get(gl) ?? 0) * 100_000 + target;
  const add = (gl: WebGL2RenderingContext, target: number, size: number, isNew: boolean): void => {
    const texture = bound.get(gl)?.get(slot(gl, target >= 0x8515 && target <= 0x851a ? 0x8513 : target));
    if (!texture) return;
    const old = sizes.get(texture) ?? 0;
    const next = isNew ? size : Math.max(old, size);
    sizes.set(texture, next);
    bytes += next - old;
  };
  proto.activeTexture = function (unit) {
    units.set(this, unit);
    activeTexture.call(this, unit);
  };
  proto.bindTexture = function (target, texture) {
    if (!bound.has(this)) bound.set(this, new Map());
    bound.get(this)?.set(slot(this, target), texture);
    bindTexture.call(this, target, texture);
  };
  proto.texStorage2D = function (target, levels, format, width, height) {
    add(this, target, width * height * (BYTES[format] ?? 4) * (levels > 1 ? 4 / 3 : 1) * (target === 0x8513 ? 6 : 1), true);
    texStorage2D.call(this, target, levels, format, width, height);
  };
  proto.texImage2D = function (this: WebGL2RenderingContext, ...args: unknown[]) {
    const [target, level, format, width, height] = args as number[];
    if (level === 0 && args.length >= 9) add(this, target, width * height * (BYTES[format] ?? 4), false);
    (texImage2D as (...all: unknown[]) => void).apply(this, args);
  } as typeof proto.texImage2D;
  proto.deleteTexture = function (texture) {
    if (texture) {
      bytes -= sizes.get(texture) ?? 0;
      sizes.delete(texture);
    }
    deleteTexture.call(this, texture);
  };
};

export const textureMb = (): number => bytes / 2 ** 20;

// --- Bildzeiten -------------------------------------------------------------

export interface FrameSummary {
  frames: number;
  median: number;
  p95: number;
  worst: number;
  /** Anteil der Bilder über 25 ms. */
  slow: number;
}

const SLOW_MS = 25;

export const summarise = (times: readonly number[]): FrameSummary => {
  const sorted = [...times].sort((a, b) => a - b);
  const at = (share: number): number => sorted[Math.min(Math.floor(sorted.length * share), sorted.length - 1)] ?? 0;
  return { frames: sorted.length, median: at(0.5), p95: at(0.95), worst: at(1), slow: sorted.filter((ms) => ms > SLOW_MS).length / Math.max(sorted.length, 1) };
};

interface Part {
  name: string;
  times: number[];
  stalls: number[];
  mb: number;
  calls: number;
  triangles: number;
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const partLine = ({ name, times, stalls, mb, calls, triangles }: Part): string => {
  const { frames, median, p95, worst, slow } = summarise(times);
  const blocked = stalls.length > 0 ? `${stalls.length}x, ${Math.round(stalls.reduce((sum, ms) => sum + ms, 0))} ms, max ${Math.round(Math.max(...stalls))}` : '–';
  return `${name}: ${frames} Bilder, Mitte ${median.toFixed(1)}, p95 ${p95.toFixed(1)}, max ${worst.toFixed(0)} ms, ${(100 * slow).toFixed(1)} % langsam | Blockaden ${blocked} | ${calls} Aufrufe, ${Math.round(triangles / 1000)}k Dreiecke, ${mb.toFixed(0)} MB`;
};

/** Grafikkarte, soweit der Browser sie nennt. */
const gpuName = (): string => {
  const gl = document.createElement('canvas').getContext('webgl');
  const info = gl?.getExtension('WEBGL_debug_renderer_info');
  const name = gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '?';
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return name;
};

const deviceLine = (): string => {
  const { deviceMemory, hardwareConcurrency } = navigator as Navigator & { deviceMemory?: number };
  return `${gpuName()} | ${window.innerWidth}x${window.innerHeight} @${window.devicePixelRatio} | ${hardwareConcurrency} Kerne, ${deviceMemory ?? '?'} GB`;
};

// --- Ablauf -----------------------------------------------------------------

const THROWS = 50;

/** Fährt einen festen Ablauf und zeigt das Ergebnis als Text. Verschickt wird nichts. */
export const runMeasurement = async (port: MeasurePort): Promise<void> => {
  // `?messen=wurf` überspringt die Bildzeiten.
  if (new URLSearchParams(window.location.search).get('messen') === 'wurf') return logThrows(port, `Dart Strike ${t.version}, ${deviceLine()}`);
  const parts: Part[] = [];
  let part: Part | null = null;
  let last = 0;
  const frame = (now: number): void => {
    if (part) {
      if (last) part.times.push(now - last);
      const { calls, triangles } = port.drawn;
      Object.assign(part, { mb: Math.max(part.mb, textureMb()), calls: Math.max(part.calls, calls), triangles: Math.max(part.triangles, triangles) });
    }
    last = now;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  if (typeof PerformanceObserver !== 'undefined' && PerformanceObserver.supportedEntryTypes.includes('longtask')) {
    new PerformanceObserver((list) => part?.stalls.push(...list.getEntries().map((entry) => entry.duration))).observe({ type: 'longtask' });
  }
  const label = h('p', { class: 'measure__now', role: 'status' });
  document.body.append(label);
  const during = async (name: string, ms: number, act: () => void = () => undefined): Promise<void> => {
    label.textContent = t.running(name);
    parts.push((part = { name, times: [], stalls: [], mb: 0, calls: 0, triangles: 0 }));
    act();
    await sleep(ms);
    part = null;
    last = 0;
  };
  /** Drei Würfe mit vollem Ausholen, danach der ganze Zug des Gegners. */
  const throwVisit = async (): Promise<void> => {
    for (let dart = 0; dart < 3; dart += 1) {
      for (let wait = 0; !port.canHold && wait < 60; wait += 1) await sleep(100);
      port.hold();
      await sleep(1000);
      port.release();
      await sleep(700);
    }
  };

  await sleep(4000);
  await during(t.home, 6000);
  await during(t.openMatch, 5000, () => port.play({ format: x01Format(501, 'double'), seats: [humanSeat('Du', 'owner'), botSeat('Mia', 'mia')] }));
  await during(t.firstThrow, 12_000, () => void throwVisit());
  await during(t.match, 14_000, () => void throwVisit());
  await during(t.openBar, 6000, () => port.go('bar'));
  await during(t.bar, 12_000);
  await during(t.home2, 3000, () => port.go('home'));
  await during(t.openBar2, 5000, () => port.go('bar'));
  port.go('home');
  label.remove();
  const saves = Array.from({ length: 5 }, () => port.saveMs());
  const text = [`Dart Strike ${t.version}, ${new Date().toISOString().slice(0, 16)}`, deviceLine(), `Grafik ${port.quality} | Speichern ${Math.max(...saves).toFixed(1)} ms`, ...parts.map(partLine)].join('\n');
  report(text, () => logThrows(port, text));
};

const report = (text: string, more?: () => void): void => {
  const area = h('textarea', { readOnly: true, rows: 12, value: text, 'aria-label': t.result });
  const copy = h('button', { type: 'button', class: 'primary' }, t.copy);
  copy.addEventListener('click', () => {
    area.select();
    const done = (): void => void (copy.textContent = t.copied);
    navigator.clipboard?.writeText(text).then(done, () => document.execCommand('copy') && done());
  });
  const box = h(
    'section',
    { class: 'measure', 'aria-label': t.result },
    h('h2', {}, t.result),
    h('p', {}, more ? t.explain : t.thanks),
    area,
    h('div', { class: 'measure__row' }, copy, more !== undefined && h('button', { type: 'button', onclick: () => (box.remove(), more()) }, t.throwNow(THROWS)), h('button', { type: 'button', onclick: () => window.location.assign(window.location.pathname) }, t.close))
  );
  document.body.append(box);
};

const mean = (values: readonly number[]): number => values.reduce((sum, value) => sum + value, 0) / Math.max(values.length, 1);

/** Fasst zusammen, wie jemand wirklich wirft. Daran lassen sich die Musterspieler in tools/balance eichen. */
export const throwLines = (all: readonly { kind: InputKind; breakdown: ThrowBreakdown }[], aborts: { early: number; cancel: number }): string[] =>
  (['touch', 'mouse', 'key'] as const).flatMap((kind) => {
    const own = all.filter((entry) => entry.kind === kind).map(({ breakdown }) => breakdown);
    if (own.length === 0) return [];
    const raw = own.map(({ timing }) => timing.rawMs);
    const middle = [...raw].sort((a, b) => a - b)[raw.length >> 1];
    const size = (pick: (b: ThrowBreakdown) => { x: number; y: number }): number => mean(own.map((b) => Math.hypot(pick(b).x, pick(b).y)));
    const sway = size((b) => b.swayMm);
    const left = size((b) => b.leftMm ?? b.swayMm);
    return [
      `${kind}: ${own.length} Würfe, Loslassen Mitte ${middle.toFixed(0)} ms, Streuung ${Math.sqrt(mean(raw.map((ms) => (ms - mean(raw)) ** 2))).toFixed(0)} ms, Schwanken ${sway.toFixed(1)} mm, davon übrig ${left.toFixed(1)} mm`,
      `Zeiten ${raw.map((ms) => ms.toFixed(0)).join(' ')}`
    ];
  }).concat(`Abgebrochen: ${aborts.early} zu kurz, ${aborts.cancel} weggezogen`);

const logThrows = (port: MeasurePort, before: string): void => {
  const all: { kind: InputKind; breakdown: ThrowBreakdown }[] = [];
  const aborts = { early: 0, cancel: 0 };
  const label = h('p', { class: 'measure__now', role: 'status' }, t.count(0, THROWS));
  const finish = h('button', { type: 'button', class: 'measure__stop' }, t.finish);
  document.body.append(label, finish);
  const end = (): void => {
    port.onThrow = port.onAbort = () => undefined;
    label.remove();
    finish.remove();
    report([before, ...throwLines(all, aborts)].join('\n'));
  };
  finish.addEventListener('click', end);
  port.onThrow = (breakdown, kind) => {
    all.push({ kind, breakdown });
    label.textContent = t.count(all.length, THROWS);
    if (all.length >= THROWS) end();
  };
  port.onAbort = (reason) => void (aborts[reason] += 1);
  port.play({ format: { mode: 'practice', legsToWin: 1 }, seats: [humanSeat('Du', 'owner')] });
};

