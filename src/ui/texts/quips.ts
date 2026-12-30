import { choose } from '../../i18n/lang';
import { quipsDe } from './quips.de';
import { quipsEn } from './quips.en';

export const quips = choose(quipsDe, quipsEn);
