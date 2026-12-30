import { describe, expect, it } from 'vitest';
import { STRESS, stressParts } from '../src/ui/texts/stress';
import { extrasDe } from '../src/ui/texts/extras.de';
import { extrasEn } from '../src/ui/texts/extras.en';
import { ERRANDS } from '../src/game/extras/errands';

const keys = (text: string, lang: 'de' | 'en' = 'de'): string[] => stressParts(text, STRESS[lang]).filter((_, i) => i % 2 === 1);

describe('Hervorhebung in Aufträgen', () => {
  it('hebt Tätigkeit und Zahl hervor, aber keine Wortteile', () => {
    expect(keys('Wirf genau 57 in einer Aufnahme')).toEqual(['Wirf', '57']);
    expect(keys('Hol 8.000 Punkte bei Turbo 3000')).toEqual(['Hol', '8.000', 'Turbo 3000']);
    expect(keys('Wirf für mich eine 57. So alt war ich.')).toEqual(['Wirf', '57']);
    expect(keys('Holz und Doppeldecker, dreist')).toEqual([]);
    expect(keys('Hit the 19 six times', 'en')).toEqual(['Hit', '19', 'six times']);
    expect(stressParts('Triff vier Triple', STRESS.de).join('')).toBe('Triff vier Triple');
  });

  it('findet in jedem Auftrag etwas, aber selten den ganzen Satz', () => {
    for (const { id } of ERRANDS) {
      for (const [lang, texts] of [['de', extrasDe], ['en', extrasEn]] as const) {
        const text = texts.errands.textOf(id);
        const found = keys(text, lang);
        expect(found.length, text).toBeGreaterThan(1);
        // Ganz kurze Aufträge wie „Triff vier Triple“ dürfen ganz fett sein.
        if (text.length > 32) expect(found.join('').length / text.length, text).toBeLessThan(0.85);
      }
    }
  });
});
