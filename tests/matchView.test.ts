import { describe, expect, it } from 'vitest';
import { createMatch, reduce, type FlowDeps, type FlowEvent, type MatchState } from '../src/game/flow/matchFlow';
import { CHALLENGE_FORMAT, CLOCK_FORMAT, CRICKET_FORMAT, FINISH_FORMAT, botSeat, engineFor, humanSeat, matchConfig, x01Format } from '../src/game/flow/matchSetup';
import { aimPoint, fieldById, type FieldId } from '../src/game/rules/board';
import type { MatchFormat } from '../src/game/flow/modeEngine';
import type { SettledThrow } from '../src/game/throw/settleLanding';
import { finishTip, hitPop, hudModel, messageFor, soloWin } from '../src/ui/hud/matchView';
import { isStrongVisit, resultRows, visitLine } from '../src/ui/hud/modeView';
import type { FinishState } from '../src/game/flow/modes/finishMode';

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
    const before = state;
    state = step.state;
    for (const effect of step.effects) {
      const message = messageFor(effect, state, '', before);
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
    expect(hudModel(match.state).plaque.info).toMatch(/ · 45 s · 9 Darts$/);
  });
});

describe('Anzeige der übrigen Modi', () => {
  it('hebt auf der Tafel nur starke Aufnahmen hervor, die auch zählen', () => {
    expect([99, 100, 180].map((score) => isStrongVisit('x01', score, false))).toEqual([false, true, true]);
    expect(isStrongVisit('x01', 140, true)).toBe(false);
    expect(isStrongVisit('clock', 120, false)).toBe(false);
  });

  it('nennt bei Rund um die Uhr die nächste Zahl und keine Punkte', () => {
    const match = play(CLOCK_FORMAT);
    expect(hudModel(match.state).sides[0]).toMatchObject({ score: '1', note: '0 von 21' });
    match.throwAt('S1', 'T2', 'S20');
    const { sides, sum, tally } = hudModel(match.state);
    expect(sides[0]).toMatchObject({ score: '3', note: '2 von 21' });
    expect([sum, tally]).toEqual(['', null]);
    expect(match.messages).toEqual(['dart: 1 getroffen, weiter mit 2', 'dart: 2 getroffen, weiter mit 3', 'dart: Einfach 20']);
    expect(visitLine(match.state, 0, 27, false, ['1', 'T2', '20'])).toEqual({ score: '1 T2 20', rest: '3' });
    expect(soloWin(match.state)).toBe('Einmal rum!');
  });

  it('führt bei Cricket eine Tafel mit Marken und Punkten', () => {
    const match = play(CRICKET_FORMAT, [humanSeat('Lena', 'owner'), botSeat('Heinz', 'heinz')]);
    match.throwAt('S20', 'D20', 'S20');
    expect(match.messages).toEqual(['dart: 20: 1 von 3', 'dart: 20 ist zu', 'dart: Einfach 20 · +20']);
    const { sides, tally } = hudModel(match.state);
    expect(sides[0]).toMatchObject({ score: '20', note: '1 von 7 zu' });
    expect(tally?.map(({ number }) => number)).toEqual(['20', '19', '18', '17', '16', '15', 'Bull']);
    expect(tally?.[0]).toEqual({ number: '20', marks: [3, 0], dead: false });
    expect(resultRows(match.state)).toEqual([['Punkte', '20', '0'], ['Geschlossen', '1 von 7', '0 von 7']]);
  });

  it('sagt bei Cricket, wenn ein Feld nicht zählt', () => {
    const match = play(CRICKET_FORMAT, [humanSeat('Lena', 'owner'), botSeat('Heinz', 'heinz')]);
    match.throwAt('S5');
    expect(match.messages).toEqual(['dart: Einfach 5 zählt hier nicht']);
  });

  it('zeigt im Finish-Training Aufgabe, Weg und Ergebnis', () => {
    const match = play(FINISH_FORMAT);
    const { visit } = match.state.mode as FinishState;
    expect(hudModel(match.state)).toMatchObject({ plaque: { info: 'Finish 1 von 10', round: { at: 1, of: 10 } }, tip: `D${visit.rest / 2}` });
    expect(hudModel(match.state).sides[0].score).toBe(String(visit.rest));
    match.throwAt(`D${visit.rest / 2}` as FieldId);
    expect(match.messages).toContain('legWin: Geschafft! / mit 1 Dart');
    match.next();
    match.throwAt('MISS', 'MISS', 'MISS');
    expect(match.messages.some((text) => text.startsWith('visitTotal: Nicht geschafft'))).toBe(true);
    expect(resultRows(match.state)).toEqual([['Geschafft', '1 von 10']]);
  });
});

describe('Punkte am Einschlag', () => {
  const start = createMatch(matchConfig(x01Format(301, 'single'), [humanSeat('Lena', 'owner')], 7), { engine: engineFor('x01'), planBotDart: () => hit('S1') });

  it('zeigt Punkte, je nach Treffer größer', () => {
    expect(hitPop(hit('S20').settled, start)).toEqual({ text: '20', level: 0 });
    expect(hitPop(hit('D16').settled, start)).toEqual({ text: '32', level: 1 });
    expect(hitPop(hit('T20').settled, start)).toEqual({ text: '60', level: 2 });
  });

  it('zeigt vor dem Doppel-In nur das Feld, denn Punkte gibt es noch keine', () => {
    const shut = { ...start, outcome: { verdict: { kind: 'miss' }, visitOver: false, unitWonBy: null } } as unknown as typeof start;
    expect(hitPop(hit('T20').settled, shut)).toEqual({ text: 'T20', level: 0 });
  });

  it('schweigt bei Abprallern und Fehlwürfen', () => {
    expect(hitPop({ ...hit('T20').settled, kind: 'bounce' }, start)).toBeNull();
    expect(hitPop({ ...hit('S20').settled, kind: 'off' }, start)).toBeNull();
  });

  it('nennt das Feld, wo es keine Punkte gibt', () => {
    const cricket = createMatch(matchConfig(CRICKET_FORMAT, [humanSeat('Lena', 'owner')], 7), { engine: engineFor('cricket'), planBotDart: () => hit('S1') });
    expect(hitPop(hit('T20').settled, cricket)?.text).toBe('T20');
  });
});
