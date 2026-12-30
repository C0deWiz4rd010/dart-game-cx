import { adWall } from '../adWall';
import { dartSetById } from '../../game/darts/catalogue';
import { freePolish } from '../../game/rpg/gear';
import { playerLevel, rpgOf } from '../../game/rpg/player';
import { freePoints } from '../../game/rpg/talents';
import { RIVALS } from '../../game/ai/roster';
import { knownRivals } from '../../game/album/rivals';
import { cupCoins, isRankedId, matchCoins, matchOf, nextUp, type CareerMatch } from '../../game/career/career';
import { isNewcomer, pubNews } from '../../game/career/calls';
import { kindOf, roundsLeft } from '../../game/career/cup';
import { DAYS, isSeasonId } from '../../game/career/season';
import { fameOf, fameRank, rimOf, starsOf } from '../../game/rpg/fame';
import type { MatchState } from '../../game/flow/matchFlow';
import { openDialog } from '../a11y/dialog';
import { button, h, tile, seal } from '../dom';
import { matchTitle } from '../hud/matchView';
import { prefersReducedMotion } from '../a11y/motion';
import { icon, type IconId } from '../icons';
import { coinChip, picture, pictureCss, type PictureId } from '../picture';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { de } from '../strings.de';
import { rpgDe } from '../texts/rpg.de';
import { careerDe } from '../texts/career.de';
import { seasonDe } from '../texts/season.de';
import { TO_WIN, eveningOf, feudOf, isFeudId } from '../../game/career/feud';
import { feudDe } from '../texts/feud.de';
import { albumDe } from '../texts/album.de';
import { trainingDe } from '../texts/training.de';
import { tutorialDe } from '../texts/tutorial.de';
import { barDe } from '../texts/bar.de';
import { houseExtra } from './house';
import { createFrame, type FramedScreen } from './frame';
import { noteBoard } from './errandCard';
import { installTile } from './install';
import { namesOf, requestOf, type SetupChoice } from './setup';
import { chalkMat, openGame, UNDO_MS, WIPE_MS, wipedGame } from './openGame';
import { showStats } from './stats';
import { tip } from './tip';
import { newGoods } from '../../game/career/shop';
import { shopDe } from '../texts/shop.de';
import { taleNow } from '../../game/tale/tale';
import { taleDe } from '../texts/tale.de';
import { tipsDe } from '../texts/tips.de';
import { allFields, ranksOf } from '../../game/career/fieldStats';

export const createHome = (router: Router, app: AppPort, choice: SetupChoice): FramedScreen => {
  const t = de.home;
  const known = () => knownRivals(app.save);
  const rival = () => known().find(({ id }) => id === choice.opponent) ?? RIVALS[2];
  const go = (id: Parameters<Router['go']>[0]) => () => router.go(id);
  /** Was in der Karriere als Nächstes kommt. Ein offenes Match steht schon weiter oben. */
  const ahead = (): CareerMatch | null => {
    const next = nextUp(app.save.career);
    return next && app.openMatches().some(({ matchId }) => matchId === next.id) ? null : next;
  };
  /** Auf der Bühne steht erst der nächste Karrieregegner, mit den Pfeilen dann, wen man frei wählt. */
  let isAhead = true;
  const onStage = (): CareerMatch | null => (isAhead && app.save.tutorialVersion > 0 ? ahead() : null);
  const career = () => app.save.career;
  const evening = (): string => {
    const { duel } = feudOf(career());
    return duel ? `${feudDe.title}, ${feudDe.evening(eveningOf(duel))}` : feudDe.title;
  };
  /** Schreibt den Gegner auf Schild und Startknopf. */
  let label = (): void => undefined;

  /** Weggewischt, aber noch zurückzuholen. Gelöscht wird erst nach der Frist oder wenn man etwas anderes tut. */
  const wiped = new Map<string, number>();
  const openNow = (): MatchState[] => app.openMatches().filter(({ matchId }) => !wiped.has(matchId));
  const settle = (): void => {
    const ids = [...wiped.keys()];
    for (const timer of wiped.values()) window.clearTimeout(timer);
    wiped.clear();
    ids.forEach((id) => app.discard(id));
  };

  /** Gewertete Spiele gehen nur nach einer Rückfrage weg, denn sie zählen dann als Niederlage. */
  const discard = async (state: MatchState): Promise<boolean> => {
    const { matchId } = state;
    const { title, text, confirm, cancel } = isSeasonId(matchId) ? seasonDe.discard : isFeudId(matchId) ? feudDe.discard(feudOf(career()).duel?.lost === TO_WIN - 1) : careerDe.cup.discard;
    const sure = await openDialog({
      title,
      text,
      kind: 'wipe',
      body: [chalkMat(state)],
      actions: [{ label: cancel, value: false }, { label: confirm, value: true, kind: 'danger' }],
      cancelValue: false
    });
    if (sure) app.discard(matchId);
    return sure;
  };

  const step = (by: number) => (): void => {
    const next = onStage();
    const rivals = known();
    const at = next ? rivals.findIndex(({ id }) => id === next.opponent.baseId) : rivals.indexOf(rival());
    isAhead = false;
    choice.opponent = rivals[(at + by + rivals.length) % rivals.length].id;
    label();
    app.preview(choice.opponent);
  };

  const show = (): void => {
    const next = onStage();
    if (next) app.preview(next.opponent, next);
    else app.preview(rival().id);
  };
  /** Was ein Sieg einbringt, im letzten Match des Turniers mit dem Pokal. */
  const prizeOf = (match: CareerMatch): number => {
    const { cup } = app.save.career;
    return matchCoins(app.save, match) + houseExtra(app, match) + (match.cup && cup && roundsLeft(cup) === 0 ? cupCoins(app.save, match.cup) : 0);
  };

  /** Leiste über der Bühne und das Namensschild des Gegners. */
  const stage = (): Node[] => {
    const { level: own, xp, from, to } = playerLevel(rpgOf(app.save));
    /** Wie weit es bis zur nächsten Stufe ist, 0 bis 1. */
    const share = to === null ? 1 : (xp - from) / (to - from);
    /** Kleines Emailleschild, das an der Messingstange hängt. */
    const sign = (id: PictureId, text: string, run: () => void): HTMLElement => h('button', { type: 'button', class: 'hang', 'aria-label': text, title: text, onclick: run }, picture('haengeschild'), picture(id));
    const talents = freePoints(rpgOf(app.save));
    const fame = fameOf(app.save);
    const stars = starsOf(fameRank(fame));
    const round = (id: IconId, text: string, run: () => void): HTMLElement => h('button', { type: 'button', class: 'round', 'aria-label': text, title: text, onclick: run }, icon(id));
    const name = h('strong');
    const motto = h('span');
    const level = h('small');
    const paint = label;
    label = () => {
      const next = onStage();
      const { id, name: who, strength } = next?.opponent ?? rival();
      name.textContent = who;
      motto.textContent = next ? (next.kind === 'cup' ? t.nextCup : next.kind === 'season' ? seasonDe.dayOf(career().season?.results.length ?? 0, DAYS) : next.kind === 'feud' ? evening() : t.nextCareer) : de.rivals[id].title;
      // In der Karriere gilt die eigene Einstellung nicht.
      level.textContent = t.level(strength + (next ? 0 : choice.strength));
      paint();
    };
    return [
      h(
        'nav',
        { class: 'topbar', 'aria-label': t.more },
        h(
          'button',
          { type: 'button', class: 'me', title: rpgDe.sheet.title, 'aria-label': `${rpgDe.sheet.title}: ${app.save.owner.name}, ${rpgDe.level(own)}${talents > 0 ? `, ${rpgDe.points.talent(talents)}` : ''}`, onclick: go('profile') },
          h('span', { class: 'me__mat', 'aria-hidden': 'true' }, picture('bierfilz'), h('span', { class: 'me__face' }, app.save.owner.name.slice(0, 1), app.portrait())),
          h('span', { class: 'me__level', 'aria-hidden': 'true', 'data-rim': rimOf(fame) ?? undefined, style: `--done: ${share.toFixed(3)}` }, picture('medaille'), h('b', {}, String(own))),
          h('span', { class: 'me__plate', 'aria-hidden': 'true' }, h('span', {}, app.save.owner.name), stars > 0 && h('i', { class: 'me__stars' }, stars > 3 ? `★${stars}` : '★'.repeat(stars)), h('small', {}, t.rank)),
          talents > 0 && seal(rpgDe.points.talent(talents))
        ),
        h('div', { class: 'topbar__right' }, sign('zahnrad', de.nav.settings, go('settings')), sign('frage', de.nav.help, go('help')), coinChip(app.save.wallet.coins, 'muenzstapel'))
      ),
      h('div', { class: 'plate' }, round('left', t.previous, step(-1)), h('p', { 'aria-live': 'polite' }, name, level, motto), round('right', t.next, step(1)))
    ];
  };

  /** Wo die Geschichte gerade steht. */
  const storyTile = (): HTMLElement => {
    const { career } = app.save;
    const now = taleNow(career);
    const [name] = now ? taleDe.chapters[now.chapter.id] : [taleDe.end];
    return tile(taleDe.title, now ? `${name}: ${now.needs ? taleDe.needs[now.needs] : (taleDe.goals[now.step.id] ?? name)}` : name, go('tale'), { class: `tile tile--tale${now && !now.needs ? ' is-open' : ''}` }, picture('buch'));
  };

  return createFrame(
    router,
    'home',
    t.title,
    (refresh) => {
      const open = openNow();
      const after = (): void => {
        refresh();
        // Jetzt steht vielleicht wieder der nächste Karrieregegner auf dem Schild.
        show();
      };
      const wipe = (state: MatchState) => async (row: HTMLElement): Promise<void> => {
        if (isRankedId(state.matchId)) {
          if (await discard(state)) after();
          return;
        }
        if (row.classList.contains('is-wiping')) return;
        row.classList.add('is-wiping');
        app.sound('whoosh');
        if (!prefersReducedMotion(app.save.settings.reducedMotion)) await new Promise((done) => window.setTimeout(done, WIPE_MS));
        // Wer währenddessen weitergespielt hat, behält sein Spiel.
        if (!row.isConnected || !row.getClientRects().length) return;
        wiped.set(state.matchId, window.setTimeout(() => {
          settle();
          after();
        }, UNDO_MS));
        after();
        document.querySelector<HTMLElement>('.wiped__undo')?.focus({ preventScroll: true });
      };
      const undo = (matchId: string) => (): void => {
        window.clearTimeout(wiped.get(matchId));
        wiped.delete(matchId);
        after();
      };
      const { career } = app.save;
      const waiting = (state: MatchState, first: boolean): HTMLElement => {
        const match = matchOf(app.save, state.matchId);
        const against = match && { cup: careerDe.cup.against, season: seasonDe.against, feud: feudDe.against, ladder: careerDe.against, card: albumDe.rival.against, tale: careerDe.against }[match.kind](match.opponent.name);
        const id = state.matchId;
        if (wiped.has(id)) return wipedGame(undo(id));
        return openGame(state, against ? `${against} · ${matchTitle(state)}` : matchTitle(state), { first, resume: () => app.resume(id), wipe: (row) => void wipe(state)(row) });
      };
      // Wer schon spielt, braucht die Einladung nicht mehr.
      const fresh = isNewcomer(app.save) && open.length === 0;
      const names = namesOf(app.save);
      const next = ahead();
      const main = (is: boolean): string => (is && open.length === 0 && !fresh ? 'tile tile--primary' : 'tile');
      const play = tile('', t.quickText(choice.start, de.hud.out[choice.out], choice.legs), () => app.play(requestOf({ ...choice, opponent: rival().id }, names)), { class: main(!next) });
      const news = pubNews(app.save, app.bar.tonight);
      label = () => void ((play.firstElementChild as HTMLElement).textContent = t.quick(rival().name));
      const small = (id: PictureId, text: string, run: () => void, free = 0, hint: (n: number) => string = rpgDe.points.polish): HTMLElement => h('button', { type: 'button', class: 'pick', onclick: run }, picture(id), h('strong', {}, text), free > 0 && seal(hint(free)));
      const stack = h(
          'div',
          { class: 'stack' },
          app.update && tile(t.update, t.updateText, app.update),
          installTile(app, refresh),
          app.save.settings.stars !== false && ranksOf(allFields(app.save.fields)).some((rank) => rank > 0) && tip(app, 'sterne', refresh, button(tipsDe.map, () => { showStats('throws'); router.go('stats'); }, 'ghost')),
          ...app.openMatches().map((state) => waiting(state, state === open[0] || state.matchId === open[0]?.matchId)),
          fresh && tile(tutorialDe.tile, tutorialDe.tileText, () => app.learn(), { class: 'tile tile--primary' }),
          next && tile(t.goOn(next.opponent.name), t.goOnText(next.kind === 'cup' ? careerDe.cups[kindOf(career.cup)].rounds[career.cup?.round ?? 0] : next.kind === 'season' ? `${seasonDe.title}, ${seasonDe.day(career.season?.results.length ?? 0)}` : next.kind === 'feud' ? evening() : careerDe.title, prizeOf(next)), () => app.playCareer(next.id), { class: `${main(true)} tile--next` }),
          h('div', { class: `split split--play${next ? ' split--second' : ''}` }, play, h('button', { type: 'button', class: 'rules', 'aria-label': t.change, title: t.change, onclick: go('opponents') }, icon('sliders'))),
          tile(barDe.enter, barDe.calls.news(news.match?.opponent.name ?? null, news.errands) || barDe.enterText, go('bar'), { class: 'tile tile--bar', style: `--picture: ${pictureCss('bar')}` }),
          !fresh && storyTile(),
          h(
            'div',
            { class: 'posters' },
            tile(careerDe.title, careerDe.poster[career.tier], go('career'), { class: 'tile poster poster--red' }, picture('pokal')),
            tile(t.duo, t.duoText, () => {
              choice.opponent = 'guest';
              router.go('opponents');
            }, { class: 'tile poster poster--blue' }, picture('duell'))
          ),
          h(
            'div',
            { class: 'picks' },
            small('scheibe', t.modes, go('modes')),
            small('pfeile', t.workshop, go('workshop'), freePolish(app.save, dartSetById(app.save.owner.dart.barrelId).id)),
            small('laden', shopDe.title, go('shop'), newGoods(app.save).length, shopDe.news),
            small('dose', trainingDe.title, go('training')),
            small('album', albumDe.title, go('album')),
            small('tafel', t.stats, go('stats'))
          ),
          noteBoard(app, refresh)
        );
      // Wer etwas anderes antippt, meint es ernst mit dem Wischen.
      stack.addEventListener('click', ({ target }) => void (target instanceof Element && !target.closest('.wiped') && settle()), { capture: true });
      const wall = adWall('start');
      if (wall) stack.append(wall);
      return [stack];
    },
    {
      root: true,
      stage: () => {
        const nodes = stage();
        label();
        return nodes;
      },
      onEnter: show,
      onLeave: settle
    }
  );
};
