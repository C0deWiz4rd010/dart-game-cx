import { describe, expect, it } from 'vitest';
import { IDLE, STEP_S } from '../src/game/arcade/core';
import { SHEET_H, SHEET_W, SHOTS } from '../src/game/arcade/rennBogen';
import { lotteGhost, testDrive } from '../src/game/arcade/rennFahrer';
import { parseGhost, Rennen, TOP } from '../src/game/arcade/rennen';
import { FINISH, HALF_M, LANES, POST_R, ROADSIDE, SCENES, STAGE, TRACK, TRAFFIC, pieceAt } from '../src/game/arcade/rennStrecke';

const start = (easy = false): Rennen => {
  const game = new Rennen(easy);
  while (game.ready > 0) game.step(IDLE);
  return game;
};

describe('Rennsitz „Turbo 3000“', () => {
  it('führt durch alle drei Gegenden, ohne Sprung in der Straße', () => {
    expect(TRACK.length * 5).toBeGreaterThan(FINISH + 300);
    expect(SCENES.map((_, i) => pieceAt(i * STAGE * 2 + 10).scene)).toEqual([...SCENES]);
    for (let i = 1; i < TRACK.length; i += 1) {
      expect(Math.abs(TRACK[i].y - TRACK[i - 1].y)).toBeLessThan(1.6);
      expect(Math.abs(TRACK[i].curve - TRACK[i - 1].curve)).toBeLessThan(2);
    }
  });

  it('lässt immer eine Spur frei', () => {
    for (const car of TRAFFIC) {
      const near = TRAFFIC.filter(({ from }) => from >= car.from && from < car.from + 30);
      expect(new Set(near.flatMap(({ lane, shift }) => (shift ? [lane, shift.to] : [lane]))).size).toBeLessThan(3);
    }
  });

  it('stellt nichts auf die Fahrbahn', () => {
    for (const { x, kind } of ROADSIDE) expect(Math.abs(x) * HALF_M - (POST_R[kind] ?? 0)).toBeGreaterThan(HALF_M);
  });

  it('ist zu schaffen, aber nicht von allein', () => {
    const runs = [1, 2, 3].map((seed) => testDrive(0.8, seed));
    expect(runs.filter(({ at }) => at >= FINISH).length).toBeGreaterThanOrEqual(2);
    expect(testDrive(0.05, 1).at).toBeLessThan(FINISH);
    const lazy = start();
    while (!lazy.over) lazy.step(IDLE);
    expect(lazy.at).toBeLessThan(STAGE * 2);
  });

  it('fährt bei gleicher Eingabe immer gleich', () => {
    expect(testDrive(0.6, 4).score).toBe(testDrive(0.6, 4).score);
  });

  it('drückt in Kurven nach außen und bremst neben der Straße', () => {
    const game = start();
    game.at = TRACK.findIndex(({ curve }) => curve > 3) * 5 + 20;
    game.speed = TOP;
    game.rovers.length = 0;
    for (let i = 0; i < 50; i += 1) game.step(IDLE);
    expect(game.x).toBeLessThan(-0.2);
    game.x = -1.3;
    for (let i = 0; i < 60 && game.spin === 0; i += 1) game.step({ ...IDLE, x: 0 });
    expect(game.speed).toBeLessThan(TOP * 0.6);
  });

  it('füllt den Turbo im Windschatten und bei knappem Überholen', () => {
    const game = start();
    const car = game.rovers[0];
    game.rovers.length = 1;
    game.turbo = 0;
    game.at = car.at - 25;
    game.x = LANES[car.lane];
    game.speed = 45;
    for (let i = 0; i < 20; i += 1) game.step({ ...IDLE, point: { x: 0, y: 0 } });
    expect(game.isDrafting).toBe(true);
    expect(game.turbo).toBeGreaterThan(0.05);
    // Mit gut einem halben Meter Luft vorbei
    const before = game.turbo;
    for (let i = 0; i < 200 && !car.isPassed; i += 1) {
      game.x = car.x + (car.lane === 2 ? -1 : 1) * 0.38;
      game.step(IDLE);
    }
    expect(game.takeNews().some(({ id }) => id === 'near')).toBe(true);
    expect(game.turbo).toBeGreaterThan(before + 0.1);
  });

  it('zeichnet den Weg auf und liest ihn wieder ein', () => {
    const ghost = lotteGhost();
    expect(ghost.length).toBeGreaterThan(200);
    expect(JSON.stringify(ghost).length).toBeLessThan(2600);
    expect(parseGhost(JSON.parse(JSON.stringify(ghost)))).toEqual(ghost);
    expect(parseGhost([1600, 3200, 1600, 4800])).toBeUndefined();
    expect(parseGhost('quatsch')).toBeUndefined();
    const game = new Rennen(false, ghost, 'LOTTE');
    while (game.time * STEP_S < 12) game.step(IDLE);
    expect(game.rival?.at).toBeGreaterThan(200);
  });

  it('hat für jedes Bild einen eigenen Platz im Bogen', () => {
    const cells = Object.values(SHOTS);
    for (const [i, a] of cells.entries()) {
      expect(a.x + a.w).toBeLessThanOrEqual(SHEET_W);
      expect(a.y + a.h).toBeLessThanOrEqual(SHEET_H);
      for (const b of cells.slice(i + 1)) expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h).toBe(false);
    }
  });
});
