import bruno from './figures/bruno.json';
import heinz from './figures/heinz.json';
import kalle from './figures/kalle.json';
import lotte from './figures/lotte.json';
import mia from './figures/mia.json';
import rex from './figures/rex.json';
import selma from './figures/selma.json';
import { postureFor } from './posture';
import type { FigureSpec } from './types';

type Id = 'kalle' | 'mia' | 'bruno' | 'heinz' | 'selma' | 'rex' | 'lotte';
/** Dieselben Dateien liest Blender beim Bauen der Modelle. Jede Figur steht und geht auf ihre Art, auch in der Kneipe. */
export const FIGURES = Object.fromEntries(Object.entries({ kalle, mia, bruno, heinz, selma, rex, lotte }).map(([id, spec]) => [id, { ...spec, posture: postureFor(id, id) }])) as unknown as Record<Id, FigureSpec>;
export type FigureId = keyof typeof FIGURES;

/** Wer dort steht: eine Figur, auf Wunsch umgefärbt. Turniergäste und Rückkehrer sind solche Varianten. */
export interface Guise {
  /** Eigene Kennung eines Turniergasts. */
  id?: string;
  baseId: string;
  palette: FigureSpec['palette'];
}

/** `null` bei unbekannter Figur. Nicht genannte Farben bleiben die der Figur. */
export const dressed = ({ id, baseId, palette }: Guise): FigureSpec | null => {
  const spec = (FIGURES as Record<string, FigureSpec | undefined>)[baseId];
  return spec ? { ...spec, palette: { ...spec.palette, ...palette }, posture: postureFor(id, baseId) } : null;
};
