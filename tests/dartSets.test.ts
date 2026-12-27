import { describe, expect, it } from 'vitest';
import { BARREL_OUTLINES, DART_SETS, FLIGHT_SHAPES, SHAFT_SHAPES, dartSetById, type Surface } from '../src/game/darts/catalogue';
import { addDart, addLeg, addVisit, emptySetStats, mergeSetStats, parseSetStats, setQuotes, type SetStats } from '../src/game/darts/setStats';
import { aimPoint, fieldAt, type FieldId } from '../src/game/rules/board';
import { defaultSave, parseSave } from '../src/game/save/schema';
import { FLIGHT_LENGTH, FLIGHT_WIDTH } from '../src/game/three/dartShape';
import { BARREL_TYPES, STAT_BUDGET, throwParams, type DartStats } from '../src/game/throw/dartStats';
import type { SettledThrow } from '../src/game/throw/settleLanding';
import { BALANCED_ASSISTS, MAX_BAND, PLAYERS, measureColumn, measureSet, rankOf, type Column } from '../tools/balance/measureSets';

const distinct = (values: readonly unknown[]): number => new Set(values).size;
const rising = (points: ReadonlyArray<readonly [number, number]>): boolean => points.every(([d], i) => i === 0 || d > points[i - 1][0]);

describe('Katalog der Dart-Sets', () => {
  it('jedes Set hat eigenen Namen, eigene Geschichte, eigenes Barrel und eigenen Flight', () => {
    expect(DART_SETS.length).toBeGreaterThanOrEqual(14);
    expect(distinct(DART_SETS.map((set) => set.id))).toBe(DART_SETS.length);
    expect(distinct(DART_SETS.map((set) => set.name))).toBe(DART_SETS.length);
    expect(distinct(DART_SETS.map((set) => set.story))).toBe(DART_SETS.length);
    expect(distinct(DART_SETS.map((set) => set.barrel.outline))).toBe(DART_SETS.length);
    expect(distinct(DART_SETS.map((set) => `${set.flight.motif} ${set.flight.colors.ground}`))).toBe(DART_SETS.length);
    expect(distinct(DART_SETS.map((set) => set.flight.motif))).toBeGreaterThanOrEqual(10);
    expect(distinct(DART_SETS.map((set) => set.grip.pattern))).toBeGreaterThanOrEqual(6);
  });

  it('Werte und Gewicht bleiben im Rahmen und verbrauchen dasselbe Budget', () => {
    for (const { id, stats } of DART_SETS) {
      const values = [stats.precision, stats.stability, stats.speed, stats.forgiveness];
      expect(values.reduce((a, b) => a + b, 0), id).toBe(STAT_BUDGET);
      // Außerhalb von 40 bis 90 wirkt ein Wert nicht mehr, der Rest wäre verschenkt.
      for (const value of values) expect(value >= 40 && value <= 90, id).toBe(true);
      expect(stats.weightG >= 18 && stats.weightG <= 28, id).toBe(true);
    }
  });

  it('Formen lassen sich drehen: Abstände steigen, nichts ist zu dick oder zu lang', () => {
    for (const [id, outline] of Object.entries(BARREL_OUTLINES)) {
      expect(rising(outline), id).toBe(true);
      expect(outline[0][0], id).toBe(0.031);
      expect(outline[outline.length - 1][0], id).toBeLessThanOrEqual(0.084);
      for (const [, r] of outline) expect(r > 0.001 && r < 0.006, id).toBe(true);
    }
    for (const [id, shape] of Object.entries(SHAFT_SHAPES)) {
      expect(rising(shape), id).toBe(true);
      expect([shape[0][0], shape[shape.length - 1][0]], id).toEqual([0, 1]);
    }
    for (const [id, shape] of Object.entries(FLIGHT_SHAPES)) {
      expect(shape[shape.length - 1][1], id).toBe(0);
      for (const [along, out] of shape) expect(along <= FLIGHT_LENGTH && out <= FLIGHT_WIDTH, id).toBe(true);
    }
  });

  it('Griffzonen liegen auf dem Barrel, Farben und Material sind gültig', () => {
    const colour = /^#[0-9a-f]{6}$/;
    const valid = (s: Surface): boolean => colour.test(s.color) && s.metalness >= 0 && s.metalness <= 1 && s.roughness > 0 && s.roughness <= 1;
    for (const { id, barrel, grip, tip, shaft, flight } of DART_SETS) {
      const outline = BARREL_OUTLINES[barrel.outline];
      let end: number = outline[0][0];
      for (const [from, to] of grip.zones) {
        expect(from > end && to > from, id).toBe(true);
        end = to;
      }
      expect(end, id).toBeLessThan(outline[outline.length - 1][0]);
      expect([barrel.surface, grip.surface, tip.surface].every(valid), id).toBe(true);
      for (const hex of [shaft.color, ...Object.values(flight.colors)]) expect(hex, id).toMatch(colour);
      expect(shaft.lengthMm >= 30 && shaft.lengthMm <= 50, id).toBe(true);
    }
  });

  it('versteht die früheren Barrel-Typen', () => {
    const mapped = BARREL_TYPES.map(({ id }) => dartSetById(id));
    expect(distinct(mapped)).toBe(BARREL_TYPES.length);
    mapped.forEach((set, i) => expect(set.stats, set.id).toEqual(BARREL_TYPES[i].stats));
    for (const set of DART_SETS) expect(dartSetById(set.id)).toBe(set);
    expect(dartSetById('gibt es nicht')).toBe(DART_SETS[0]);
  });
});

describe('Wirkung der Werte', () => {
  const base: DartStats = { precision: 60, stability: 60, speed: 60, forgiveness: 60, weightG: 23 };
  const [weak, good] = PLAYERS;

  it('jeder Wert hebt für sich allein den Schnitt', () => {
    const plain = measureSet(base, good, 'normal', 400, 3);
    for (const key of ['precision', 'stability', 'speed', 'forgiveness'] as const) {
      expect(measureSet({ ...base, [key]: 85 }, good, 'normal', 400, 3), key).toBeGreaterThan(plain + 1);
    }
  });

  it('Gewicht beruhigt den Arm und macht den Dart langsamer', () => {
    const [light, heavy] = [18, 28].map((weightG) => throwParams({ ...base, weightG }));
    expect(heavy.swayMm).toBeLessThan(light.swayMm);
    expect(heavy.speedMs).toBeLessThan(light.speedMs);
    expect(measureSet({ ...base, weightG: 18 }, weak, 'profi', 1000, 3)).toBeGreaterThan(measureSet({ ...base, weightG: 28 }, weak, 'profi', 1000, 3));
    expect(measureSet({ ...base, weightG: 28 }, good, 'profi', 1000, 3)).toBeGreaterThan(measureSet({ ...base, weightG: 18 }, good, 'profi', 1000, 3));
  });
});

describe('Balance der Dart-Sets', () => {
  const columns: Column[] = [];

  it.each(PLAYERS.flatMap((player) => BALANCED_ASSISTS.map((assist) => [player.id, assist, player] as const)))(
    '%s mit Hilfe %s: alle Sets liegen eng beieinander',
    (_, assist, player) => {
      // Mit weniger Legs ist der Zufall beim schwachen Spieler größer als der Unterschied der Sets.
      const column = measureColumn(player, assist, 1000, 77);
      columns.push(column);
      expect(column.band).toBeLessThan(MAX_BAND);
    },
    // Rechnet mehrere Sekunden, neben einem laufenden Build auch länger.
    30_000
  );

  it('kein Set gewinnt überall, und jedes gehört irgendwo zur besseren Hälfte', () => {
    expect(columns).toHaveLength(6);
    DART_SETS.forEach((set, i) => {
      const ranks = columns.map(({ averages }) => rankOf(averages, i));
      expect(ranks.filter((rank) => rank === 1).length, set.id).toBeLessThanOrEqual(3);
      expect(Math.min(...ranks), set.id).toBeLessThanOrEqual(DART_SETS.length / 2);
    });
  });
});

const dart = (aim: FieldId, hit: FieldId, kind: 'stuck' | 'bounce' | 'off' = 'stuck'): SettledThrow => {
  const point = hit === 'MISS' ? { x: 0, y: 200 } : aimPoint(hit);
  const field = fieldAt(point);
  return { aim: aimPoint(aim), settled: { kind, field, score: kind === 'stuck' ? field.score : 0, point }, flightMs: 300, breakdown: null };
};
const play = (...darts: SettledThrow[]): SetStats => darts.reduce((s, dart) => addDart(s, dart), emptySetStats());

describe('Statistik je Dart-Set', () => {
  it('zählt Treffer, Abpraller und Darts neben der Wertung', () => {
    const s = play(dart('T20', 'T20'), dart('T20', 'S20'), dart('T20', 'T20', 'bounce'), dart('D16', 'D16'), dart('D16', 'D8'), dart('D16', 'MISS'), dart('D25', 'S25'), dart('D25', 'D25'));
    expect(s).toMatchObject({ darts: 8, points: 60 + 20 + 32 + 16 + 25 + 50, stuck: 7, bounces: 1, trebles: 1, doublesAimed: 3, doublesHit: 1, bull: 2 });
    expect(play(dart('T20', 'MISS', 'off'))).toMatchObject({ darts: 1, points: 0, stuck: 0, bounces: 0 });
  });

  it('merkt sich das beste Leg je Format und zählt nur echte 180', () => {
    let s = addLeg(addLeg(addLeg(emptySetStats(), 24, 'x01:501:double'), 19, 'x01:501:double'), 9, 'x01:170:single');
    s = addLeg(s, 30, null);
    s = addVisit(addVisit(s, 180), 140);
    expect(s).toMatchObject({ legs: 4, count180: 1, bestLegs: { 'x01:501:double': 19, 'x01:170:single': 9 } });
  });

  it('Zusammenlegen ergibt dasselbe wie gemeinsames Zählen', () => {
    const a = [dart('T20', 'T20'), dart('D16', 'S16')];
    const b = [dart('D16', 'D16'), dart('T20', 'S1', 'bounce')];
    expect(mergeSetStats(play(...a), play(...b))).toEqual(play(...a, ...b));
    const legs = mergeSetStats(addLeg(emptySetStats(), 20, 'x'), addLeg(addLeg(emptySetStats(), 18, 'x'), 7, 'y'));
    expect(legs).toMatchObject({ legs: 3, bestLegs: { x: 18, y: 7 } });
  });

  it('Quoten sind ohne Darts leer statt null Prozent', () => {
    expect(new Set(Object.values(setQuotes(emptySetStats())))).toEqual(new Set([null]));
    const quotes = setQuotes(play(dart('T20', 'T20'), dart('T20', 'S20'), dart('D16', 'D16'), dart('D16', 'S16', 'bounce')));
    expect(quotes).toEqual({ pointsPerDart: 28, stuck: 0.75, bounces: 0.25, trebles: 0.25, doubles: 0.5, bull: 0 });
  });

  it('liest kaputte Einträge ohne Fehler', () => {
    for (const raw of [null, 5, 'x', [], {}]) expect(parseSetStats(raw)).toEqual(emptySetStats());
    const s = parseSetStats({ darts: 10, points: 1e12, stuck: 99, bounces: 'x', doublesAimed: 4, doublesHit: 7, legs: -3, bestLegs: { a: 12, b: 0, c: 'x', d: null } });
    expect(s).toEqual({ ...emptySetStats(), darts: 10, points: 600, stuck: 10, doublesAimed: 4, doublesHit: 4, bestLegs: { a: 12 } });
  });
});

describe('Spielstand', () => {
  const copy = (value: unknown): unknown => JSON.parse(JSON.stringify(value));

  it('alte Stände ohne Dart-Statistik laden unverändert, alte Barrels bleiben erhalten', () => {
    const old = defaultSave();
    old.owner.dart.barrelId = 'ruhe';
    old.stats.darts = 42;
    expect(copy(old)).not.toHaveProperty('setStats');
    const save = parseSave(copy(old));
    expect(save).toEqual(old);
    expect(dartSetById(save!.owner.dart.barrelId).id).toBe('ankerwache');
  });

  it('Sets und ihre Statistik überstehen das Speichern, Müll wird ersetzt', () => {
    const save = defaultSave();
    save.owner.dart.barrelId = 'drachenglut';
    save.setStats = { drachenglut: addLeg(play(dart('T20', 'T20')), 21, 'x01:301:single') };
    expect(parseSave(copy(save))).toEqual(save);
    expect(parseSave({ ...save, setStats: 'kaputt' })?.setStats).toEqual({});
    expect(parseSave({ ...save, setStats: { drachenglut: 7 } })?.setStats).toEqual({ drachenglut: emptySetStats() });
  });
});
