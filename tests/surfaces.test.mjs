import { readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const listed = [...read('src/ui/picture.ts').match(/const SURFACES = \[(.+)\]/)[1].matchAll(/'([^']+)'/g)].map(([, name]) => name);

describe('Gerenderte Flächen der Menüs', () => {
  it('jede ist angemeldet, benutzt und klein genug', () => {
    const used = new Set([...`${read('src/styles/things.css')}${read('src/styles/shop.css')}`.matchAll(/var\(--((?:schild|flaeche)-[a-z]+|zwecke|preisschild)\)/g)].map(([, name]) => name));
    expect([...used].sort()).toEqual([...listed].sort());
    const sizes = listed.map((name) => statSync(new URL(`../public/assets/ui/${name}.webp`, import.meta.url)).size);
    expect(sizes.reduce((sum, size) => sum + size, 0)).toBeLessThan(160 * 1024);
  });
});
