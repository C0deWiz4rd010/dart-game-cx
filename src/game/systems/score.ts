import { fieldAt, type PointMm } from '../rules/board';
import type { ThrowOutcome } from '../state/types';

const PREFIX = { single: 'S', double: 'D', triple: 'T' } as const;
const NAME = { single: 'Single', double: 'Double', triple: 'Triple' } as const;

/** Übersetzt einen Trefferpunkt (mm) in die Anzeige-Daten der bisherigen Oberfläche. Eigene Maße gibt es hier nicht. */
export const outcomeAt = (p: PointMm): ThrowOutcome => {
  const field = fieldAt(p);
  const base = { position: { x: p.x, y: p.y }, score: field.score, ring: field.ring };

  if (field.ring === 'miss') {
    return { ...base, zone: 'Daneben', label: 'MISS', quality: 'miss', segment: null };
  }
  if (field.ring === 'bull') {
    return { ...base, zone: 'Bullseye', label: 'BULL', quality: 'perfect', segment: null };
  }
  if (field.ring === 'outerBull') {
    return { ...base, zone: 'Bull', label: '25', quality: 'great', segment: null };
  }

  const segment = field.segment as number;
  const quality =
    field.ring === 'triple' ? (segment >= 19 ? 'perfect' : 'great') : field.ring === 'double' ? 'great' : 'good';
  return { ...base, zone: `${NAME[field.ring]} ${segment}`, label: `${PREFIX[field.ring]}${segment}`, quality, segment };
};
