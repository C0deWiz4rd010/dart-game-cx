import { barrelById } from '../throw/dartStats';
import { DEFAULT_LOADOUT, type DartLoadout } from '../save/schema';
import type { DartConfig } from './types';

/** Übersetzt die gespeicherte Ausrüstung in das Aussehen des Modells. */
export const dartLook = (loadout: DartLoadout): DartConfig => ({
  tipShape: loadout.tipShape,
  tipColor: loadout.colors.tip,
  barrelShape: barrelById(loadout.barrelId).shape,
  barrelColor: loadout.colors.barrel,
  gripPattern: loadout.gripPattern,
  shaftColor: loadout.colors.shaft,
  shaftTransparency: 0.25,
  flightShape: loadout.flightShape,
  flightColor: loadout.colors.flight,
  flightPattern: loadout.flightPattern
});

export const DEFAULT_DART: DartConfig = dartLook(DEFAULT_LOADOUT);
