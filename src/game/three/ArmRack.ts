import { loadArm } from '../characters/CharacterLibrary';
import { FirstPersonArm } from '../characters/FirstPersonArm';
import type { FigureSpec } from '../characters/types';

/** Mehr verschiedene Ärmel als vier Spieler braucht niemand zugleich. */
const KEEP = 4;

/** Der sichtbare eigene Arm. Jeder Mitspieler hat seinen, deshalb liegen die anderen fertig geladen bereit. */
export class ArmRack {
  current: FirstPersonArm | null = null;
  private readonly arms = new Map<string, Promise<FirstPersonArm>>();
  private worn = '';

  /** `onChange` bekommt den neuen Arm, bevor er zum ersten Mal zu sehen ist, und den bisherigen. */
  constructor(private readonly onChange: (next: FirstPersonArm, before: FirstPersonArm | null) => void) {}

  /** Andere Farben gelten sofort, ein anderer Ärmel, sobald er geladen ist. Bis dahin bleibt der bisherige. */
  async wear(spec: FigureSpec): Promise<void> {
    this.worn = spec.id;
    const arm = await this.load(spec);
    if (this.worn !== spec.id) return;
    arm.setColours(spec.palette);
    if (arm !== this.current) {
      const before = this.current;
      this.current = arm;
      this.onChange(arm, before);
    }
    this.trim();
  }

  load(spec: FigureSpec): Promise<FirstPersonArm> {
    const known = this.arms.get(spec.id);
    // Hinten einreihen, damit der am längsten nicht getragene zuerst geht.
    if (known) this.arms.delete(spec.id);
    const arm = known ?? loadArm(spec).then((parts) => new FirstPersonArm(parts));
    this.arms.set(spec.id, arm);
    return arm;
  }

  /** Gibt alle Arme frei, etwa in der Bar. Der nächste `wear` lädt neu. */
  clear(): void {
    this.worn = '';
    this.current = null;
    this.arms.forEach((arm) => void arm.then((old) => old.dispose()));
    this.arms.clear();
  }

  private trim(): void {
    for (const [id, arm] of [...this.arms]) {
      if (this.arms.size <= KEEP) return;
      if (id === this.worn) continue;
      this.arms.delete(id);
      void arm.then((old) => old.dispose());
    }
  }
}
