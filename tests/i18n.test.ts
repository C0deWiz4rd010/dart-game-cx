import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { pickLang } from '../src/i18n/lang';
import { parseMatch } from '../src/game/save/matchSnapshot';
import { profileName } from '../src/ui/texts/names';

const load = async (path: string): Promise<Record<string, unknown>> => (await import(path)) as Record<string, unknown>;
/** Alle Textdateien mit ihrem Gegenstück. */
const PAIRS = [
  ['../src/ui/strings.de', '../src/ui/strings.en'],
  ...['../src/ui/texts/', '../src/ui/texts/tale/'].flatMap((folder) =>
    readdirSync(folder.replace('../', '')).filter((file) => file.endsWith('.de.ts')).map((file) => [folder + file.slice(0, -3), folder + file.replace('.de.ts', '.en')]))
] as const;

/** Wo der Aufbau zweier Texte auseinandergeht. */
const gaps = (de: unknown, en: unknown, at: string): string[] => {
  if (typeof de !== typeof en) return [`${at}: ${typeof de} und ${typeof en}`];
  if (typeof de === 'number' || typeof de === 'boolean') return de === en ? [] : [`${at}: ${String(de)} und ${String(en)}`];
  if (typeof de === 'string') return (de === '') === (en === '') ? [] : [`${at}: einmal leer`];
  if (typeof de === 'function') return [];
  if (de === null || en === null) return de === en ? [] : [`${at}: einmal null`];
  const [a, b] = [de, en] as [Record<string, unknown>, Record<string, unknown>];
  const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])];
  return keys.flatMap((key) => (key in a && key in b ? gaps(a[key], b[key], `${at}.${key}`) : [`${at}.${key}: fehlt in ${key in a ? 'en' : 'de'}`]));
};

describe('Sprachen', () => {
  it('nimmt erst die eigene Wahl, dann die des Handys, sonst Englisch', () => {
    expect(pickLang('en', ['de-DE'])).toBe('en');
    expect(pickLang('de', ['en-US'])).toBe('de');
    expect(pickLang(null, ['de-AT', 'en'])).toBe('de');
    expect(pickLang(null, ['fr-FR', 'de'])).toBe('en');
    expect(pickLang('klingonisch', [])).toBe('en');
  });

  it('beide Fassungen haben denselben Aufbau', async () => {
    expect(PAIRS.length).toBeGreaterThan(60);
    for (const [de, en] of PAIRS) {
      const [a, b] = await Promise.all([load(de), load(en)]);
      const names = Object.keys(a);
      expect(Object.keys(b).length, en).toBe(names.length);
      for (const name of names) {
        const twin = name in b ? name : name === 'de' ? 'en' : name.replace(/De$/, 'En');
        expect(gaps(a[name], b[twin], `${de.split('/').slice(-1)[0]} ${name}`)).toEqual([]);
      }
    }
  });

  it('übersetzt gespeicherte Namen, aber nur die aus dem Spiel', () => {
    expect(profileName('You')).toBe('Du');
    expect(profileName('Guest 2')).toBe('Gast 2');
    expect(profileName('Lena')).toBe('Lena');
    expect(parseMatch(null)).toBeNull();
  });
});
