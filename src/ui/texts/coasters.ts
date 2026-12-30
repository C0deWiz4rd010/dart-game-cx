import { choose } from '../../i18n/lang';
import { coasterDe } from './coasters.de';
import { coasterEn } from './coasters.en';

export const coasterText = choose(coasterDe, coasterEn);
