import { digits } from '../../i18n/lang';
import { goalById } from '../../game/career/dailyGoal';
import type { FieldStats } from '../../game/career/fieldStats';
import { finishRate } from '../../game/career/stats';
import { threeDartAverage } from '../../game/rules/average';
import type { LegLog, SaveV2 } from '../../game/save/schema';
import { engineFor } from '../../game/flow/matchSetup';
import type { ModeId } from '../../game/flow/modeEngine';
import { arcadeModesText } from '../texts/arcadeModes';
import { formatName } from '../hud/matchView';
import { strings } from '../strings';
import { careerText } from '../texts/career';

/** Inhalt der Statistikseite als reine Daten, damit er ohne Browser zu prüfen ist. */
const LEGS_SHOWN = 20;

export interface TrendPoint {
  average: number;
  won: boolean;
}

/** Startzahl aus `x01:501:double`. Andere Einträge haben keine. */
const startOf = ({ mode }: LegLog): number => Number(mode.split(':')[1]) || 0;

/** Startzahlen mit genug Legs für eine Kurve, die zuletzt gespielte zuerst. */
export const trendStarts = (log: readonly LegLog[]): number[] => {
  const legs = log.filter(({ darts }) => darts > 0).map(startOf).reverse();
  return [...new Set(legs)].filter((start) => start > 0 && legs.filter((other) => other === start).length > 1);
};

/** Schnitt der letzten Legs mit dieser Startzahl, ältestes zuerst. Kurze Legs haben einen anderen Schnitt als lange. */
export const trendOf = (log: readonly LegLog[], start: number): TrendPoint[] =>
  log
    .filter((leg) => leg.darts > 0 && startOf(leg) === start)
    .slice(-LEGS_SHOWN)
    .map(({ points, darts, won }) => ({ average: threeDartAverage([{ points, dartsThrown: darts }]), won }));

/** Obere Grenze der Kurve, damit kleine Schwankungen klein aussehen. */
export const trendTop = (points: readonly TrendPoint[]): number => Math.max(60, Math.ceil(Math.max(...points.map(({ average }) => average), 0) / 20) * 20);

/** Ein rundes Instrument. Ohne Wert bleibt der Zeiger weg. */
export interface Gauge {
  label: string;
  value: number | null;
  /** Rechter Anschlag. */
  top: number;
  text: string;
  note?: string;
  unit: string;
}

/** Ein waagerechter Balken, `part` ist sein dunkler Teil. */
export interface Bar {
  label: string;
  value: number;
  part?: number;
  text: string;
}

export const gaugesOf = ({ stats }: SaveV2): Gauge[] => {
  const t = careerText.stats;
  const average = threeDartAverage([{ points: stats.points, dartsThrown: stats.darts }]);
  const finish = finishRate(stats);
  const legs = stats.legsWon + stats.legsLost;
  const share = legs > 0 ? stats.legsWon / legs : null;
  return [
    { label: t.gauges.average, value: average, top: average > 100 ? 180 : 100, text: strings.number(average), unit: t.units.points },
    // Die Hälfte aller Finish-Darts ist schon meisterlich, deshalb geht die Skala nur dann weiter.
    { label: t.gauges.finish, value: finish === null ? null : finish * 100, top: (finish ?? 0) > 0.5 ? 100 : 50, text: finish === null ? '–' : strings.percent(finish), note: finish === null ? undefined : t.ofFinishes(stats.checkouts, stats.checkoutDarts), unit: t.units.percent },
    { label: t.gauges.legs, value: share === null ? null : share * 100, top: 100, text: share === null ? '–' : strings.percent(share), note: share === null ? undefined : t.ofLegs(stats.legsWon, legs), unit: t.units.percent }
  ];
};

export const counterRows = ({ stats }: SaveV2): [string, string][] => {
  const t = careerText.stats;
  return [
    [t.count180, String(stats.count180)],
    [t.highestVisit, String(stats.highestVisit)],
    [t.highestCheckout, stats.highestCheckout > 0 ? String(stats.highestCheckout) : '–'],
    [t.darts, digits(stats.darts)],
    [t.busts, String(stats.busts)],
    [t.bounces, String(stats.bounces)]
  ];
};

/** Anteil der Ringe an allen Treffern. */
export const ringBars = ({ hits }: FieldStats): { all: number; bars: Bar[] } => {
  const sums = { S: 0, T: 0, D: 0, B: 0 };
  for (const [id, n] of Object.entries(hits)) sums[id.endsWith('25') ? 'B' : (id[0] as 'S' | 'T' | 'D')] += n;
  const all = sums.S + sums.T + sums.D + sums.B;
  return { all, bars: (Object.keys(sums) as (keyof typeof sums)[]).map((ring) => ({ label: careerText.stats.rings[ring], value: sums[ring], text: strings.percent(all > 0 ? sums[ring] / all : 0) })) };
};

/** Bestwerte aller Formate. Beim Finish-Training zählen die gelösten Aufgaben, sonst die Darts. */
export const bestRows = ({ bests }: SaveV2): [string, string][] =>
  Object.entries(bests)
    .filter((entry): entry is [string, number] => typeof entry[1] === 'number' && entry[1] > 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => [formatName(key), key === 'finish' ? careerText.stats.solved(value) : key.startsWith('bomb') ? arcadeModesText.wires(value) : engineFor(key.split(':')[0] as ModeId).score ? strings.msg.visit(value) : strings.dart.record.bestDarts(value)]);

/** Bestes X01-Leg für die Kreidetafel, das längste Format zuerst. */
export const bestLeg = ({ bests }: SaveV2): { start: number; darts: number } | null => {
  for (const start of [701, 501, 301, 170]) {
    const darts = Object.entries(bests).flatMap(([key, value]) => (key.startsWith(`x01:${start}:`) && typeof value === 'number' && value > 0 ? [value] : []));
    if (darts.length > 0) return { start, darts: Math.min(...darts) };
  }
  return null;
};

/** Gespielte Matches je Spielart, die häufigste zuerst. */
export const modeBars = ({ stats }: SaveV2): Bar[] =>
  Object.entries(stats.perMode)
    .filter(([mode, { played }]) => played > 0 && mode in strings.modeNames)
    .sort(([, a], [, b]) => b.played - a.played)
    .map(([mode, { played, won }]) => ({ label: strings.modeNames[mode as keyof typeof strings.modeNames], value: played, part: won, text: careerText.stats.played(played, won) }));

export const dailyView = ({ daily }: SaveV2): { id: string; text: string; progress: number; target: number; done: boolean } | null => {
  const goal = daily && goalById(daily.goalId);
  return goal ? { id: goal.id, text: careerText.daily.goals[goal.id], progress: daily.progress, target: goal.target, done: daily.done } : null;
};
