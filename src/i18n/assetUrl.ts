import { ENGLISH_ASSETS } from './englishAssets';
import { LANG } from './lang';

/** Adresse einer Datei aus public/assets, auch wenn das Spiel in einem Unterordner liegt. Steht etwas Deutsches darauf, gibt es daneben eine englische Fassung. */
export const assetUrl = (path: string): string => `${import.meta.env.BASE_URL}assets/${LANG === 'en' && ENGLISH_ASSETS.has(path) ? 'en/' : ''}${path}`;
