import type { SaveV2 } from '../save/schema';
import { LEAGUE_FINAL, leagueWins } from './league';

/** Lotte lüftet die Plane erst, wenn der DART-O-MAT besiegt ist. */
export const isNightReady = ({ career }: Pick<SaveV2, 'career'>): boolean => leagueWins(career, LEAGUE_FINAL) > 0;

/** Die Plane ist weg, an der NACHTSCHICHT darf gespielt werden. */
export const isNightOpen = (save: Pick<SaveV2, 'career' | 'arcade'>): boolean => isNightReady(save) && save.arcade?.night === true;
