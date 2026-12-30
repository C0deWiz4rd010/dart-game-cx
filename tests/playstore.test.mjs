import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const texts = JSON.parse(readFileSync('docs/playstore/texte.json', 'utf8'));
/** Google zählt Zeichen, nicht Bytes. Stand 30.12.2026. */
const MOST = { name: 30, kurz: 80, lang: 4000, neu: 500 };

describe('Texte für den Play Store', () => {
  it.each(['de', 'en'])('%s passt in die Felder und verspricht nichts Verbotenes', (lang) => {
    for (const [field, most] of Object.entries(MOST)) {
      const text = texts[lang][field];
      expect([...text].length, `${lang}.${field}`).toBeLessThanOrEqual(most);
      expect(text, `${lang}.${field}`).not.toMatch(/\p{Extended_Pictographic}/u);
    }
    // Ränge, Preise und Aufforderungen lehnt Google in Name und Kurztext ab.
    expect(`${texts[lang].name} ${texts[lang].kurz}`).not.toMatch(/\b(?:best|beste[rs]?|top|#1|new|neu|free|gratis|kostenlos|download|install\w*)\b/i);
  });

  it('beschreibt jedes Bild in beiden Sprachen kurz genug', () => {
    const { de, en } = texts.bilder;
    expect(de.map(([id]) => id)).toEqual(en.map(([id]) => id));
    expect(de).toHaveLength(8);
    for (const [, , alt] of [...de, ...en]) expect(alt.length).toBeLessThanOrEqual(140);
  });
});
