import { describe, expect, it } from 'vitest';
import { LESSONS, advance, lessonOf, lessonTarget, startTutorial, type TutorialEvent, type TutorialState } from '../src/game/flow/tutorial';
import { aimPoint } from '../src/game/rules/board';
import { tutorialDe } from '../src/ui/texts/tutorial.de';

const dart = (fieldId: string, offMs = 0): TutorialEvent => ({ t: 'throw', aim: aimPoint(fieldId), fieldId, offMs });
const run = (events: TutorialEvent[], from: TutorialState = startTutorial()): TutorialState => events.reduce(advance, from);
const rest = (aim = aimPoint('S20'), dtMs = 100): TutorialEvent => ({ t: 'aim', aim, dtMs });

describe('Tutorial', () => {
  it('führt durch alle fünf Lektionen', () => {
    let state = run([rest(), rest(), rest(), rest()]);
    expect(lessonOf(state)).toBe('throw');
    state = run([dart('S5', 400)], state);
    expect(lessonOf(state)).toBe('timing');
    state = run([dart('S5', -300), dart('S5', 40)], state);
    expect(lessonOf(state)).toBe('field');
    expect(lessonTarget(state)).toEqual({ id: 'S20', whole: true });
    state = run([dart('S1'), dart('T20')], state);
    expect(lessonTarget(state)).toEqual({ id: 'D16', whole: false });
    state = run([dart('S16'), dart('D16')], state);
    expect(state).toMatchObject({ index: LESSONS.length, finished: true });
    expect(advance(state, dart('D16'))).toBe(state);
  });

  it('verlangt ein ruhiges Fadenkreuz statt eines Vorbeihuschens', () => {
    const state = run([rest(), rest(), rest(aimPoint('S3')), rest(), rest(), rest()]);
    expect(lessonOf(state)).toBe('aim');
  });

  it('lässt niemanden hängen, der danebenwirft', () => {
    let state = startTutorial();
    let throws = 0;
    while (lessonOf(state) && throws < 50) {
      state = advance(state, dart('MISS', 600));
      throws += 1;
    }
    expect(lessonOf(state)).toBeNull();
    expect(state.finished).toBe(false);
    expect(throws).toBeLessThanOrEqual(20);
  });

  it('erklärt jede Lektion für Finger, Maus und Tastatur', () => {
    for (const lesson of LESSONS) for (const text of Object.values(tutorialDe.texts[lesson])) expect(text.length).toBeGreaterThan(20);
  });
});
