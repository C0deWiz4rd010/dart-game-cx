export interface LegTotals {
  points: number;
  /** Auch Fehlwürfe, Abpraller und die Darts einer überworfenen Aufnahme. */
  dartsThrown: number;
}

/** Drei-Dart-Schnitt über alle Darts zusammen, nicht der Mittelwert der Legs. Ohne Darts 0. */
export const threeDartAverage = (legs: readonly LegTotals[]): number => {
  let points = 0;
  let darts = 0;
  for (const leg of legs) {
    points += leg.points;
    darts += leg.dartsThrown;
  }
  return darts === 0 ? 0 : (3 * points) / darts;
};
