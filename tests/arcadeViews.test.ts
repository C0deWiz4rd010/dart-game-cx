import { describe, expect, it } from 'vitest';
import { LightDesk } from '../src/game/flow/lightShow';
import { createMatch, reduce, type FlowDeps, type FlowEffect, type MatchState } from '../src/game/flow/matchFlow';
import { arcadeModeFormat, botSeat, engineFor, humanSeat, matchConfig } from '../src/game/flow/matchSetup';
import type { ArcadeModeId } from '../src/game/flow/modeEngine';
import { ARCADE_ENGINES } from '../src/game/flow/modes/arcadeModes';
import type { JackpotState } from '../src/game/flow/modes/jackpotMode';
import type { KillerState } from '../src/game/flow/modes/killerMode';
import type { MemoryState } from '../src/game/flow/modes/memoryMode';
import { aimPoint, fieldById } from '../src/game/rules/board';
import type { SettledThrow } from '../src/game/throw/settleLanding';
import { bankLabel, lightsOf } from '../src/ui/hud/arcadeViews';
import { formatName, hitPop, hudModel, messageFor } from '../src/ui/hud/matchView';
import { resultRows } from '../src/ui/hud/modeView';
import { crewFor } from '../src/ui/screens/setup';
import { bestRows } from '../src/ui/screens/statsView';
import { defaultSave } from '../src/game/save/schema';

const hit = (id: string): SettledThrow => ({
  aim: aimPoint(id), settled: { kind: 'stuck', point: aimPoint(id), field: fieldById(id), score: fieldById(id).score } as SettledThrow['settled'], flightMs: 200, breakdown: null
});
const DUO = [humanSeat('Du', 'owner'), botSeat('Kalle', 'kalle')];

const play = (mode: ArcadeModeId, seats = DUO) => {
  const deps: FlowDeps = { engine: engineFor(mode), planBotDart: () => hit('S1') };
  let state: MatchState = createMatch(matchConfig(arcadeModeFormat(mode), seats, 7), deps);
  let said: string[] = [];
  const send = (event: Parameters<typeof reduce>[1]): FlowEffect[] => {
    const before = state;
    const step = reduce(state, event, deps);
    state = step.state;
    said = step.effects.flatMap((effect) => messageFor(effect, state, '', before)?.text ?? []);
    return step.effects;
  };
  send({ t: 'start' });
  return {
    send,
    get state() { return state; },
    throwAt(id: string): string {
      send({ t: 'holdStart' });
      send({ t: 'release', settled: hit(id) });
      send({ t: 'landed', throwId: state.throwId });
      return said[0] ?? '';
    },
    next: () => void send({ t: 'continue' }),
    get said() { return said; }
  };
};

describe('Anzeige der Automatenspiele', () => {
  it.each(Object.keys(ARCADE_ENGINES) as ArcadeModeId[])('%s hat Name, Punktstand, Meldung und Ergebniszeilen ohne Lücken', (mode) => {
    const game = play(mode, mode === 'bomb' ? [DUO[0]] : DUO);
    const before = hudModel(game.state);
    expect(before.title).not.toBe('');
    expect(before.title).not.toBe(mode);
    expect(before.info).not.toBe('');
    expect(before.tip.length).toBeLessThan(31);
    const text = game.throwAt('T20');
    const after = hudModel(game.state);
    for (const line of [text, after.title, after.info, after.tip, ...after.sides.flatMap(({ score, note }) => [score, note]), ...resultRows(game.state).flat()]) {
      expect(line).not.toMatch(/undefined|null|NaN|Infinity/);
    }
    expect(text).not.toBe('');
    expect(resultRows(game.state).every((row) => row.length === game.state.seats.length + 1)).toBe(true);
    expect(formatName(`${mode}:soft`)).toBe(before.title);
  });

  it('Jackpot: Der Knopf nennt den Topf, danach sagt die Meldung, was gesichert ist', () => {
    const game = play('jackpot');
    const safe = `S${(game.state.mode as JackpotState).order[19]}`;
    expect(bankLabel(game.state)).toBe('');
    game.throwAt(safe);
    expect(hitPop(hit(safe).settled, game.state)?.text).toBe(`+${safe.slice(1)}`);
    game.next();
    expect(bankLabel(game.state)).toBe(`${safe.slice(1)} sichern`);
    game.send({ t: 'bank' });
    expect(game.said[0]).toMatch(/gesichert$/);
    expect(bankLabel(game.state)).toBe('');
  });

  it('Killer: erst scharf, dann verlieren andere Leben', () => {
    const game = play('killer');
    const [mine, his] = (game.state.mode as KillerState).own;
    expect(hudModel(game.state).tip).toBe(`Deine Zahl: ${mine}`);
    expect(game.throwAt(`T${mine}`)).toBe('Jetzt bist du scharf!');
    game.next();
    expect(hudModel(game.state).tip).toBe(`Jagd: ${his}`);
    expect(game.throwAt(`T${his}`)).toBe('Kalle verliert 3 Leben');
    game.next();
    expect(game.throwAt(`D${his}`)).toBe('Kalle ist raus!');
  });

  it('Merk dir das: Die Folge ist nur zu sehen, wenn man selbst dran ist', () => {
    const game = play('memory');
    expect(lightsOf(game.state)?.targets.length).toBeGreaterThan(0);
    expect(hudModel(game.state).tip).toBe('Gut merken …');
    game.send({ t: 'tick', dtMs: 10_000 });
    expect(hudModel(game.state).tip).toMatch(/^Wirf Nr\. \d$/);
    const { order } = game.state.mode as MemoryState;
    for (const id of order.slice(0, 3)) {
      game.throwAt(`S${id}`);
      game.next();
    }
    game.next();
    expect(game.state.seats[game.state.seat].kind).toBe('bot');
    expect(lightsOf(game.state)?.targets).toEqual([]);
  });

  it('Farben der Lampen bleiben auch mit der Farbenblind-Palette verschieden', () => {
    const desk = new LightDesk();
    for (const safe of [false, true]) {
      desk.colourblind = safe;
      const colours = (['danger', 'good', 'zone'] as const).map((tint) => desk.tintColour(tint).join());
      expect(new Set(colours).size).toBe(3);
    }
  });

  it('Die Runde passt sich dem Modus an, ohne die Auswahl zu verlieren', () => {
    const solo = { kind: 'solo' as const, rivals: ['mia'], people: 2 };
    expect(crewFor(solo, 'duel').kind).toBe('rivals');
    expect(crewFor({ ...solo, kind: 'rivals' }, 'team').kind).toBe('solo');
    expect(crewFor({ ...solo, kind: 'people' }, 'team').kind).toBe('people');
    expect(crewFor(solo, undefined)).toBe(solo);
  });

  it('Bestwerte stehen in der passenden Einheit', () => {
    const save = defaultSave();
    save.bests = { 'bomb:soft': 12, 'ladder:soft': 14, 'jackpot:soft': 300 };
    expect(bestRows(save)).toEqual([['Bombe', '12 Drähte'], ['Jackpot', '300 Punkte'], ['Leiter und Rutsche', '14 Darts']]);
  });
});
