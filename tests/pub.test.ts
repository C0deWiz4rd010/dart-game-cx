import { describe, expect, it } from 'vitest';
import { settle } from '../src/game/album/award';
import { recordOf } from '../src/game/album/rivals';
import { CAT_SPOTS, PETS_FOR_GIFT, nextNap } from '../src/game/bar/cat';
import { Chatter } from '../src/game/bar/Chatter';
import { DECOR, withDecor } from '../src/game/bar/decor';
import { PRESS_PLACE } from '../src/game/bar/pressWall';
import { EVENINGS, EVENING_PLACES, birthdayOf, eveningAt, quizAt } from '../src/game/bar/evenings';
import { PUB, clearance, findPath } from '../src/game/bar/floor';
import { PLACES, footprint } from '../src/game/bar/guests';
import { BAR_PLACES, inReach } from '../src/game/bar/places';
import { parsePub, pubOf } from '../src/game/bar/pub';
import { headingTo } from '../src/game/bar/Walker';
import { pubGuests, visitorOf } from '../src/game/career/calls';
import type { FigureId } from '../src/game/characters/figures';
import { createRng } from '../src/game/rules/rng';
import { defaultSave, parseSave, type SaveV2 } from '../src/game/save/schema';
import { eveningTalks, eveningsText as eveningsDe } from '../src/ui/texts/evenings';
import { rumours } from '../src/ui/texts/rumours';
import { talks } from '../src/ui/texts/talks';

const full = withDecor({ ...PUB, pillars: [...PUB.pillars, ...PLACES.map(footprint)] }, DECOR);
const CAT_R = 0.13;
const days = Array.from({ length: 120 }, (_, i) => new Date(2027, 0, 1 + i, 20));

describe('Kater Triple', () => {
  it('kommt an jeden Lieblingsplatz, auch bei vollem Haus', () => {
    for (const { id, hop } of CAT_SPOTS) {
      expect(clearance(full, hop, CAT_R), id).toBeGreaterThanOrEqual(0);
      const end = findPath(full, CAT_SPOTS[2].hop, hop, CAT_R).pop() ?? CAT_SPOTS[2].hop;
      expect(Math.hypot(end.x - hop.x, end.z - hop.z), id).toBeLessThan(0.05);
    }
  });

  it('bleibt nie zweimal am selben Platz und meidet besetzte', () => {
    const { next } = createRng(5);
    let last: (typeof CAT_SPOTS)[number]['id'] | null = null;
    for (let i = 0; i < 200; i += 1) {
      const { spot, doing, ms } = nextNap(last, next, ({ id }) => id !== 'wurf');
      expect(spot.id).not.toBe(last);
      expect(spot.id).not.toBe('wurf');
      expect(spot.doing).toContain(doing);
      expect(ms).toBeGreaterThanOrEqual(10000);
      last = spot.id;
    }
    expect(nextNap(null, next, () => false).spot.id).toBe('tresen');
  });
});

describe('Besondere Abende', () => {
  it('sind jeden dritten Tag, alle vier kommen vor', () => {
    const ids = days.map((day) => eveningAt(day, { games: 5, crown: false }));
    expect(ids.filter(Boolean)).toHaveLength(40);
    for (const id of EVENINGS) expect(ids.filter((entry) => entry === id)).toHaveLength(10);
    expect(eveningAt(days[0], { games: 0, crown: true })).toBeNull();
    // Steht man selbst im Palast, läuft das auch im Fernsehen.
    expect(eveningAt(days[1], { games: 5, crown: true })).toBe('fernsehen');
  });

  it('Geburtstag hat jemand, der da ist, den ganzen Tag dieselbe Person', () => {
    const here: FigureId[] = ['kalle', 'heinz', 'mia'];
    expect(new Set(days.map((day) => birthdayOf(day, here))).size).toBe(3);
    expect(birthdayOf(new Date(2027, 3, 2, 9), here)).toBe(birthdayOf(new Date(2027, 3, 2, 23), here));
    expect(birthdayOf(days[0], [])).toBeNull();
  });

  it.each([...Object.values(EVENING_PLACES), PRESS_PLACE])('$id ist erreichbar und wird dort auch angesprochen', (place) => {
    const { id, at, stand } = place;
    expect(clearance(full, stand)).toBeGreaterThanOrEqual(0);
    const end = findPath(full, { x: 0.55, z: 2.45 }, stand).pop();
    expect(end && Math.hypot(end.x - stand.x, end.z - stand.z)).toBeLessThan(0.01);
    const all = [...BAR_PLACES, place].map((entry) => ({ id: entry.id, at: entry.at, stand: entry.stand }));
    expect(inReach(all, stand, headingTo(stand, at))).toBe(id);
    for (const other of BAR_PLACES) expect(inReach(all, other.stand, headingTo(other.stand, other.at))).toBe(other.id);
  });

  it('das Quiz mischt seine Antworten und hat zu jeder Frage drei verschiedene', () => {
    for (const day of days) expect([...quizAt(day, 20).order].sort()).toEqual([0, 1, 2]);
    expect(new Set(days.map((day) => quizAt(day, 20).order.indexOf(0))).size).toBe(3);
    const { questions } = eveningsDe;
    expect(questions.length).toBeGreaterThanOrEqual(20);
    for (const [ask, right, wrong, other, note] of questions) {
      expect(new Set([right, wrong, other]).size, ask).toBe(3);
      expect(Math.max(right.length, wrong.length, other.length), ask).toBeLessThanOrEqual(26);
      expect(ask.length + note.length, ask).toBeLessThanOrEqual(130);
    }
  });

  it('darüber wird zuerst geredet', () => {
    const here: FigureId[] = ['kalle', 'heinz', 'mia'];
    for (const id of EVENINGS) {
      const topics = eveningTalks(id, here);
      expect(topics.length).toBeGreaterThanOrEqual(3);
      for (const { who, lines } of topics) {
        expect(who[0]).not.toBe(who[1]);
        for (const [, text] of lines) expect(text.length, text).toBeLessThanOrEqual(48);
      }
      const chatter = new Chatter([...talks, ...topics], createRng(3).next);
      let event = null;
      while (event?.t !== 'line') event = chatter.step(1000, here);
      expect(topics.flatMap(({ lines }) => lines.map(([, text]) => text))).toContain(event.text);
    }
    expect(eveningTalks('quiz', ['kalle'])).toEqual([]);
  });
});

describe('Tresenklatsch', () => {
  const nameOf = (id: string): string => id;
  const after = (edit: (save: SaveV2) => void): SaveV2 => {
    const save = defaultSave();
    save.album = { rivals: { bruno: { met: 1, won: 1, lost: 0, high: 60, own: 140, stages: [1, 0, 0] } }, last: { id: 'bruno', won: true, high: 140 } } as never;
    edit(save);
    return save;
  };

  it('schweigt ohne letztes Match und redet sonst nie mit dem Gegner darüber', () => {
    expect(rumours(defaultSave(), ['kalle', 'heinz'], nameOf)).toEqual([]);
    const save = after(() => undefined);
    expect(recordOf(save, 'bruno').won).toBe(1);
    const list = rumours(save, ['kalle', 'heinz', 'bruno'], nameOf);
    expect(list.length).toBeGreaterThan(0);
    for (const { who, about, lines } of list) {
      expect(about).toBe(true);
      expect(who).not.toContain('bruno');
      for (const [, text] of lines) {
        expect(text.length, text).toBeLessThanOrEqual(48);
        expect(text).not.toMatch(/\{/);
      }
    }
  });

  it('ab und zu sitzt ein bekannter Turniergast dabei', () => {
    const save = defaultSave();
    const met = { met: 1, won: 0, lost: 1, high: 0, own: 0, stages: [0, 0, 0] };
    save.album = { rivals: { paul: met, gerda: met, willi: met } } as never;
    const seen = new Set<string>();
    for (let games = 0; games < 40; games += 1) {
      save.stats.legsWon = games;
      const who = visitorOf(save, games);
      if (!who) continue;
      seen.add(who);
      expect(pubGuests(save)).toContain(who);
    }
    expect(seen.size).toBeGreaterThanOrEqual(3);
    // Kron kommt erst, wenn ihr euch vertragen habt.
    expect(seen.has('kron')).toBe(false);
  });
});

describe('Was die Kneipe sich merkt', () => {
  it('übersteht Speichern und kaputte Angaben', () => {
    const pub = { pets: 4, nights: ['strom'], quiz: 2, breaths: 1, asked: '2027-01-01' };
    expect(parsePub(pub)).toEqual(pub);
    expect((parseSave({ ...JSON.parse(JSON.stringify(defaultSave())), pub }) as SaveV2).pub).toEqual(pub);
    expect(parsePub({ pets: -3, nights: ['a', 'a', 7], quiz: 'x' })).toEqual({ pets: 0, nights: ['a'], quiz: 0, breaths: 0 });
    expect(pubOf(defaultSave())).toEqual({ pets: 0, nights: [], quiz: 0, breaths: 0 });
  });

  it('gibt Bierdeckel für Kater, Abende, Quiz und Fensterscheibe', () => {
    const save = defaultSave();
    save.pub = { pets: PETS_FOR_GIFT, nights: ['strom', 'geburtstag', 'fernsehen'], quiz: 3, breaths: 3 };
    expect(settle(save, '2027-01-01')?.coasters).toEqual(['kater', 'abend-strom', 'abend-geburtstag', 'abend-fernsehen', 'quiz', 'scheibe']);
  });
});
