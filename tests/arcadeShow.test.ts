import { describe, expect, it } from 'vitest';
import { DotScreen, type Notice } from '../src/game/flow/dotScreen';
import { LightDesk } from '../src/game/flow/lightShow';
import { createMatch, type FlowEffect, type MatchState } from '../src/game/flow/matchFlow';
import { engineFor, humanSeat, matchConfig, x01Format } from '../src/game/flow/matchSetup';
import type { X01State } from '../src/game/flow/modes/x01Mode';
import { ArcadeShow } from '../src/ui/hud/arcadeShow';

/** Was der Automat zu einem Ereignis zeigt. */
const told = (effect: FlowEffect, change: (state: MatchState) => MatchState = (state) => state): Notice | null => {
  const screen = new DotScreen();
  let last: Notice | null = null;
  screen.tell = (notice) => void (last = notice);
  const state = createMatch(matchConfig({ ...x01Format(301, 'single', 1), board: 'soft' }, [humanSeat('Mara', 'owner'), humanSeat('Kai', 'guest')], 7), { engine: engineFor('x01'), planBotDart: () => { throw new Error('kein Bot am Tisch'); } });
  new ArcadeShow(new LightDesk(), screen).on(effect, change(state));
  return last;
};
const closed = (score: number): string | undefined => told({ t: 'visitClosed', seat: 0, score, bust: false })?.scene;
const rests = (...list: number[]) => (state: MatchState): MatchState => ({ ...state, dartInVisit: 0, mode: { ...(state.mode as X01State), rests: list } });
const turn: FlowEffect = { t: 'phase', phase: 'aiming' };

describe('Filme auf der Anzeige des Automaten', () => {
  it('besondere Aufnahmen bekommen ihren eigenen Auftritt, gewöhnliche keinen', () => {
    expect([180, 140, 111, 100, 26, 66, 7].map(closed)).toEqual(['max', 'flammen', 'schnaps', 'flammen', 'fruehstueck', 'schnaps', 'schnecke']);
    expect([0, 45, 60].map(closed)).toEqual([undefined, undefined, undefined]);
  });

  it('zeigt den Ausweg, wenn es in dieser Aufnahme auf null geht, und beim letzten Dart den Herzschlag', () => {
    expect(told(turn, rests(20, 200))).toMatchObject({ scene: 'puls' });
    const way = told(turn, rests(100, 200));
    expect(way?.scene).toBe('weg');
    expect(way?.extra?.split(' ').length).toBeGreaterThan(1);
  });

  it('kündigt jeden Spieler anders an und zeigt alle paar Runden das Wettrennen', () => {
    const at = (visitNo: number) => told(turn, (state) => ({ ...rests(250, 200)(state), visitNo, seat: visitNo % 2 }));
    expect([0, 1, 2].map((n) => at(n)?.scene)).toEqual(['laster', 'ufo', 'schieber']);
    const race = at(6);
    expect(race?.scene).toBe('rennen');
    expect(race?.text).toBe('Kai führt');
    expect(race?.runners?.map(({ name }) => name)).toEqual(['Mara', 'Kai']);
  });

  it('jubelt mit dem Sieger', () => expect(told({ t: 'matchWon', seat: 1 })).toMatchObject({ scene: 'pokal', text: 'Kai gewinnt!' }));
});
