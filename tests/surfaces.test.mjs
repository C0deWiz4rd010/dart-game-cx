import { readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const listed = [...read('src/ui/picture.ts').match(/const SURFACES = \[(.+)\]/)[1].matchAll(/'([^']+)'/g)].map(([, name]) => name);

describe('Gerenderte Flächen der Menüs', () => {
  it('jede ist angemeldet, benutzt und klein genug', () => {
    const used = new Set([...`${read('src/styles/things.css')}${read('src/styles/shop.css')}${read('src/styles/bench.css')}${read('src/styles/notes.css')}${read('src/styles/plaque.css')}${read('src/styles/goals.css')}${read('src/styles/finale.css')}${read('src/styles/rail.css')}`.matchAll(/var\(--((?:schild|flaeche|zettel)-[a-z]+|zwecke|preisschild|werkbank|kalletafel|siegerband)\)/g)].map(([, name]) => name));
    expect([...used].sort()).toEqual([...listed].sort());
    const sizes = listed.map((name) => statSync(new URL(`../public/assets/ui/${name}.webp`, import.meta.url)).size);
    expect(sizes.reduce((sum, size) => sum + size, 0)).toBeLessThan(260 * 1024);
  });

  it('die Zeitung zieht keine Papierkarten auf Bildschirmhöhe', () => {
    // Beide heißen .paper. Ohne „dialog“ davor klaffte unter jeder Balkenkarte der Statistik ein leeres Feld.
    expect(read('src/styles/paper.css')).not.toMatch(/(^|\n)\s*\.paper(\[open\]|::backdrop)?\s*\{/);
  });
});
