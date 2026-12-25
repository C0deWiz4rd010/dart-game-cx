import { expect, it } from 'vitest';
import { pictureCss } from '../src/ui/picture';

it('gibt CSS-Variablen eine vollständige Adresse, sonst sucht der Browser neben der CSS-Datei', () => {
  expect(pictureCss('bar', 'https://spiel.test/')).toBe('url("https://spiel.test/assets/ui/bar.webp")');
});
