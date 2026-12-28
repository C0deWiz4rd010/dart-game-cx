import type { MatchFormat } from '../flow/modeEngine';
import type { SaveV2 } from '../save/schema';

// Hausregeln: Wer sich ein Match freiwillig schwerer macht, bekommt für den Sieg mehr Münzen.
// Sie gelten nur für den Spieler selbst, der Gegner wirft wie immer.

export const HOUSE_IDS = ['hand', 'odd', 'puls'] as const;
export type HouseId = (typeof HOUSE_IDS)[number];

/** Aufschlag auf die Münzen für den Sieg. Mehrere Regeln zählen zusammen. */
export const HOUSE_SHARE: Record<HouseId, number> = { hand: 0.3, odd: 0.25, puls: 0.2 };

/** Mit der schwachen Hand schwankt alles mehr, und das Zeitfenster ist enger. */
const CLUMSY = { sway: 1.35, residual: 1.15, window: 0.9 } as const;
/** So laut ist es mit doppeltem Druck auch dort, wo es sonst um nichts geht. */
export const HOUSE_STAGE = 12;

export const parseHouse = (value: unknown): HouseId[] => (Array.isArray(value) ? HOUSE_IDS.filter((id) => value.includes(id)) : []);

/** Was gerade an der Tafel steht. Ohne Druck gibt es auch keinen doppelten. */
export const houseOf = ({ house, settings }: Pick<SaveV2, 'house' | 'settings'>): HouseId[] => (house ?? []).filter((id) => id !== 'puls' || settings.pressure !== false);

export const toggled = (rules: readonly HouseId[], id: HouseId): HouseId[] => HOUSE_IDS.filter((entry) => (entry === id ? !rules.includes(id) : rules.includes(entry)));

/** Geschichten haben eigene Regeln, und die Karten im Album ihren eigenen Lohn. */
export const takesHouse = ({ kind, format }: { kind: string; format: MatchFormat }): boolean => format.mode === 'x01' && kind !== 'tale' && kind !== 'card';

export const withHouse = (format: MatchFormat, rules: readonly HouseId[], seat: number): MatchFormat => (rules.length > 0 ? { ...format, house: { rules: [...rules], seat } } : format);

export const hasRule = ({ house }: Pick<MatchFormat, 'house'>, id: HouseId, seat: number): boolean => house !== undefined && house.seat === seat && house.rules.includes(id);

export const houseShare = (rules: readonly HouseId[]): number => rules.reduce((sum, id) => sum + HOUSE_SHARE[id], 0);
export const houseCoins = (rules: readonly HouseId[], coins: number): number => Math.round(coins * houseShare(rules));

export const onHouse = <T extends { sway: number; residual: number; window: number }>(tweak: T, format: Pick<MatchFormat, 'house'>, seat: number): T =>
  hasRule(format, 'hand', seat) ? { ...tweak, sway: tweak.sway * CLUMSY.sway, residual: tweak.residual * CLUMSY.residual, window: tweak.window * CLUMSY.window } : tweak;

/** Prüft die Regeln eines gespeicherten Matches. */
export const isHouse = (value: unknown, seats: number): boolean => {
  const { rules, seat } = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>;
  return Array.isArray(rules) && rules.length > 0 && rules.every((id) => HOUSE_IDS.includes(id as HouseId)) && Number.isInteger(seat) && (seat as number) >= 0 && (seat as number) < seats;
};
