import { leadChanges, storyLine, topVisit, type MatchStory, type StoryVisit } from '../../game/flow/matchStory';
import { h } from '../dom';
import { svg } from '../radar';
import { storyDe as t } from '../texts/story.de';

const W = 300;
const H = 118;
const PAD = { left: 26, right: 12, top: 16, bottom: 12 };
const LEG_GAP = 12;

interface Spot {
  visit: StoryVisit;
  leg: number;
  x: number;
  y: number;
}

/** Zwei Kreidelinien laufen auf die Null zu, je Leg ein Abschnitt. */
export const storyCard = (story: MatchStory, names: readonly string[]): HTMLElement | null => {
  const { legs, start, seats } = story;
  const line = storyLine(story);
  if (!line || legs.length === 0) return null;
  const lengths = legs.map(({ visits }) => Math.max(...visits.map(({ no }) => no)));
  const rounds = lengths.reduce((sum, n) => sum + n, 0);
  const step = (W - PAD.left - PAD.right - LEG_GAP * (legs.length - 1)) / rounds;
  const y = (rest: number): number => PAD.top + (1 - rest / start) * (H - PAD.top - PAD.bottom);

  const board = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'story__chart', role: 'img', 'aria-label': t.chart(start) });
  for (const rest of [start, start / 2, 0]) board.append(svg('line', { x1: PAD.left, x2: W - PAD.right, y1: y(rest), y2: y(rest), class: 'story__grid' }));
  for (const rest of [start, 0]) board.append(svg('text', { x: PAD.left - 5, y: y(rest) + 3.5, class: 'story__label story__label--axis' }, String(rest)));

  const lines = svg('g', { class: 'story__lines' });
  const marks = svg('g', {});
  const spots: Spot[] = [];
  const top = topVisit(story);
  let left = PAD.left;
  legs.forEach((leg, i) => {
    if (i > 0) board.append(svg('line', { x1: left - LEG_GAP / 2, x2: left - LEG_GAP / 2, y1: PAD.top - 6, y2: H - PAD.bottom, class: 'story__leg' }));
    if (legs.length > 1) board.append(svg('text', { x: left, y: 10, class: 'story__label' }, t.leg(i + 1)));
    const x = (no: number): number => left + no * step;
    const changes = new Set(leadChanges(leg));
    for (let seat = 0; seat < seats; seat += 1) {
      const own = leg.visits.filter((visit) => visit.seat === seat).map((visit) => ({ visit, leg: i, x: x(visit.no), y: y(visit.rest) }));
      if (own.length === 0) continue;
      spots.push(...own);
      lines.append(svg('polyline', { points: [`${left},${y(start)}`, ...own.map((spot) => `${spot.x.toFixed(1)},${spot.y.toFixed(1)}`)].join(' '), class: `story__line story__line--${seat}` }));
      for (const { visit, x: cx, y: cy } of own) {
        const at = { cx: cx.toFixed(1), cy: cy.toFixed(1) };
        if (changes.has(visit)) marks.append(svg('circle', { ...at, r: 3.4, class: `story__dot story__dot--${seat}` }));
        if (visit.bust) marks.append(svg('path', { d: `M${cx - 3.2} ${cy - 3.2}l6.4 6.4m0-6.4l-6.4 6.4`, class: 'story__bust' }));
        else if (visit.rest === 0) marks.append(svg('circle', { ...at, r: 5, class: `story__dot story__dot--${seat} story__dot--end` }));
        else if (visit.chances > 0) marks.append(svg('circle', { ...at, r: 3.6, class: 'story__chance' }));
        if (visit === top && visit.score > 0) marks.append(svg('circle', { ...at, r: 3.4, class: `story__dot story__dot--${seat}` }), svg('text', { x: cx.toFixed(1), y: Math.max(cy - 7, 9).toFixed(1), class: 'story__label story__label--top' }, String(visit.score)));
      }
    }
    left += lengths[i] * step + LEG_GAP;
  });
  const ring = svg('circle', { r: 7, class: 'story__ring', visibility: 'hidden' });
  board.append(lines, marks, ring);

  // Links nach rechts, damit die Pfeiltasten dem Spiel folgen.
  spots.sort((a, b) => a.x - b.x || a.visit.seat - b.visit.seat);
  const visits = legs.flatMap((leg) => leg.visits);
  const text = h('p', { class: 'story__text', 'aria-live': 'polite' }, t.line(line, names));
  const show = (spot: Spot): void => {
    text.textContent = t.visit(spot.visit, seats > 1 ? names[spot.visit.seat] : '', legs.length > 1 ? spot.leg + 1 : null);
    ring.setAttribute('cx', spot.x.toFixed(1));
    ring.setAttribute('cy', spot.y.toFixed(1));
    ring.setAttribute('visibility', 'visible');
    slider.value = String(spots.indexOf(spot));
    slider.setAttribute('aria-valuetext', text.textContent);
  };
  const slider = h('input', { type: 'range', class: 'sr-only story__slider', min: 0, max: spots.length - 1, value: 0, 'aria-label': t.pick, oninput: () => show(spots[Number(slider.value)]) });
  board.addEventListener('click', (event) => {
    const box = board.getBoundingClientRect();
    const [px, py] = [((event.clientX - box.left) / box.width) * W, ((event.clientY - box.top) / box.height) * H];
    // Die Spalte zählt mehr als die Höhe, sonst springt man zwischen Nachbarn.
    const far = (spot: Spot): number => Math.abs(spot.x - px) * 2 + Math.abs(spot.y - py);
    show(spots.reduce((best, spot) => (far(spot) < far(best) ? spot : best)));
  });

  const used = [visits.some(({ bust }) => bust) && ['bust', '×', t.marks.bust], visits.some(({ bust, chances }) => !bust && chances > 0) && ['chance', '○', t.marks.chance]].filter((entry): entry is string[] => entry !== false);
  return h(
    'figure',
    { class: 'story' },
    h('div', { class: 'story__board' }, slider, board, h('p', { class: 'story__key' }, ...(seats > 1 ? names.map((name, seat) => h('span', {}, h('i', { class: `story__sample story__sample--${seat}` }), name)) : []), ...used.map(([id, sign, name]) => h('span', {}, h('b', { class: `story__sign story__sign--${id}`, 'aria-hidden': 'true' }, sign), name)))),
    h('figcaption', {}, text)
  );
};
