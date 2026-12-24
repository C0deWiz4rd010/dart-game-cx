import { describe, expect, it } from 'vitest';
import { createMatch, reduce, type FlowDeps, type FlowEvent, type MatchState } from '../src/game/flow/matchFlow';
import { CHALLENGE_FORMAT, botSeat, engineFor, humanSeat, matchConfig, x01Format } from '../src/game/flow/matchSetup';
import { aimPoint, fieldById, type FieldId } from '../src/game/rules/board';
import type { MatchFormat } from '../src/game/flow/modeEngine';
import type { SettledThrow } from '../src/game/throw/settleLanding';
import { finishTip, hudModel, messageFor } from '../src/ui/hud/matchView';

const hit = (id: FieldId): SettledThrow => ({
  aim: aimPoint(id),
  settled: { kind: 'stuck', point: aimPoint(id), field: fieldById(id), score: fieldById(id).score } as SettledThrow['settled'],
  flightMs: 200,
  breakdown: null
});

const play = (format: MatchFormat, seats = [humanSeat('Lena', 'owner')]) => {
  const deps: FlowDeps = { engine: engineFor(format.mode), planBotDart: () => hit('S1') };
  let state: MatchState = createMatch(matchConfig(format, seats, 7), deps);
  const messages: string[] = [];
  const send = (event: FlowEvent): void => {
    const step = reduce(state, event, deps);
    state = step.state;
    for (const effect of step.effects) {
      const message = messageFor(effect, state);
      if (message) messages.push(`${message.kind}: ${message.text}${message.sub ? ` / ${message.sub}` : ''}`);
    }
  };
  send({ t: 'start' });
  return {
    messages,
    get state() {
      return state;
    },
    throwAt(...fields: FieldId[]) {
      for (const id of fields) {
        send({ t: 'holdStart' });
        send({ t: 'release', settled: hit(id) });
        send({ t: 'landed', throwId: state.throwId });
        send({ t: 'continue' });
      }
    },
    next: () => send({ t: 'continue' })
  };
};

describe('Match-Anzeige', () => {
  it('zeigt Finish-Wege erst, wenn sie möglich sind', () => {
    const match = play(x01Format(301, 'double'));
    expect(finishTip(match.state)).toBe('');
    match.throwAt('T20', 'T20', 'S1');
    match.next();
    expect(hudModel(match.state).sides[0].score).toBe('180');
    match.throwAt('S20', 'S20');
    expect(finishTip(match.state)).toBe('');
    match.throwAt('S20');
    match.next();
    expect(finishTip(match.state)).toBe('T20  20  D20');
    expect(match.messages).toContain('finishChance: 120 zum Sieg / T20  20  D20');
  });

  it('meldet Überworfen mit Grund und zeigt die Summe 0', () => {
    const match = play(x01Format(170, 'double'));
    match.throwAt('T20', 'T20', 'S20');
    match.next();
    match.throwAt('T20');
    expect(match.messages[match.messages.length - 1]).toBe('bust: Überworfen! / Zu viele Punkte');
    expect(hudModel(match.state).sum).toBe('0');
    expect(hudModel(match.state).sides[0].score).toBe('30');
  });

  it('meldet 180 statt der einfachen Summe', () => {
    const match = play(x01Format(501, 'double'));
    match.throwAt('T20', 'T20', 'T20');
    expect(match.messages[match.messages.length - 1]).toBe('oneEighty: 180! / Rest 321');
    match.next();
    match.throwAt('S1', 'S1', 'S1');
    expect(match.messages[match.messages.length - 1]).toBe('visitTotal: 3 Punkte / Rest 318');
  });

  it('meldet Leg und Sieg mit Namen', () => {
    const match = play(x01Format(170, 'double', 2), [humanSeat('Lena', 'owner'), botSeat('Kalle', 'kalle')]);
    match.throwAt('T20', 'T20', 'D25');
    expect(match.messages[match.messages.length - 1]).toBe('legWin: Leg für Lena / mit 3 Darts');
    expect(hudModel(match.state).sides.map((side) => side.units)).toEqual([1, 0]);
  });

  it('nennt in der Challenge Ziel, Zeit und Darts', () => {
    const match = play(CHALLENGE_FORMAT);
    expect(hudModel(match.state).info).toMatch(/ · 45 s · 9 Darts$/);
  });
});
