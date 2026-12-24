import type { MatchState } from '../game/flow/matchFlow';
import type { SaveV2 } from '../game/save/schema';
import type { MatchRequest } from './screens/setup';

/** Was die Bildschirme vom Spiel wissen und verlangen dürfen. */
export interface AppPort {
  readonly save: SaveV2;
  /** Wessen Einstellungen gerade gelten: im Match die des Werfers. */
  readonly turn: 'owner' | 'guest';
  change(edit: (save: SaveV2) => void): void;
  play(request: MatchRequest): void;
  /** Offenes Match, das weitergehen kann. */
  openMatch(): MatchState | null;
  resume(): void;
  discard(): void;
  reset(): void;
  /** Stellt einen Gegner hinter das Menü, `null` räumt die Bühne. */
  preview(rivalId: string | null): void;
}
