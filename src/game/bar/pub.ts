import type { SaveV2 } from '../save/schema';

/** Was in der Kneipe über die Abende zusammenkommt. */
export interface PubState {
  /** Wie oft man den Kater gestreichelt hat. */
  pets: number;
  /** Besondere Abende, die man miterlebt hat. */
  nights: string[];
  /** Richtige Antworten beim Quiz, und der Tag, an dem zuletzt gefragt wurde. */
  quiz: number;
  asked?: string;
  /** Wie oft man etwas an die Scheibe gemalt hat. */
  breaths: number;
}

const FRESH: PubState = { pets: 0, nights: [], quiz: 0, breaths: 0 };
export const pubOf = ({ pub }: Pick<SaveV2, 'pub'>): PubState => pub ?? FRESH;

const count = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? Math.min(Math.max(Math.round(value), 0), 99999) : 0);

export const parsePub = (value: unknown): PubState => {
  const raw = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>;
  return {
    pets: count(raw.pets), quiz: count(raw.quiz), breaths: count(raw.breaths),
    nights: Array.isArray(raw.nights) ? [...new Set(raw.nights.filter((id): id is string => typeof id === 'string' && id.length < 20))].slice(0, 12) : [],
    ...(typeof raw.asked === 'string' && { asked: raw.asked.slice(0, 10) })
  };
};
