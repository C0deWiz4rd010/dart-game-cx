import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** Prüft die englischen Texte. `ONLY=bar,hall` beschränkt auf einzelne Dateien. */
const only = process.env.ONLY?.split(',').filter(Boolean);
const FILES = [
  { name: 'strings', path: '../src/ui/strings' },
  ...['../src/ui/texts/', '../src/ui/texts/tale/'].flatMap((folder) =>
    readdirSync(folder.replace('../', '')).filter((file) => file.endsWith('.en.ts')).map((file) => ({ name: file.slice(0, -6), path: folder + file.slice(0, -6) })))
].filter(({ name }) => !only || only.includes(name));

/** Umlaute, deutsche Anführungszeichen, häufige Wörter und die Namen der deutschen Fassung. */
const GERMAN = new RegExp(
  // Platzhalter wie {ich} zählen nicht.
  '[äöüßÄÖÜ„“\u00AD]|(?<![\\p{L}’])(?:der|das|und|ist|nicht|ein|eine|einen|dein|deine|du|ich|wir|mit|auf|von|bei|noch|nur|auch|kein|keine|wer|wie|wenn|zum|zur|Punkte|Karte|Spiel|Spiele|Zahl|Zahlen|Runde|Gegner|Scheibe|Doppel|Wurf|Pfeil|Orden|Stufe|Zeit|Gast|Heinz|Kalle|Bruno|Lotte|Jule|Uwe|Gerda|Ronny|Willi|Pia|Enno|Violetta|Samt|Viktor|Kron|Klabauter|Triple 20)(?!\\p{L})',
  'u'
);
/** Stellen, an denen ein Treffer richtig ist. */
const FINE = /Deutsch|Triple the cat/;

/** Feste Namen, die länger sind als das Deutsche. Am Bildschirm nachgesehen. */
const LONG = /^(?:Chase the Light|Steadiness|The Lucky Arrow|Change machine|Cookie Heist|Needle’s Eye|Northern Light|Gingerbread Heart|District League)$/i;

/** Alle Texte im Quelltext, ohne Kommentare, Importe und Kennungen. */
const literals = (source: string): string[] => {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/^import .*$/gm, '');
  return [...code.matchAll(/'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`|"((?:[^"\\\n]|\\.)*)"/g)].map((match) => match[1] ?? match[2] ?? match[3]).filter((text) => /[A-ZÄÖÜ ]|[äöüß]/.test(text));
};

const load = async (path: string): Promise<unknown[]> => Object.entries((await import(path)) as Record<string, unknown>).map(([, value]) => value);

/** Geht beide Fassungen gemeinsam durch. */
const walk = (de: unknown, en: unknown, at: string, see: (de: string, en: string, at: string) => void): void => {
  if (typeof de === 'string' && typeof en === 'string') return see(de, en, at);
  if (de && en && typeof de === 'object' && typeof en === 'object') for (const key of Object.keys(de)) walk((de as Record<string, unknown>)[key], (en as Record<string, unknown>)[key], `${at}.${key}`, see);
};
const holes = (text: string): string => [...text.matchAll(/\{\w+\}/g)].map(([hole]) => hole).sort().join();

const MANY = 'points|coins|darts|legs|throws|visits|wins|rounds|fields|numbers|lives|stars|days|hits|steps|levels|parts|errands|minutes|seconds|medals|tokens|times|matches|games|beer mats|talents|sets|losses|doubles|trebles';
const WRONG = new RegExp(`(^|[^0-9.,:/])1 (?:more |new )?(?:${MANY})\\b`);
/** Hier ist die Zahl immer größer als eins. */
const NEVER_ONE = /(?:edart|night)\.win|slate|award\.many|cup\.legs|goOnText|stageNote/;
const ones = (value: unknown, at: string, found: string[]): void => {
  if (typeof value === 'function') {
    for (const args of [[1, 1, 1, 1], ['x', 1, 1, 1], [1, 'x', 1, 1], ['x', 'x', 1, 1]]) {
      try {
        const text = String((value as (...given: unknown[]) => unknown)(...args));
        if (WRONG.test(text) && !NEVER_ONE.test(at)) found.push(`${at}: ${text}`);
      } catch {
        // Diese Funktion erwartet etwas anderes.
      }
    }
  } else if (value && typeof value === 'object') for (const [key, inner] of Object.entries(value)) ones(inner, `${at}.${key}`, found);
};

describe('Englisch', () => {
  for (const { name, path } of FILES) {
    it(`${name}: keine deutschen Reste`, () => {
      const left = literals(String(readFileSync(`${path.replace('../', '')}.en.ts`))).filter((text) => GERMAN.test(text.replace(/\{\w+\}/g, '')) && !FINE.test(text));
      expect(left).toEqual([]);
    });

    it(`${name}: Platzhalter, Länge und Einzahl stimmen`, async () => {
      const [de, en] = await Promise.all([load(`${path}.de`), load(`${path}.en`)]);
      const wrong: string[] = [];
      de.forEach((value, i) =>
        walk(value, en[i], name, (a, b, at) => {
          if (holes(a) !== holes(b)) wrong.push(`${at}: Platzhalter ${holes(a)} und ${holes(b)}`);
          const room = Math.max(a.length + 3, a.length * 1.2);
          if (a.length <= 40 && b.length > room && !LONG.test(b)) wrong.push(`${at}: ${b.length} statt höchstens ${Math.floor(room)} Zeichen, „${a}“ → ‘${b}’`);
          if (a.length > 40 && b.length > Math.max(a.length * 1.25, 60)) wrong.push(`${at}: viel länger als das Deutsche, ‘${b}’`);
        })
      );
      en.forEach((value) => ones(value, name, wrong));
      expect(wrong).toEqual([]);
    });
  }
});
