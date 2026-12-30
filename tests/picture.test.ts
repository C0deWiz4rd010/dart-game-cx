import { existsSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { DECOR } from '../src/game/bar/decor';
import { cssUrl, pictureCss } from '../src/ui/picture';

it('hat zu jedem Bild in der Auswahl und jedem Stück im Laden eine Datei', () => {
  const ids = [...new TextDecoder().decode(readFileSync('src/ui/picture.ts')).split(/^export /m)[1].matchAll(/'([a-z]+)'/g)].map(([, id]) => id);
  expect(ids.length).toBeGreaterThan(20);
  const files = [...ids, ...DECOR.map(({ id }) => `deko-${id}`)];
  expect(files.filter((name) => !existsSync(`public/assets/ui/${name}.webp`))).toEqual([]);
});

it('gibt CSS-Variablen eine vollständige Adresse, sonst sucht der Browser neben der CSS-Datei', () => {
  expect(pictureCss('bar', 'https://spiel.test/')).toBe('url("https://spiel.test/assets/ui/bar.webp")');
  expect(cssUrl('./assets/dart/stammgast-leiste.webp', 'https://spiel.test/dart/')).toBe('url("https://spiel.test/dart/assets/dart/stammgast-leiste.webp")');
  expect(cssUrl('blob:https://spiel.test/1-2', 'https://spiel.test/')).toBe('url("blob:https://spiel.test/1-2")');
});
