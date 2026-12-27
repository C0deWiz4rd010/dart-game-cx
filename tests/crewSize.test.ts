import { describe, expect, it } from 'vitest';
import type { Crew } from '../src/game/save/setupChoice';
import { crewSize, resizeCrew, type CrewSize } from '../src/ui/screens/setup';

const known = ['heinz', 'kalle', 'mia', 'bruno'];
const crew: Crew = { kind: 'rivals', rivals: ['mia'], people: 2 };

describe('Spielertasten am STRIKE-O-MAT', () => {
  it('jede Taste ergibt genau so viele Leute, gegen Gäste und unter Freunden', () => {
    for (const kind of ['solo', 'rivals', 'people'] as const)
      for (const size of [1, 2, 3, 4] as CrewSize[]) expect(crewSize(resizeCrew({ ...crew, kind }, size, known))).toBe(size);
  });

  it('behält gewählte Gegner und nimmt niemanden doppelt', () => {
    expect(resizeCrew(crew, 4, known).rivals).toEqual(['mia', 'heinz', 'kalle']);
    expect(resizeCrew({ ...crew, rivals: ['mia', 'bruno', 'kalle'] }, 2, known).rivals).toEqual(['mia']);
  });

  it('allein bleibt die Auswahl für das nächste Mal stehen', () => {
    expect(resizeCrew(crew, 1, known)).toEqual({ ...crew, kind: 'solo' });
  });
});
