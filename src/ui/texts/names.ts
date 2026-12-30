import { choose } from '../../i18n/lang';
import { namesDe } from './names.de';
import { namesEn } from './names.en';

export const namesText = choose(namesDe, namesEn);

/** Ein gespeicherter Name in der heutigen Sprache. Übersetzt wird nur, was das Spiel selbst vergeben hat. */
export const profileName = (name: string): string => {
  const at = [namesDe.seats, namesEn.seats].map((seats) => (seats as readonly string[]).indexOf(name)).find((i) => i >= 0);
  return at === undefined ? name : namesText.seats[at];
};
