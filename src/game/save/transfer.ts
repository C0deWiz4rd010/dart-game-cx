import { MEDALS, hasMedal } from '../album/medals';
import type { TierId } from '../career/ladder';
import { playerLevel, rpgOf } from '../rpg/player';
import { asRecord, parseSave, type SaveV2 } from './schema';

/** Erkennungszeichen, damit niemand versehentlich eine fremde Datei einliest. */
const GAME = 'dart-strike';

/** Der ganze Spielstand samt offenen Matches als Text, für eine Datei oder eine Nachricht an sich selbst. */
export const packSave = (save: SaveV2, matches: readonly unknown[] = []): string => JSON.stringify({ spiel: GAME, save, ...(matches.length > 0 && { matches }) });

export type ReadProblem = 'empty' | 'foreign' | 'newer' | 'broken';
/** Die Matches prüft erst `OpenMatches.restore`. */
export type ReadResult = { save: SaveV2; matches: readonly unknown[] } | { problem: ReadProblem };

/** Liest einen Text von `packSave`. Was ein Nachrichtendienst davor oder dahinter setzt, stört nicht. */
export const unpackSave = (text: string): ReadResult => {
  if (text.trim() === '') return { problem: 'empty' };
  const [from, to] = [text.indexOf('{'), text.lastIndexOf('}')];
  if (from < 0) return { problem: 'foreign' };
  let raw: unknown;
  try {
    raw = JSON.parse(text.slice(from, to + 1));
  } catch {
    return { problem: text.includes(GAME) ? 'broken' : 'foreign' };
  }
  const { spiel, save, matches } = asRecord(raw);
  if (spiel !== GAME) return { problem: 'foreign' };
  const { version } = asRecord(save);
  if (typeof version === 'number' && version > 2) return { problem: 'newer' };
  const good = parseSave(save);
  return good ? { save: good, matches: Array.isArray(matches) ? matches : [] } : { problem: 'broken' };
};

/** Ton, Grafik und Steuerung gehören zum Gerät und bleiben, wie sie dort eingestellt sind. */
export const onThisDevice = (save: SaveV2, here: SaveV2): SaveV2 => ({ ...save, settings: here.settings });

/** Woran man einen Spielstand wiedererkennt. */
export interface SaveDigest {
  name: string;
  level: number;
  coins: number;
  medals: number;
  tier: TierId;
  darts: number;
  /** Zeitpunkt der letzten Änderung, leer, wenn unbekannt. */
  updatedAt: string;
}

export const digestOf = (save: SaveV2): SaveDigest => ({
  name: save.owner.name,
  level: playerLevel(rpgOf(save)).level,
  coins: save.wallet.coins,
  medals: MEDALS.filter(({ id }) => hasMedal(save, id)).length,
  tier: save.career.tier,
  darts: save.stats.darts,
  updatedAt: save.updatedAt
});
