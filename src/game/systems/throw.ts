import type { DartConfig, Settings, ThrowContext } from '../state/types';

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

export const buildThrowContext = (
  gestureX: number,
  gestureY: number,
  pullDistance: number,
  wobble: number,
  focusPhase: number,
  settings: Settings,
  dart: DartConfig
): ThrowContext => {
  const pullBack = Math.max(gestureY, 0);
  const lateralPressure = Math.abs(gestureX);
  const powerDistance = pullBack * 0.88 + Math.max(pullDistance - pullBack, 0) * 0.32;
  const normalizedPower = clamp((powerDistance / 225) * settings.sensitivity, 0.12, 1);
  const precisionBoost = (dart.precision - 50) / 1000;
  const forgivenessBoost = (dart.forgiveness - 50) / 1000;
  const stabilityBoost = (dart.stability - 50) / 100;
  const speedBoost = (dart.speed - 50) / 100;
  const straightness = clamp(1 - lateralPressure / Math.max(pullBack + 80, 120), 0.15, 1);
  const sweetSpot = clamp(1 - Math.abs(normalizedPower - 0.78) / 0.34, 0, 1);
  const releaseQuality = clamp(
    straightness * 0.45 + sweetSpot * 0.3 + clamp(1 - wobble / 180, 0.15, 1) * 0.25,
    0.12,
    1
  );

  const focusOffset = Math.sin(focusPhase) * (0.012 - precisionBoost * 0.85);
  const driftScale =
    (1 - stabilityBoost * 0.18) *
    (1 - normalizedPower * 0.12) *
    (1 - releaseQuality * 0.14);
  const wobblePenalty = wobble * 0.0006 * (1.08 - forgivenessBoost);
  const lateralAim = Math.sign(gestureX) * Math.pow(clamp(Math.abs(gestureX) / 170, 0, 1), 1.18);
  const verticalAim = Math.sign(gestureY) * Math.pow(clamp(Math.abs(gestureY) / 230, 0, 1), 1.08);

  return {
    power: clamp(normalizedPower * (1 + speedBoost * 0.15), 0.18, 1),
    aimX: clamp(-lateralAim * 0.86 + focusOffset * 0.8 + wobblePenalty * 0.8, -0.95, 0.95) * driftScale,
    aimY: clamp(verticalAim * 0.72 - focusOffset * 0.65 - wobblePenalty * 0.55, -0.95, 0.95) * driftScale,
    stability: clamp(1 - wobble / 160, 0.15, 1),
    straightness,
    releaseQuality
  };
};
