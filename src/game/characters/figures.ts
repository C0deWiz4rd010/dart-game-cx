import bruno from './figures/bruno.json';
import buchhalter from './figures/buchhalter.json';
import enno from './figures/enno.json';
import gerda from './figures/gerda.json';
import heinz from './figures/heinz.json';
import joerg from './figures/joerg.json';
import jule from './figures/jule.json';
import kalle from './figures/kalle.json';
import kron from './figures/kron.json';
import lotte from './figures/lotte.json';
import mia from './figures/mia.json';
import paul from './figures/paul.json';
import pia from './figures/pia.json';
import rex from './figures/rex.json';
import ronny from './figures/ronny.json';
import selma from './figures/selma.json';
import uwe from './figures/uwe.json';
import violetta from './figures/violetta.json';
import willi from './figures/willi.json';
import { postureFor } from './posture';
import type { FigureSpec } from './types';

type Id = 'kalle' | 'mia' | 'bruno' | 'heinz' | 'selma' | 'rex' | 'lotte' | 'paul' | 'jule' | 'uwe' | 'joerg' | 'gerda' | 'ronny' | 'willi' | 'pia' | 'enno' | 'violetta' | 'buchhalter' | 'kron';
/** Dieselben Dateien liest Blender beim Bauen der Modelle. Jede Figur steht und geht auf ihre Art, auch in der Kneipe. */
export const FIGURES = Object.fromEntries(Object.entries({ kalle, mia, bruno, heinz, selma, rex, lotte, paul, jule, uwe, joerg, gerda, ronny, willi, pia, enno, violetta, buchhalter, kron }).map(([id, spec]) => [id, { ...spec, posture: postureFor(id) }])) as unknown as Record<Id, FigureSpec>;
export type FigureId = keyof typeof FIGURES;

/** Wer dort steht: eine Figur, auf Wunsch umgefärbt. Wer nach einer Niederlage wiederkommt, trägt andere Farben. */
export interface Guise {
  id?: string;
  baseId: string;
  palette: FigureSpec['palette'];
}

/** `null` bei unbekannter Figur. Nicht genannte Farben bleiben die der Figur. */
export const dressed = ({ baseId, palette }: Guise): FigureSpec | null => {
  const spec = (FIGURES as Record<string, FigureSpec | undefined>)[baseId];
  return spec ? { ...spec, palette: { ...spec.palette, ...palette }, posture: postureFor(baseId) } : null;
};
