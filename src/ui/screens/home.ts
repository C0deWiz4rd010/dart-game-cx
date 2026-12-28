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

  const discard = async ({ matchId }: MatchState): Promise<boolean> => {
    const { title, text, confirm, cancel } = isSeasonId(matchId) ? seasonDe.discard : isFeudId(matchId) ? feudDe.discard(feudOf(career()).duel?.lost === TO_WIN - 1) : careerDe.cup.discard;
    const sure = !isRankedId(matchId) || (await openDialog({
      title,
      text,
      actions: [{ label: cancel, value: false }, { label: confirm, value: true, kind: 'danger' }],
      cancelValue: false
    }));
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
    return matchCoins(app.save, match) + houseExtra(app, match) + (match.cup && cup && roundsLeft(cup) === 0 ? cupCoins(rpgOf(app.save), match.cup) : 0);
  };

  /** Leiste über der Bühne und das Namensschild des Gegners. */
  const stage = (): Node[] => {
    const own = playerLevel(rpgOf(app.save)).level;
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
        h('button', { type: 'button', class: 'me', title: rpgDe.sheet.title, 'aria-label': `${rpgDe.sheet.title}: ${app.save.owner.name}, ${rpgDe.level(own)}${talents > 0 ? `, ${rpgDe.points.talent(talents)}` : ''}`, onclick: go('profile') }, icon('head'), h('span', {}, app.save.owner.name), h('b', { 'aria-hidden': 'true', 'data-rim': rimOf(fame) ?? undefined }, String(own)), stars > 0 && h('i', { class: 'me__stars', 'aria-hidden': 'true' }, stars > 3 ? `★${stars}` : '★'.repeat(stars)), talents > 0 && seal(rpgDe.points.talent(talents))),
        coinChip(app.save.wallet.coins),
        round('gear', de.nav.settings, go('settings')),
        round('help', de.nav.help, go('help'))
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
      const open = app.openMatches();
      const { career } = app.save;
      const waiting = (state: MatchState, first: boolean): HTMLElement => {
        const match = matchOf(app.save, state.matchId);
        const against = match && { cup: careerDe.cup.against, season: seasonDe.against, feud: feudDe.against, ladder: careerDe.against, card: albumDe.rival.against, tale: careerDe.against }[match.kind](match.opponent.name);
        return h(
          'div',
          { class: 'split' },
          tile(t.resume, against ? `${against} · ${matchTitle(state)}` : matchTitle(state), () => app.resume(state.matchId), { class: first ? 'tile tile--primary' : 'tile' }),
          button(t.discard, () => void discard(state).then((done) => {
            if (!done) return;
            refresh();
            // Jetzt steht vielleicht wieder der nächste Karrieregegner auf dem Schild.
            show();
          }), 'ghost')
        );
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
      return [
        h(
          'div',
          { class: 'stack' },
          app.update && tile(t.update, t.updateText, app.update),
          installTile(app, refresh),
          app.save.settings.stars !== false && ranksOf(allFields(app.save.fields)).some((rank) => rank > 0) && tip(app, 'sterne', refresh, button(tipsDe.map, () => { showStats('throws'); router.go('stats'); }, 'ghost')),
          ...open.map((state, i) => waiting(state, i === 0)),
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
        )
      ];
    },
    {
      root: true,
      stage: () => {
        const nodes = stage();
        label();
        return nodes;
      },
      onEnter: show
    }
  );
};
