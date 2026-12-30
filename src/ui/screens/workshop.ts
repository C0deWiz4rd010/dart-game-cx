import { isUnlocked } from '../../game/career/career';
import { DART_SETS, dartSetById, type DartSet } from '../../game/darts/catalogue';
import type { FlightPrint } from '../../game/darts/print';
import { emptySetStats, setQuotes } from '../../game/darts/setStats';
import { TEST_FORMAT, humanSeat } from '../../game/flow/matchSetup';
import { freePolish, dressedSet, gearFor, statSources, totals, type StatSource } from '../../game/rpg/gear';
import type { PartKind, Parts } from '../../game/rpg/parts';
import { setLevel } from '../../game/rpg/setLevel';
import type { StatId } from '../../game/rpg/state';
import { assetUrl } from '../../game/three/assets';
import type { PieceId } from '../../game/darts/assembly';
import { BenchStage } from '../../game/three/BenchStage';
import { prefersReducedMotion } from '../a11y/motion';
import { button, centreChecked, h, facts } from '../dom';
import { formatName } from '../hud/matchView';
import { icon } from '../icons';
import { radar } from '../radar';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { strings } from '../strings';
import { rpgText } from '../texts/rpg';
import { partsTab } from './assembly';
import { polishTab, type Bench } from './bench';
import { tryThrow } from './goods';
import { tip } from './tip';
import { statLens } from './statLens';
import { createFrame, type FramedScreen } from './frame';
import { levelBar } from './levelBar';
import { lockBox } from './lock';

const t = strings.dart;
type Tab = keyof typeof rpgText.tabs;
const lockId = (set: DartSet): string => `set:${set.id}`;
const signed = (n: number): string => (n === 0 ? '±0' : n > 0 ? `+${n}` : `−${-n}`);

/** Unter 40 und über 90 wirkt ein Wert nicht mehr, der Balken zeigt genau diesen Bereich. */
const share = (value: number): string => `${((value - 40) / 50) * 100}%`;

type Sources = Record<StatId, StatSource>;

/** Woher ein Wert kommt, nur was etwas beiträgt. */
const origin = ({ set, polish, parts, training }: StatSource): string => {
  const { sources } = rpgText.bench;
  const extra = [[sources.polish, polish], [sources.parts, parts], [sources.training, training]] as const;
  return [`${sources.set} ${set}`, ...extra.filter(([, n]) => n !== 0).map(([name, n]) => `${name} ${signed(n)}`)].join(' · ');
};

const values = (set: DartSet, worn: DartSet, now: Sources, other: Sources): HTMLElement => {
  const compare = set !== worn;
  const row = (name: string, text: string, value: string, change: number, bar: [number, number] | null): HTMLElement =>
    h(
      'li',
      {},
      h('span', { class: 'values__name' }, name, h('small', {}, text)),
      bar &&
        h(
          'span',
          { class: 'values__bar', 'aria-hidden': 'true' },
          h('i', { style: `width:${share(bar[0])}` }),
          compare && h('b', { style: `left:${share(bar[1])}` })
        ),
      h('strong', {}, value, compare && h('small', { class: !bar ? undefined : change > 0 ? 'up' : change < 0 ? 'down' : undefined }, signed(change)))
    );
  return h(
    'ul',
    { class: 'values' },
    ...(Object.keys(t.stats) as (keyof typeof t.stats)[]).map((key) => {
      const [name, text] = t.stats[key];
      const { total } = now[key];
      return row(name, total === set.stats[key] && now[key].parts === 0 ? text : origin(now[key]), String(total), total - other[key].total, [total, other[key].total]);
    }),
    row(t.weight, t.weightText, t.grams(set.stats.weightG), set.stats.weightG - worn.stats.weightG, null)
  );
};

export const statistics = (app: AppPort, set: DartSet): HTMLElement => {
  const r = t.record;
  const stats = app.save.setStats?.[set.id] ?? emptySetStats();
  if (stats.darts === 0) return h('p', { class: 'note' }, r.empty);
  const quotes = setQuotes(stats);
  const percent = (value: number | null): string => (value === null ? '–' : strings.percent(value));
  return facts([
    [r.darts, String(stats.darts)],
    [r.perDart, quotes.pointsPerDart === null ? '–' : strings.number(quotes.pointsPerDart)],
    [r.trebles, percent(quotes.trebles)],
    [r.doubles, percent(quotes.doubles)],
    [r.bull, percent(quotes.bull)],
    [r.stuck, percent(quotes.stuck)],
    [r.count180, String(stats.count180)],
    [r.legs, String(stats.legs)],
    ...Object.entries(stats.bestLegs).map(([format, darts]) => [r.best(formatName(format)), r.bestDarts(darts)] as const)
  ]);
};

/** Dart-Sets ansehen, vergleichen und auswählen. Ansehen geht immer, in die Hand nehmen nur, was freigespielt ist. */
export const createWorkshop = (router: Router, app: AppPort): FramedScreen => {
  let stage: BenchStage | null = null;
  let shown = DART_SETS[0];
  let tab: Tab = 'set';
  /** Teile zur Ansicht, die noch nicht gekauft sind. */
  let draft: Parts | null = null;
  /** Druck zur Ansicht, der noch nicht gekauft ist. */
  let print: FlightPrint | null = null;
  let sheet: 'form' | 'print' = 'form';
  /** Welches Teil auf der Bank gerade dran ist. */
  let piece: PieceId = 'flight';
  /** Gerade beim Probewurf. Danach liegt dasselbe wieder auf der Bank. */
  let isTrying = false;
  const test = (set: DartSet, parts: Parts): void => {
    isTrying = true;
    tryThrow(app, set.id, parts);
  };
  const worn = (): DartSet => dartSetById(app.save.owner.dart.barrelId);
  const unlocked = (set: DartSet): boolean => isUnlocked(app.save.wallet, lockId(set));

  const screen: FramedScreen = createFrame(
    router,
    'workshop',
    t.title,
    (refresh) => {
      const again = (): void => {
        refresh();
        centre();
        screen.el.querySelector<HTMLInputElement>('.sets input:checked')?.focus({ preventScroll: true });
      };
      /** Mit dem Ausbau, aber noch ohne den angesehenen Teil im Spielstand. */
      const gear = () => ({ ...gearFor(app.save, shown.id), ...(draft && { parts: draft }), ...(print && { print }) });
      const showModel = (fitted: PartKind | null = null): void => {
        if (!stage) return;
        stage.isOpen = tab === 'parts';
        stage.chosen = piece;
        void stage.show(dressedSet(app.save, shown.id, gear()), fitted);
      };
      const bench = (): Bench => ({
        app, router, set: shown, draft, piece, print, sheet,
        setSheet: (next) => {
          sheet = next;
          print = null;
          redraw();
        },
        tryPrint: (next) => {
          print = next;
          redraw();
        },
        setPiece: (id) => {
          piece = id;
          print = null;
          redraw();
        },
        tryOn: (parts, fitted) => {
          draft = parts;
          redraw(fitted);
        },
        again: () => redraw(),
        test: (parts) => test(shown, parts)
      });
      const net = (): SVGElement => {
        const now = totals(statSources(app.save, shown, gear()));
        const mine = worn();
        return radar(now, totals(statSources(app.save, mine)));
      };
      /** Verglichen wird mit dem, was gerade am meisten sagt: angebaut, in der Hand oder ab Werk. */
      const lens = (): HTMLElement => {
        const mine = worn();
        const { stats } = shown;
        const [before, versus] = draft
          ? [totals(statSources(app.save, shown)), rpgText.lens.fitted]
          : shown === mine
            ? [stats, rpgText.lens.stock]
            : [{ ...mine.stats, ...totals(statSources(app.save, mine)) }, rpgText.lens.other(mine.name)];
        return statLens({ now: { ...stats, ...totals(statSources(app.save, shown, gear())) }, before: { ...stats, ...before }, versus, assist: app.save.owner.assist });
      };
      const setTab = (): (Node | null)[] => {
        const mine = worn();
        // Mit den eigenen Darts zählt der Probewurf, mit allen anderen ist er nur zum Ausprobieren.
        const trial = button(rpgText.bench.test, () => (shown === mine ? app.play({ format: TEST_FORMAT, seats: [humanSeat(app.save.owner.name, 'owner')] }) : test(shown, gear().parts)));
        return [
          h('p', { class: 'note' }, shown.story),
          lockBox(router, app, lockId(shown), again),
          h('div', { class: 'try' }, trial, h('small', { class: 'note' }, rpgText.bench.testText)),
          h('div', {}, h('h3', {}, t.values), shown !== mine && h('p', { class: 'note' }, t.versus(mine.name)), net(), lens(), values(shown, mine, statSources(app.save, shown), statSources(app.save, mine))),
          h(
            'div',
            {},
            h('h3', {}, t.build),
            facts([[t.grip, t.grips[shown.grip.pattern]], [t.tip, t.tips[shown.tip.shape]], [t.flight, t.flights[shown.flight.shape]]])
          )
        ];
      };
      const content: Record<Tab, () => (Node | null)[]> = {
        set: setTab,
        parts: () => [...partsTab(bench()), piece === 'flight' && sheet === 'print' ? null : h('details', { class: 'more' }, h('summary', {}, rpgText.bench.details), net(), lens())],
        polish: () => [net(), lens(), ...polishTab(bench())],
        record: () => [h('div', {}, h('h3', {}, t.record.title), statistics(app, shown))]
      };
      const details = (): Node[] => {
        const own = unlocked(shown);
        if (!own && (tab === 'parts' || tab === 'polish')) tab = 'set';
        return [
          h(
            'div',
            { class: 'bio mine' },
            h('h2', {}, shown.name),
            shown === worn()
              ? h('span', { class: 'mine__mark' }, icon('check'), t.worn)
              : own && button(t.take, () => {
                  app.change((save) => void (save.owner.dart.barrelId = shown.id));
                  again();
                }, 'primary'),
            // Beim Zusammenbauen zählt jede Zeile, dort stehen nur Name und Teile.
            tab !== 'parts' && levelBar(setLevel(app.save.setStats?.[shown.id]))
          ),
          h(
            'fieldset',
            { class: 'tabs' },
            h('legend', { class: 'sr-only' }, rpgText.bench.title),
            ...(Object.keys(rpgText.tabs) as Tab[]).map((id) =>
              h('label', {}, h('input', { type: 'radio', name: 'bank', value: id, checked: id === tab, disabled: !own && (id === 'parts' || id === 'polish'), onchange: () => {
                tab = id;
                draft = print = null;
                redraw();
                showModel();
              } }), h('span', {}, rpgText.tabs[id]))
            )
          ),
          ...content[tab]().filter((node) => node !== null)
        ];
      };
      const box = h('div', { class: 'stack workshop' }, ...details());
      /** Zeichnet neu und gibt dem bedienten Feld den Fokus zurück. */
      function redraw(fitted: PartKind | null = null): void {
        const { activeElement } = document;
        const input = activeElement instanceof HTMLInputElement && box.contains(activeElement) ? `input[name="${activeElement.name}"][value="${activeElement.value}"]` : null;
        const nameOf = (node: HTMLElement): string => node.getAttribute('aria-label') ?? node.innerText;
        const label = activeElement instanceof HTMLButtonElement && box.contains(activeElement) ? nameOf(activeElement) : null;
        box.replaceChildren(...details());
        strip.hidden = tab === 'parts';
        showModel(fitted);
        if (input) box.querySelector<HTMLInputElement>(input)?.focus({ preventScroll: true });
        // Ein Knopf kann danach weg oder gesperrt sein. Dann geht es beim Reiter weiter.
        else if (label) ([...box.querySelectorAll<HTMLButtonElement>('button:enabled')].find((node) => nameOf(node) === label) ?? box.querySelector<HTMLElement>('.tabs input:checked'))?.focus({ preventScroll: true });
      }
      const pick = (set: DartSet): void => {
        shown = set;
        draft = print = null;
        box.replaceChildren(...details());
        showModel();
      };
      const strip = h(
        'fieldset',
        { class: 'sets' },
        h('legend', { class: 'sr-only' }, t.sets),
        ...DART_SETS.map((set) =>
          h(
            'label',
            { class: 'sets__item' },
            h('input', { type: 'radio', name: 'dartset', value: set.id, checked: set === shown, onchange: () => pick(set) }),
            h(
              'span',
              { class: unlocked(set) ? 'sets__card' : 'sets__card sets__card--locked' },
              h('img', { src: assetUrl(`dart/${set.id}-bild.webp`), alt: '', width: 120, height: 80, loading: 'lazy' }),
              h('strong', {}, set.name),
              h('small', {}, set === worn() ? t.worn : unlocked(set) ? t.grams(set.stats.weightG) : t.locked)
            )
          )
        )
      );
      strip.hidden = tab === 'parts';
      if (stage) {
        stage.onPick = (id) => {
          if (tab !== 'parts' || id === piece) return;
          piece = id;
          redraw();
        };
      }
      showModel();
      return [tip(app, 'werkbank', refresh), strip, box];
    },
    {
      onEnter: () => {
        app.preview(null);
        centre();
      },
      onLeave: () => {
        stage?.dispose();
        stage = null;
      }
    }
  );

  /** Rückt das gewählte Set in die Mitte der Leiste. */
  const centre = (): void => centreChecked(screen.el.querySelector<HTMLElement>('.sets'));

  const { enter } = screen;
  screen.enter = () => {
    // Von einem Probewurf zurück liegt noch dasselbe Set auf der Bank.
    if (!isTrying) {
      shown = worn();
      draft = print = null;
    }
    isTrying = false;
    if (!stage) {
      stage = new BenchStage(screen.view, prefersReducedMotion(app.save.settings.reducedMotion));
      stage.onScrew = () => app.sound('screw');
    }
    // Ein freier Schliffpunkt führt gleich zum richtigen Reiter.
    if (freePolish(app.save, shown.id) > 0) tab = 'polish';
    enter?.();
  };
  return screen;
};
