import { choose } from '../../i18n/lang';
import { guideDe } from './guide.de';
import { guideEn } from './guide.en';

export const guideText = choose(guideDe, guideEn);
export type { Guide } from './guide.de';
