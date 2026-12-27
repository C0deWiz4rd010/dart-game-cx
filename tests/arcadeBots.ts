import { createRng, type Rng } from '../src/game/rules/rng';
import { IDLE, type Pad, type Game } from '../src/game/arcade/core';
import { Weltraum, SHIP_Y } from '../src/game/arcade/weltraum';
import { Keksklau, HOLE, isWall, COLS } from '../src/game/arcade/keksklau';
import { Faustkoenig } from '../src/game/arcade/faustkoenig';
import { Blocksturz, WELL_H, WELL_W } from '../src/game/arcade/blocksturz';
const pad = (p: Partial<Pad>): Pad => ({ ...IDLE, ...p });
export const bots = {
  weltraum: (g: Weltraum, skill: number, rng: Rng): Pad => {
    const danger = g.bombs.filter((b) => b.y > SHIP_Y - 45 && Math.abs(b.x - g.ship.x) < 12).concat(g.foes.filter((f) => f.mode === 'dive' && f.y > SHIP_Y - 60 && Math.abs(f.x - g.ship.x) < 16) as never);
    if (danger.length && rng.next() < skill) return pad({ a: true, x: danger[0].x > g.ship.x ? -1 : 1 });
    const goal = g.boss ?? g.foes.slice().sort((a, b) => b.y - a.y)[0]; const dx = (goal?.x ?? 80) - g.ship.x;
    return pad({ a: true, x: Math.abs(dx) < 3 ? 0 : dx > 0 ? 1 : -1 });
  },
  keks: (g: Keksklau, skill: number): Pad => {
    // Breitensuche zum nächsten Keks oder heim, weit weg von wachen Geräten
    const { mouse } = g; const bad = new Set<number>();
    for (const one of g.gadgets) if (!one.asleep && one.dizzy === 0 && g.milkLeft === 0) for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) if (Math.abs(dr) + Math.abs(dc) <= (skill > 0.5 ? 2 : 1)) bad.add((one.r + dr) * COLS + one.c + dc);
    const full = g.sack >= (skill > 0.5 ? 10 : 6) || g.cookies.size === 0;
    const start = mouse.p > 0.0 ? { c: mouse.c + mouse.dir.dc, r: mouse.r + mouse.dir.dr } : mouse;
    const seen = new Map<number, [number, number]>([[start.r * COLS + start.c, [0, 0]]]); let line: [number, number, [number, number]][] = [[start.c, start.r, [0, 0]]];
    for (const avoid of [true, false]) { seen.clear(); line = [[start.c, start.r, [0, 0]]]; seen.set(start.r * COLS + start.c, [0, 0]);
      while (line.length) { const next: typeof line = []; for (const [c, r, first] of line) { const key = r * COLS + c; if ((first[0] || first[1]) && (full ? c === HOLE.c && r === HOLE.r : g.cookies.has(key))) return pad({ x: first[0] as 0, y: first[1] as 0 });
        for (const [dc, dr] of [[0, -1], [-1, 0], [0, 1], [1, 0]] as const) { const k = (r + dr) * COLS + c + dc; if (isWall(c + dc, r + dr) || seen.has(k) || (avoid && bad.has(k))) continue; const f: [number, number] = first[0] || first[1] ? first : [dc, dr]; seen.set(k, f); next.push([c + dc, r + dr, f]); } } line = next; } }
    return IDLE;
  },
  faust: (g: Faustkoenig, skill: number, rng: Rng): Pad => {
    const { foe } = g; if (g.time % 2) return IDLE;
    const wait = 13 + (1 - skill) * 16 + rng.next() * 8; if (foe.mood === 'tell' && foe.t > Math.max(wait + (foe.feint > 0 ? foe.tell * 0.3 : 0), foe.tell - 20)) { const p = rng.next() < 0.45 + skill * 0.52 ? foe.punch : foe.shown; return p === 'links' ? pad({ x: 1 }) : p === 'rechts' ? pad({ x: -1 }) : pad({ y: 1 }); }
    if (foe.mood === 'open' && g.stance === 'ready') return g.stars > 0 ? pad({ b: true }) : pad({ a: true });
    return IDLE;
  },
  block: (() => { let plan: { x: number; turns: number } | null = null; let of: unknown = null; return (g: Blocksturz, skill: number, rng: Rng): Pad => {
    if (g.dart) return pad({ a: g.dart.t > 14 && Math.abs(g.pointer) < 0.35 - skill * 0.25 });
    if (g.time % 3) return IDLE;
    if (of !== g.stone) { of = g.stone; let best = Infinity; plan = { x: 4, turns: 0 }; let cells = g.stone.cells.map((c) => [...c] as [number, number]);
      for (let turns = 0; turns < 4; turns++) { for (let x = 0; x < WELL_W; x++) { if (!g.fits(cells, x, g.stone.y)) continue; let y = g.stone.y; while (g.fits(cells, x, y + 1)) y++;
          const full = (cx: number, cy: number): boolean => g.well[cy][cx] !== null || cells.some(([dx, dy]) => x + dx === cx && y + dy === cy);
          let holes = 0, tall = 0, rough = 0, last = -1, lines = 0; for (let cx = 0; cx < WELL_W; cx++) { let top = WELL_H; for (let cy = 0; cy < WELL_H; cy++) { if (full(cx, cy)) top = Math.min(top, cy); else if (top < cy) holes++; } const h = WELL_H - top; tall += h; if (last >= 0) rough += Math.abs(h - last); last = h; }
          for (let cy = 0; cy < WELL_H; cy++) if (Array.from({ length: WELL_W }, (_, cx) => full(cx, cy)).every(Boolean)) lines++;
          const cost = holes * 7 + tall * 0.5 + rough * 0.6 - lines * 8 + rng.next() * (1 - skill) * 40; if (cost < best) { best = cost; plan = { x, turns }; } }
        cells = cells.map(([x, y]) => [1 - y, x]); } }
    if (!plan) return IDLE; if (plan.turns > 0) { if (g.time % 6) return IDLE; plan.turns--; return pad({ a: true }); } const dx = plan.x - g.stone.x; if (dx) return g.time % 6 ? IDLE : pad({ x: Math.sign(dx) as 1 }); return g.time % 6 ? IDLE : pad({ b: true });
  }; })()
};
export const MAKE = { weltraum: (r: Rng, e: boolean) => new Weltraum(r, e), keks: (r: Rng, e: boolean) => new Keksklau(r, e), faust: (r: Rng, e: boolean) => new Faustkoenig(r, e), block: (r: Rng, e: boolean) => new Blocksturz(r, e) } as const;
export const play = (id: keyof typeof MAKE, seed: number, skill: number, easy: boolean, cap = 60 * 600): Game => { const g = MAKE[id](createRng(seed), easy); const r = createRng(seed + 99); while (!g.over && g.time < cap) g.step((bots[id] as never as (g: Game, s: number, r: Rng) => Pad)(g, skill, r)); return g; };
