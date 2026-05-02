import type { ThrowOutcome } from '../state/types';

const SEGMENTS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];

const RADII = {
  bullseye: 0.045,
  outerBull: 0.095,
  tripleInner: 0.52,
  tripleOuter: 0.59,
  doubleInner: 0.86,
  doubleOuter: 0.96
};

export const calculateThrowOutcome = (x: number, y: number): ThrowOutcome => {
  const radius = Math.sqrt(x * x + y * y);

  if (radius > 1) {
    return {
      position: { x, y },
      score: 0,
      zone: 'Miss',
      label: 'MISS',
      quality: 'miss',
      radialError: radius - 1,
      ring: 'miss',
      segment: null
    };
  }

  if (radius <= RADII.bullseye) {
    return {
      position: { x, y },
      score: 50,
      zone: 'Bullseye',
      label: 'BULLSEYE',
      quality: 'perfect',
      radialError: radius,
      ring: 'bullseye',
      segment: null
    };
  }

  if (radius <= RADII.outerBull) {
    return {
      position: { x, y },
      score: 25,
      zone: 'Bull',
      label: 'BULL',
      quality: 'great',
      radialError: radius,
      ring: 'outerBull',
      segment: null
    };
  }

  const angle = Math.atan2(y, x);
  const degrees = (90 - (angle * 180) / Math.PI + 360) % 360;
  const segmentIndex = Math.floor((degrees + 9) / 18) % 20;
  const segment = SEGMENTS[segmentIndex];

  let multiplier = 1;
  let ring: ThrowOutcome['ring'] = 'single';
  let zone = `Single ${segment}`;
  let quality: ThrowOutcome['quality'] = 'good';

  if (radius >= RADII.tripleInner && radius <= RADII.tripleOuter) {
    multiplier = 3;
    ring = 'triple';
    zone = `Triple ${segment}`;
    quality = segment >= 19 ? 'perfect' : 'great';
  } else if (radius >= RADII.doubleInner && radius <= RADII.doubleOuter) {
    multiplier = 2;
    ring = 'double';
    zone = `Double ${segment}`;
    quality = segment >= 15 ? 'great' : 'good';
  } else if (radius > RADII.outerBull && radius < RADII.tripleInner) {
    quality = segment >= 19 ? 'great' : 'good';
  } else if (radius > RADII.tripleOuter && radius < RADII.doubleInner) {
    quality = segment >= 17 ? 'great' : 'good';
  }

  return {
    position: { x, y },
    score: segment * multiplier,
    zone,
    label: `${multiplier === 3 ? 'T' : multiplier === 2 ? 'D' : 'S'}${segment}`,
    quality,
    radialError: Math.abs(radius - 0.5),
    ring,
    segment
  };
};
