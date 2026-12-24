export type FlightShape = 'kite' | 'slim' | 'delta';
export type BarrelShape = 'straight' | 'torpedo' | 'tapered';
export type TipShape = 'classic' | 'needle' | 'grip';

/** Aussehen eines Darts. Die Werte für den Wurf gehören zum Barrel-Typ in `throw/dartStats.ts`. */
export interface DartConfig {
  tipShape: TipShape;
  tipColor: string;
  barrelShape: BarrelShape;
  barrelColor: string;
  gripPattern: 'ring' | 'spiral' | 'knurl';
  shaftColor: string;
  shaftTransparency: number;
  flightShape: FlightShape;
  flightColor: string;
  flightPattern: 'solid' | 'stripe' | 'pulse';
}
