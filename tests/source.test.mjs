import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = fileURLToPath(new URL('../src/', import.meta.url));
const files = (dir) => readdirSync(root + dir, { recursive: true }).map(String).filter((f) => f.endsWith('.ts')).map((f) => `${dir}/${f}`);
const code = (file) => readFileSync(root + file, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');

describe('Quelltext', () => {
  it('Regeln, Ablauf, KI, Wurf, Karriere und Dart-Sets kennen weder DOM noch Three.js noch echten Zufall', () => {
    const present = readdirSync(root + 'game');
    const pure = ['rules', 'flow', 'ai', 'throw', 'career', 'darts', 'bar'].filter((dir) => present.includes(dir)).flatMap((dir) => files(`game/${dir}`));
    expect(pure.length).toBeGreaterThan(10);
    for (const file of pure) {
      expect(code(file), file).not.toMatch(/Math\.random|Date\.now|new Date|performance\.|(?<![.\w])(document|window)\.|from 'three/);
    }
  });

  it('sichtbare Texte haben echte Umlaute und keine alten englischen Beschriftungen', () => {
    for (const file of files('ui')) {
      expect(code(file), file).not.toMatch(/Wuerfe|Laenger|fuer |zurueck|Rechtshaender|Schliessen|Praezision|Sweet spot|Reduced Motion|Handedness|How to Play/);
    }
  });
});
