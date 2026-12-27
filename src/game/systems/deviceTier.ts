import type { KeyValue } from '../save/SaveStore';
import type { Tier } from './QualityGovernor';

/** Gehört zum Gerät, nicht zum Spielstand. Ein mitgenommener Stand soll dem Tablet nicht die Bilder des Telefons aufzwingen. */
const KEY = 'dart-strike-geraet';
/** Danach darf das Gerät es noch einmal mit vollem Bild versuchen, vielleicht war es nur heiß oder im Stromsparmodus. */
const VALID_DAYS = 14;
const DAY_MS = 86_400_000;
const TIERS: readonly unknown[] = ['low', 'medium', 'high'];

export const rememberTier = (storage: KeyValue | null, tier: Tier, nowMs = Date.now()): void => {
  try {
    storage?.setItem(KEY, JSON.stringify({ tier, day: Math.floor(nowMs / DAY_MS) }));
  } catch {
    // Dann misst der nächste Besuch eben neu.
  }
};

/** Die zuletzt gemessene Stufe, höchstens `top`. */
export const rememberedTier = (storage: KeyValue | null, top: Tier, nowMs = Date.now()): Tier => {
  try {
    const { tier, day } = JSON.parse(storage?.getItem(KEY) ?? '{}') as { tier?: unknown; day?: unknown };
    const age = Math.floor(nowMs / DAY_MS) - Number(day);
    if (TIERS.includes(tier) && age >= 0 && age <= VALID_DAYS && TIERS.indexOf(tier) < TIERS.indexOf(top)) return tier as Tier;
  } catch {
    // Unlesbar ist so gut wie nichts.
  }
  return top;
};
