import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const MANY = 'Punkte|Münzen|Darts|Pfeile|Pfeilen|Würfe|Siege|Siegen|Legs|Runden|Aufnahmen|Leben noch|Felder|Sterne|Tage|Treffern|Schritte|Stufen|Übungspunkte|Teile|Aufgaben|Minuten|Sekunden|Orden auf';
const WRONG = new RegExp(`(^|[^0-9.,:])1 (${MANY})( |$|[.,:!?])`);

/** Hier ist die Zahl immer größer als eins. */
const NEVER_ONE = /goOnText|stageNote|runner\.spoken|slate|stats\.best|cup\.legs|cup\.prize|daily\.reached|league\.de|award\.many|stats\.trend|careerDe\.group|traitCoins/;

/** Ruft jede Textfunktion mit lauter Einsen auf. Funktionen, die etwas anderes erwarten, werfen oder bleiben ohne Zahl. */
const findWrong = (value: unknown, path: string, found: string[]): void => {
  if (typeof value === 'function') {
    for (const args of [[1, 1, 1, 1], ['x', 1, 1, 1], [1, 'x', 1, 1], ['x', 'x', 1, 1]]) {
      try {
        const text: unknown = (value as (...all: unknown[]) => unknown)(...args);
        for (const line of [text].flat(3)) if (typeof line === 'string' && WRONG.test(line)) found.push(`${path}: ${line}`);
      } catch {
        // Andere Eingabe erwartet.
      }
    }
  } else if (typeof value === 'object' && value !== null) {
    for (const [key, entry] of Object.entries(value)) findWrong(entry, `${path}.${key}`, found);
  }
};

describe('Texte', () => {
  it('beugen die Einzahl richtig', async () => {
    const files = ['../src/ui/strings.de.ts', ...readdirSync('src/ui/texts').filter((file) => file.endsWith('.de.ts')).map((file) => `../src/ui/texts/${file}`)];
    const found: string[] = [];
    for (const file of files) findWrong(await import(file), file.replace(/^.*\//, ''), found);
    expect([...new Set(found)].filter((line) => !NEVER_ONE.test(line))).toEqual([]);
  });
});
