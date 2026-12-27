import type { FieldId, Field } from '../rules/board';
import { traitAt, type Gear, type Moment } from './gear';
import type { AssistId } from '../throw/assist';
import { idleTrait } from '../throw/dartEffects';

/** Merkt sich in einem Match, wann die Eigenart griff und welches Doppel zuletzt verfehlt wurde. */
export class TraitWatch {
  /** So oft wirkte sie bisher. */
  count = 0;
  private missedDouble: FieldId | null = null;

  reset(): void {
    this.count = 0;
    this.missedDouble = null;
  }

  isAgain(aimed: Field | null): boolean {
    return aimed !== null && aimed.id === this.missedDouble;
  }

  /** Greift die Eigenart bei genau diesem Dart? Was die Wurfhilfe ohnehin abschaltet, leuchtet auch nicht. */
  isOn(gear: Gear | undefined, moment: Moment, assist: AssistId): boolean {
    return gear?.trait != null && !idleTrait(gear.trait, assist) && traitAt(gear, moment) !== null;
  }

  /** Nach jedem eigenen Dart. */
  landed(aimed: Field, hit: FieldId): void {
    this.missedDouble = aimed.isDouble && aimed.id !== hit ? aimed.id : null;
  }
}
