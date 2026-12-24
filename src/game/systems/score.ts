import { fieldName } from '../../ui/strings.de';
import type { Settled } from '../throw/settleLanding';
import type { ThrowOutcome } from '../state/types';

const PREFIX = { single: '', double: 'D', triple: 'T' } as const;

/** Übersetzt einen gewerteten Dart in die Anzeige-Daten der bisherigen Oberfläche. Eigene Maße gibt es hier nicht. */
export const outcomeOf = ({ kind, field, score, point }: Settled): ThrowOutcome => {
  const base = { position: point, score, ring: field.ring, zone: fieldName(field) };
  if (kind !== 'stuck' || field.ring === 'miss') return { ...base, label: kind === 'bounce' ? '✕' : '0', quality: 'miss', segment: null };
  if (field.ring === 'bull') return { ...base, label: '50', quality: 'perfect', segment: null };
  if (field.ring === 'outerBull') return { ...base, label: '25', quality: 'great', segment: null };
  const segment = field.segment as number;
  const quality =
    field.ring === 'triple' ? (segment >= 19 ? 'perfect' : 'great') : field.ring === 'double' ? 'great' : 'good';
  return { ...base, label: `${PREFIX[field.ring]}${segment}`, quality, segment };
};
