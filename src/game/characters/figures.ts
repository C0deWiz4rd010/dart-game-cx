import arm from './arm.json';
import bruno from './figures/bruno.json';
import heinz from './figures/heinz.json';
import kalle from './figures/kalle.json';
import mia from './figures/mia.json';
import rex from './figures/rex.json';
import selma from './figures/selma.json';
import type { FigureSpec } from './types';

/** Dieselben Dateien liest Blender beim Bauen der Modelle. */
export const FIGURES = { kalle, mia, bruno, heinz, selma, rex } as unknown as Record<'kalle' | 'mia' | 'bruno' | 'heinz' | 'selma' | 'rex', FigureSpec>;
/** Der eigene Arm nutzt dieselbe Beschreibung, nur ohne Kopf und Körper. */
export const OWN_ARM = { ...arm, armSpread: 0 } as unknown as FigureSpec;
export type FigureId = keyof typeof FIGURES;

/** Wer dort steht: eine Figur, auf Wunsch umgefärbt. Turniergäste und Rückkehrer sind solche Varianten. */
export interface Guise {
  baseId: string;
  palette: FigureSpec['palette'];
}

/** `null` bei unbekannter Figur. Nicht genannte Farben bleiben die der Figur. */
export const dressed = ({ baseId, palette }: Guise): FigureSpec | null => {
  const spec = (FIGURES as Record<string, FigureSpec | undefined>)[baseId];
  return spec ? { ...spec, palette: { ...spec.palette, ...palette } } : null;
};
