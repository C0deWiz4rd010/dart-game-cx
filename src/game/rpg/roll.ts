import { isUnlocked } from '../career/career';
import { DART_SETS } from '../darts/catalogue';
import { INKS, INK_IDS, NEON_INKS, NEON_KEY, PRINT_IDS, FREE_PRINTS, printKey, type FlightPrint, type InkId } from '../darts/print';
import type { SaveV2 } from '../save/schema';
import { gearFor, withGear } from './gear';
import { PARTS, partKey, type PartKind, type Parts } from './parts';
import { rpgOf } from './player';
import type { SetGear } from './state';

/** Ein Pfeil vom Würfel: Barrel, Teile und Druck, alles aus dem eigenen Besitz. */
export interface Rolled {
  set: string;
  parts: Parts;
  print: FlightPrint | null;
}

/** So oft bekommt der Flight ein eigenes Muster, sonst behält er das des Sets. */
const PRINT_SHARE = 0.75;
/** So verschieden hell müssen Grund und Muster sein, sonst sieht man es auf der Scheibe nicht. */
const CONTRAST = 0.28;

const light = (id: InkId): number => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(INKS[id].slice(i, i + 2), 16) / 255);
  return 0.3 * r + 0.59 * g + 0.11 * b;
};

/** `last` kommt nicht gleich noch einmal, solange es eine Wahl gibt. */
export const rollDart = (save: Pick<SaveV2, 'wallet'>, random: () => number, last: string | null = null): Rolled => {
  const pick = <T>(list: readonly T[]): T => list[Math.min(Math.floor(random() * list.length), list.length - 1)];
  const has = (id: string): boolean => isUnlocked(save.wallet, id);
  const mine = DART_SETS.filter(({ id }) => has(`set:${id}`));
  const others = mine.filter(({ id }) => id !== last);
  const set = pick(others.length > 0 ? others : mine.length > 0 ? mine : DART_SETS.slice(0, 1)).id;
  const part = (kind: PartKind): string | null => pick([null, ...PARTS.filter((entry) => entry.kind === kind && has(partKey(entry.id))).map(({ id }) => id)]);
  const parts: Parts = { tip: part('tip'), shaft: part('shaft'), flight: part('flight') };
  if (random() >= PRINT_SHARE) return { set, parts, print: null };
  const motif = pick(PRINT_IDS.filter((id, i) => i < FREE_PRINTS || has(printKey(id))));
  const inks = INK_IDS.filter((id) => !NEON_INKS.includes(id) || has(NEON_KEY));
  const ground = pick(inks);
  const main = pick(inks.filter((id) => Math.abs(light(id) - light(ground)) >= CONTRAST));
  return { set, parts, print: { motif, ground, main, text: '' } };
};

/** Was vor dem Würfeln da war, für „Doch nicht“. */
export interface Before {
  rolled: string;
  set: string;
  worn: string;
  gear: SetGear | null;
}

const lookOf = (save: SaveV2, set: string): string => JSON.stringify([gearFor(save, set), save.owner.dart.barrelId]);

/** Baut den gewürfelten Pfeil an und nimmt ihn in die Hand. */
export const wearRoll = (save: SaveV2, { set, parts, print }: Rolled): Before => {
  const before = { set, worn: save.owner.dart.barrelId, gear: rpgOf(save).sets[set] ?? null };
  save.rpg = withGear(save, set, { parts, print: print ?? undefined });
  save.owner.dart.barrelId = set;
  return { ...before, rolled: lookOf(save, set) };
};

/** Zurück geht es nur, solange seit dem Wurf niemand daran geschraubt hat. */
export const canUndo = (save: SaveV2, before: Before): boolean => lookOf(save, before.set) === before.rolled;

export const undoRoll = (save: SaveV2, { set, worn, gear }: Before): void => {
  const rpg = rpgOf(save);
  const { [set]: _, ...sets } = rpg.sets;
  save.rpg = { ...rpg, sets: gear ? { ...sets, [set]: gear } : sets };
  save.owner.dart.barrelId = worn;
};

