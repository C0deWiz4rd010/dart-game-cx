/** Ein Wert, der seinem Ziel ohne Ruck und ohne Überschwingen folgt. */
export interface Spring {
  at: number;
  speed: number;
}

/** Ein Schritt der gedämpften Feder. `rate` ist die Schnelligkeit je Sekunde: Nach etwa 4 / rate Sekunden ist sie da. Bei jeder Bildrate gleich. */
export const follow = (spring: Spring, goal: number, rate: number, dtMs: number): number => {
  const dt = dtMs / 1000;
  const off = spring.at - goal;
  const pull = (spring.speed + rate * off) * dt;
  const fade = Math.exp(-rate * dt);
  spring.at = goal + (off + pull) * fade;
  spring.speed = (spring.speed - rate * pull) * fade;
  return spring.at;
};

/** 0 unter `from`, 1 über `to`, dazwischen weich. */
export const smooth = (value: number, from: number, to: number): number => {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};
