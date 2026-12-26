import { ACHIEVEMENTS } from '../../game/career/achievements';
import { goalById } from '../../game/career/dailyGoal';
import { finishRate } from '../../game/career/stats';
import { threeDartAverage } from '../../game/rules/average';
import type { LegLog, SaveV2 } from '../../game/save/schema';
import { engineFor } from '../../game/flow/matchSetup';
import type { ModeId } from '../../game/flow/modeEngine';
import { arcadeModesDe } from '../texts/arcadeModes.de';
import { formatName } from '../hud/matchView';
import { de } from '../strings.de';
import { careerDe } from '../texts/career.de';

/** Inhalt der Statistikseite als reine Daten, damit er ohne Browser zu prüfen ist. */
const LEGS_SHOWN = 20;

export interface TrendPoint {
  average: number;
  won: boolean;
}

/** Schnitt der letzten Legs, ältestes zuerst. */
export const trendOf = (log: readonly LegLog[]): TrendPoint[] =>
  log
    .filter(({ darts }) => darts > 0)
    .slice(-LEGS_SHOWN)
    .map(({ points, darts, won }) => ({ average: threeDartAverage([{ points, dartsThrown: darts }]), won }));

/** Obere Grenze der Kurve, damit kleine Schwankungen klein aussehen. */
export const trendTop = (points: readonly TrendPoint[]): number => Math.max(60, Math.ceil(Math.max(...points.map(({ average }) => average), 0) / 20) * 20);

export const lifetimeRows = ({ stats }: SaveV2): [string, string][] => {
  const t = careerDe.stats;
  const rate = finishRate(stats);
  return [
    [t.finishRate, rate === null ? '–' : de.percent(rate)],
    [t.legs, t.ofLegs(stats.legsWon, stats.legsWon + stats.legsLost)],
    [t.count180, String(stats.count180)],
    [t.highestVisit, String(stats.highestVisit)],
    [t.highestCheckout, stats.highestCheckout > 0 ? String(stats.highestCheckout) : '–'],
    [t.darts, stats.darts.toLocaleString('de-DE')],
    [t.busts, String(stats.busts)],
    [t.bounces, String(stats.bounces)]
  ];
};

/** Bestwerte aller Formate. Beim Finish-Training zählen die gelösten Aufgaben, sonst die Darts. */
export const bestRows = ({ bests }: SaveV2): [string, string][] =>
  Object.entries(bests)
    .filter((entry): entry is [string, number] => typeof entry[1] === 'number' && entry[1] > 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => [formatName(key), key === 'finish' ? careerDe.stats.solved(value) : key.startsWith('bomb') ? arcadeModesDe.wires(value) : engineFor(key.split(':')[0] as ModeId).score ? de.msg.visit(value) : de.dart.record.bestDarts(value)]);

/** Bestes X01-Leg für die Kreidetafel, das längste Format zuerst. */
export const bestLeg = ({ bests }: SaveV2): { start: number; darts: number } | null => {
  for (const start of [701, 501, 301, 170]) {
    const darts = Object.entries(bests).flatMap(([key, value]) => (key.startsWith(`x01:${start}:`) && typeof value === 'number' && value > 0 ? [value] : []));
    if (darts.length > 0) return { start, darts: Math.min(...darts) };
  }
  return null;
};

export const modeRows = ({ stats }: SaveV2): [string, string][] =>
  Object.entries(stats.perMode)
    .filter(([mode, { played }]) => played > 0 && mode in de.modeNames)
    .map(([mode, { played, won }]) => [de.modeNames[mode as keyof typeof de.modeNames], careerDe.stats.played(played, won)]);

export const achievementRows = ({ achievements }: SaveV2): { id: string; name: string; text: string; day: string | null }[] =>
  ACHIEVEMENTS.map(({ id }) => {
    const [name, text] = careerDe.achievements.list[id];
    return { id, name, text, day: achievements[id] ?? null };
  });

export const dailyView = ({ daily }: SaveV2): { text: string; progress: number; target: number; done: boolean } | null => {
  const goal = daily && goalById(daily.goalId);
  return goal ? { text: careerDe.daily.goals[goal.id], progress: daily.progress, target: goal.target, done: daily.done } : null;
};
