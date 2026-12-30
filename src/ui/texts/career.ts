import { choose } from '../../i18n/lang';
import { careerDe } from './career.de';
import { careerEn } from './career.en';

export const careerText = choose(careerDe, careerEn);
