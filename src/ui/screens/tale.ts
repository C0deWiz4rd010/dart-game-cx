import { rivalById } from '../../game/ai/roster';
import { CHAPTERS, RANSOM } from '../../game/tale/chapters';
import { jarOf, taleMatch, taleNow, taleOf } from '../../game/tale/tale';
import { h } from '../dom';
import { coinChip, picture } from '../picture';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { showScene } from '../tale/go';
import { sideList } from '../tale/sideCard';
import { stepCard } from '../tale/stepCard';
import { taleDe as t } from '../texts/tale.de';
import { face } from './face';
import { createFrame, type FramedScreen } from './frame';

/** Das Kneipenbuch: Gurkenglas, nächster Schritt, wer in der Ecke steht und alle Kapitel. */
export const createTale = (router: Router, app: AppPort): FramedScreen =>
  createFrame(
    router,
    'tale',
    t.title,
    (refresh) => {
      const { career } = app.save;
      const { done, corner } = taleOf(career);
      const now = taleNow(career);
      const jar = jarOf(career);
      const share = Math.min(jar / RANSOM, 1);
      return [
        h('div', { class: 'jar' }, picture('glas'), h('div', {}, h('strong', {}, t.jar.title), h('span', {}, t.jar.of(jar, RANSOM)), h('i', { class: 'jar__bar', 'aria-hidden': 'true' }, h('b', { style: `width: ${(share * 100).toFixed(1)}%` })))),
        stepCard(app, router, refresh),
        corner ? h('p', { class: 'tale__corner' }, face(corner, ''), h('span', {}, h('strong', {}, t.corner(rivalById(corner).name)), h('small', {}, t.help.text(rivalById(corner).name)))) : null,
        h(
          'ol',
          { class: 'tale__book' },
          ...CHAPTERS.map((chapter, no) => {
            const [name, about] = t.chapters[chapter.id];
            const isDone = done.includes(chapter.id);
            const isNow = now?.chapter === chapter;
            // Noch einmal ansehen geht nur, was man schon kennt.
            const at = isDone ? chapter.steps.length : isNow ? taleOf(career).step : 0;
            const flags = new Set(taleOf(career).flags);
            const known = chapter.steps.slice(0, at).map((turn) => (typeof turn === 'function' ? turn(flags) : turn)).filter(({ kind }) => kind === 'scene');
            return h(
              'li',
              { class: `tale__page${isDone ? ' is-done' : isNow ? ' is-now' : ' is-ahead'}` },
              h('small', {}, t.no(no)),
              h('strong', {}, name),
              h('p', {}, about),
              known.length > 0 && h('details', {}, h('summary', {}, t.again), h('div', { class: 'tale__replay' }, ...known.map(({ id }) => h('button', { type: 'button', class: 'ghost', onclick: () => void showScene(app, router, chapter.id, id) }, t.goals[id] ?? id))))
            );
          })
        ),
        sideList(app, router, refresh)
      ];
    },
    {
      headEnd: () => coinChip(app.save.wallet.coins),
      onEnter: () => {
        const now = taleNow(app.save.career);
        app.preview(taleMatch(app.save.career)?.opponent ?? (now?.step.kind === 'scene' ? now.step.caller : 'kalle'));
      }
    }
  );
