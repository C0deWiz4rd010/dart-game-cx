import { choose } from '../i18n/lang';
import { de, fieldName as fieldNameDe } from './strings.de';
import { en, fieldName as fieldNameEn } from './strings.en';

/** Menüs, Match und Hinweise. Alles andere liegt nach Themen in `texts/`. */
export const strings = choose(de, en);
export const fieldName = choose(fieldNameDe, fieldNameEn);
