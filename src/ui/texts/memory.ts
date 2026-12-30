import { choose } from '../../i18n/lang';
import { albumOf, recordOf } from '../../game/album/rivals';
import { memoryOf, type Memory } from '../../game/bar/memory';
import type { SaveV2 } from '../../game/save/schema';
import { memoryDe } from './memory.de';
import { memoryEn } from './memory.en';
import { quips } from './quips';

export const memoryText = choose(memoryDe, memoryEn);

const lines = (memory: Memory, id: string): readonly string[] => memoryText.lines[id]?.[memory] ?? (memory === 'beaten' ? quips[id]?.lose : memory === 'won' ? quips[id]?.win : undefined) ?? [];

const pick = (list: readonly string[], random: () => number): string | null => list[Math.floor(random() * list.length)] ?? null;

type Known = Pick<SaveV2, 'album' | 'career' | 'errands'>;

const inWords = (n: number): string => memoryText.counts[n - 3] ?? String(n);

/** Ein Satz zum letzten Match oder zur ersten Begegnung, `null`, wenn es dazu nichts zu sagen gibt. */
export const remember = (save: Known, id: string, random: () => number = Math.random): string | null => {
  const memory = memoryOf(save, id);
  return memory && (pick(lines(memory, id), random)?.replace('{n}', String(albumOf(save).last?.big ?? 0)).replace('{v}', inWords(recordOf(save, id).slump ?? 0)) ?? null);
};

let told = '';
let heard = new Set<string>();
let greeted = new Set<string>();
/** Mit einem anderen Spielstand kennt einen niemand mehr. */
export const forgetTalks = (): void => {
  [told, heard, greeted] = ['', new Set(), new Set()];
};

/** Jeder sagt seinen Satz nur einmal, ob auf der Karte oder im Vorbeigehen. */
export const news = (save: Known, id: string, random: () => number = Math.random): string | null => {
  const { album } = save;
  const now = JSON.stringify([album?.last, album?.last && album.rivals[album.last.id]?.met]);
  if (now !== told) [told, heard] = [now, new Set()];
  const said = memoryOf(save, id) === 'first' ? greeted : heard;
  if (said.has(id)) return null;
  said.add(id);
  return remember(save, id, random);
};

/** Dasselbe, sonst der übliche Gruß. */
export const remark = (save: Known, id: string, random: () => number = Math.random): string | null => news(save, id, random) ?? pick(quips[id]?.greet ?? [], random);

/** Kleine Bilanz unter dem Namen, leer vor dem ersten Ergebnis. */
export const tally = (save: Known, id: string): string => {
  const { won, lost } = recordOf(save, id);
  if (won + lost === 0) return '';
  return memoryText.tally(won, lost);
};
