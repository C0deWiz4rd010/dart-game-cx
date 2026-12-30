import { choose } from '../../i18n/lang';
import { pressureDe } from './pressure.de';
import { pressureEn } from './pressure.en';

export const pressureText = choose(pressureDe, pressureEn);
