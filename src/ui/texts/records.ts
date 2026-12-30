import { choose } from '../../i18n/lang';
import type { SaveV2 } from '../../game/save/schema';
import { rivalryOf } from '../../game/arcade/records';
import type { MachineId } from '../../game/arcade/core';
import { cabinetText } from './cabinet';
import { recordsDe } from './records.de';
import { recordsEn } from './records.en';

export const recordsText = choose(recordsDe, recordsEn);

const pick = <T>(list: readonly T[], random: () => number): T | undefined => list[Math.floor(random() * list.length)];

/** Ein Satz über die Bestenlisten der Halle. Wer frisch überholt wurde, hat mehr zu sagen. */
export const recordTalk = (save: Pick<SaveV2, 'arcade'>, who: string, random: () => number = Math.random): string | null => {
  const { lost, ahead } = rivalryOf(save, who);
  const mood = lost.length > 0 && (ahead.length === 0 || random() < 0.65) ? 'lost' : 'ahead';
  const id: MachineId | undefined = pick(mood === 'lost' ? lost : ahead, random);
  const line = id && pick(recordsText.lines[who]?.[mood] ?? [], random);
  return line ? line.replace('{g}', cabinetText.games[id]?.title ?? '') : null;
};
