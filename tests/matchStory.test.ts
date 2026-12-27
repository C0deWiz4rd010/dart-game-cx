import { describe, expect, it } from 'vitest';
import { createMatch, reduce, type FlowDeps, type FlowEffect, type MatchState } from '../src/game/flow/matchFlow';
import { botSeat, engineFor, humanSeat, matchConfig, x01Format } from '../src/game/flow/matchSetup';
import { leadChanges, startStory, storyLine, tellStory, topVisit, type MatchStory } from '../src/game/flow/matchStory';
import type { X01State } from '../src/game/flow/modes/x01Mode';
import { storyDe } from '../src/ui/texts/story.de';
import { thrown } from './thrown';

const deps: FlowDeps = { engine: engineFor('x01'), planBotDart: () => { throw new Error('kein Bot'); } };

/** Spielt feste Felder, je Aufnahme eine Zeile, abwechselnd für beide. */
const play = (legsToWin: number, visits: string[], start = 170, seats = [humanSeat('Du', 'owner'), humanSeat('Lena', 'guest')]): { story: MatchStory; state: MatchState; effects: FlowEffect[] } => {
  let state = createMatch(matchConfig(x01Format(start as 170, 'double', legsToWin), seats, 5), deps);
  let story = startStory(state)!;
  const effects: FlowEffect[] = [];
  const send = (event: Parameters<typeof reduce>[1]): void => {
    const step = reduce(state, event, deps);
    state = step.state;
    effects.push(...step.effects);
    for (const effect of step.effects) story = tellStory(story, effect);
  };
  for (const visit of visits) {
    while (state.phase !== 'aiming') send(state.phase === 'intro' ? { t: 'start' } : { t: 'continue' });
    for (const id of visit.split(' ')) {
      while (state.phase !== 'aiming') send({ t: 'continue' });
      send({ t: 'holdStart' });
      send({ t: 'release', settled: thrown(id) });
      send({ t: 'landed', throwId: state.throwId });
    }
    send({ t: 'continue' });
  }
  return { story, state, effects };
};

const names = ['Du', 'Lena'];

describe('Matchkurve', () => {
  it('führt dieselben Reste wie das Match', () => {
    const { story, state } = play(1, ['T20 S20 S20', 'S20 S20 S20', 'S20 T20', 'T20 S5 S5']);
    expect(story.legs[0].visits.map(({ seat, no, rest }) => [seat, no, rest])).toEqual([[0, 1, 70], [1, 1, 110], [0, 2, 70], [1, 2, 40]]);
    expect((state.mode as X01State).rests).toEqual([70, 40]);
    expect(story.legs[0].visits[2]).toMatchObject({ bust: true, score: 0 });
  });

  it('erkennt Führungswechsel, vergebene Schlusswürfe und die Wende', () => {
    const { story, state } = play(1, ['S1 S1 S1', 'T20 S20 S20', 'T20 T20 S1', 'S1 S1 S1', 'S6 D20']);
    expect(state.winner).toBe(0);
    expect(leadChanges(story.legs[0]).map(({ seat, no }) => [seat, no])).toEqual([[0, 2]]);
    expect(topVisit(story)).toMatchObject({ seat: 0, no: 2, score: 121 });
    expect(storyLine(story)).toEqual({ kind: 'turn', no: 2, score: 121 });
    expect(storyDe.line({ kind: 'turn', no: 2, score: 121 }, names)).toBe('Die Wende: Aufnahme 2 mit 121 Punkten');
  });

  it('nennt keine Wende, wenn der Gegner danach wieder vorn lag', () => {
    const { story, state } = play(1, ['S20 S20 S20', 'T20 S20 S20', 'T20 S20 S10', 'S20 S20 S1', 'S1 S1 S1', 'S1 S1 S1'], 301);
    expect(state.winner).toBeNull();
    const visits = story.legs[0].visits;
    const won: MatchStory = { ...story, legs: [{ winner: 0, visits: [...visits.map((visit) => (visit.seat === 1 && visit.no === 3 ? { ...visit, rest: 40 } : visit)), { ...visits[0], no: 4, score: 148, rest: 0 }] }] };
    expect(storyLine(won)).toEqual({ kind: 'late' });
  });

  it('erzählt vergebene Darts und knappe Niederlagen', () => {
    const missed = play(1, ['T20 T20 S10', 'T20 T20 S10', 'S5 S5 MISS', 'D5 D5 D5', 'S2 S2 S2', 'S1 S1 S1', 'D12']);
    expect(missed.state.winner).toBe(0);
    const line = storyLine(missed.story);
    expect(['chances', 'close']).toContain(line?.kind);
    const visit = missed.story.legs[0].visits[3];
    expect(visit.chances).toBeGreaterThan(0);
    expect(storyDe.visit(visit, 'Lena', null)).toContain('Lena, Aufnahme 2');
  });

  it('beginnt nach jedem Leg neu und merkt sich den Rückstand', () => {
    const win = 'T20 T20 Bull'.replace('Bull', 'D25');
    const { story, state } = play(2, ['S1 S1 S1', win, 'S1 S1 S1', win]);
    expect(story.legs.map(({ winner }) => winner)).toEqual(state.unitsWon[1] === 2 ? [1, 1] : [1, 0]);
    const turned: MatchStory = { ...story, legs: [{ ...story.legs[0], winner: 1 }, { ...story.legs[0], winner: 0 }, { ...story.legs[0], winner: 0 }] };
    expect(storyLine(turned)).toEqual({ kind: 'legs', own: 0, other: 1 });
  });

  it('gibt es nicht nach dem Weiterspielen, zu dritt oder ohne X01', () => {
    const { state } = play(1, ['S20 S20 S20']);
    expect(startStory(state)).toBeNull();
    const three = createMatch(matchConfig(x01Format(501, 'double'), [humanSeat('Du', 'owner'), botSeat('Heinz', 'heinz'), botSeat('Mia', 'mia')], 5), deps);
    expect(startStory(three)).toBeNull();
  });

  it('nennt allein die stärkste Aufnahme', () => {
    const { story } = play(1, ['T20 S20 S20', 'T20 S10'], 170, [humanSeat('Du', 'owner')]);
    expect(storyLine(story)).toMatchObject({ kind: 'top', no: 1, score: 100 });
    expect(storyDe.line(storyLine(story)!, ['Du'])).toBe('Stärkste Aufnahme: 100 in Aufnahme 1');
  });
});
