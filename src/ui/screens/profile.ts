import { honourOf } from '../../game/album/medals';
import { adorned } from '../../game/rpg/wear';
import { avatarSpec } from '../../game/characters/avatar';
import { ownAvatar } from '../../game/characters/jersey';
import { dartSetById } from '../../game/darts/catalogue';
import { ownGear, statSources } from '../../game/rpg/gear';
import { MAX_SKILL, fullDrillsLeft, playerLevel, rpgOf, skillLevels, styleOf } from '../../game/rpg/player';
import { patchRank, shirtStars } from '../../game/rpg/lift';
import { patch } from './patch';
import { freePoints } from '../../game/rpg/talents';
import { SKILL_IDS } from '../../game/rpg/state';
import type { BandId } from '../../game/rpg/road';
import { localDay } from '../../game/systems/day';
import { AvatarStage } from '../../game/three/AvatarStage';
import { assetUrl } from '../../game/three/assets';
import { prefersReducedMotion } from '../a11y/motion';
import { button, h, seal } from '../dom';
import { coinChip } from '../picture';
import type { AppPort } from '../port';
import { radar } from '../radar';
import { skillWeb } from '../skillWeb';
import type { Router } from '../router';
import { trainingText } from '../texts/training';
import { medalText } from '../texts/medals';
import { rpgText } from '../texts/rpg';
import { styleText } from '../texts/style';
import { roadText } from '../texts/road';
import { createKit } from './kit';
import { comingUp, roadStrip, wornList } from './road';
import { statLens } from './statLens';
import { createFrame, type FramedScreen } from './frame';
import { fameCard } from './season';
import { levelBar } from './levelBar';
import { createTalentWall } from './talentWall';
import { nameButton } from './ownName';

/** Der Pfeil mit den meisten Würfen. */
const favourite = (app: AppPort): { id: string; darts: number } | null => {
  const used = Object.entries(app.save.setStats ?? {}).sort(([, a], [, b]) => b.darts - a.darts)[0];
  return used && used[1].darts > 0 ? { id: used[0], darts: used[1].darts } : null;
};

/** Ein Punkt je Wert, vorgelesen als Zahl. */
const pips = (n: number, all: number): HTMLElement => h('span', { class: 'pips', role: 'img', 'aria-label': rpgText.sheet.skillOf(n) }, ...Array.from({ length: all }, (_, i) => h('i', { class: i < n ? 'is-on' : undefined })));

type Tab = keyof typeof rpgText.sheet.tabs;

/** Spielerbogen: oben die Figur mit allem zum Tragen und Zeigen, darunter vier kurze Seiten. */
export const createProfile = (router: Router, app: AppPort): FramedScreen => {
  const t = rpgText.sheet;
  let stage: AvatarStage | null = null;
  let tab: Tab = 'koennen';

  const talents = createTalentWall(app);
  const dress = (band?: string): Promise<void> | undefined => {
    const spec = adorned(avatarSpec(ownAvatar(app.save), app.save.owner.handedness, shirtStars(rpgOf(app.save))), app.save);
    return stage?.show({ ...spec, posture: app.save.owner.posture, ...(band && { band: band as BandId }) });
  };
  let worn: HTMLElement | null = null;
  const kit = createKit(app, { dress: (band) => void dress(band), present: (kind, id) => stage?.present(kind, id) }, () => router.go('avatar'), () => {
    // Die Liste steht gleichzeitig auf dem Schirm.
    if (!worn?.isConnected) return;
    const next = wornList(app.save);
    worn.replaceWith(next);
    worn = next;
  });

  /** Diagramm und Liste zeigen dieselben sechs Werte. */
  const skills = (): Node[] => {
    const rpg = rpgOf(app.save);
    const levels = skillLevels(rpg);
    const style = styleOf(rpg);
    return [
      h('div', { class: 'web__card' }, skillWeb(rpg), h('p', { class: 'note' }, t.web)),
      h('div', {}, h('h3', {}, t.skills), h('ul', { class: 'skills' }, ...SKILL_IDS.map((id) => h('li', {}, h('span', {}, h('strong', {}, rpgText.skills[id][0]), h('small', {}, rpgText.skills[id][1])), pips(levels[id], MAX_SKILL), patch(id, patchRank(levels[id]))))), h('p', { class: 'note' }, rpgText.patches.hint), h('p', { class: 'profile__style' }, h('strong', {}, styleText.title), `: ${style ? `${styleText.list[style].name}, ${styleText.list[style].trick}` : styleText.none}`)),
      h('div', { class: 'profile__how' }, h('h3', {}, t.how), h('p', { class: 'note' }, `${t.howText} ${trainingText.today(fullDrillsLeft(rpg, localDay()))}`), button(trainingText.back, () => router.go('training'), 'primary'))
    ];
  };

  const dart = (): Node[] => {
    const { save } = app;
    const set = dartSetById(save.owner.dart.barrelId);
    const sources = statSources(save, set);
    const best = favourite(app);
    return [
      h('div', { class: 'stack' }, h('h3', {}, `${t.values}: ${set.name}`), radar({ precision: sources.precision.total, stability: sources.stability.total, speed: sources.speed.total, forgiveness: sources.forgiveness.total }, set.stats), h(
        'button',
        { type: 'button', class: 'tile favourite', onclick: () => router.go('workshop') },
        h('img', { src: assetUrl(`dart/${best?.id ?? set.id}-bild.webp`), alt: '', width: 120, height: 80 }),
        h('span', {}, h('small', {}, t.favourite), h('strong', {}, best ? dartSetById(best.id).name : t.noFavourite), best && h('small', {}, t.throws(best.darts)))
      )),
      h('div', {}, statLens({ now: ownGear(save).stats, before: set.stats, versus: rpgText.lens.stock, assist: save.owner.assist }))
    ];
  };

  const pages: Record<Tab, (refresh: () => void) => (Node | null)[]> = {
    koennen: skills,
    talente: (refresh) => [talents(refresh)],
    weg: () => [h('div', { class: 'way' }, h('h3', {}, roadText.title), roadStrip(app)), (worn = wornList(app.save)), comingUp(app), fameCard(app.save)],
    pfeil: dart
  };

  const screen: FramedScreen = createFrame(
    router,
    'profile',
    t.title,
    (refresh) => {
      const { save } = app;
      const rpg = rpgOf(save);
      const page = h('div', { class: `stack profile profile--${tab}` });
      const fill = (): void => page.replaceChildren(...pages[tab](refresh).filter((node): node is Node => node !== null));
      const free = freePoints(rpg);
      const { title } = honourOf(save);
      const tabs = h(
        'fieldset',
        { class: 'tabs' },
        h('legend', { class: 'sr-only' }, t.parts),
        ...(Object.keys(t.tabs) as Tab[]).map((id) =>
          h('label', {}, h('input', { type: 'radio', name: 'bogen', value: id, checked: id === tab, onchange: () => {
            tab = id;
            page.className = `stack profile profile--${id}`;
            fill();
            if (page.parentElement) page.parentElement.scrollTop = 0;
          } }), h('span', {}, t.tabs[id]), id === 'talente' && free > 0 && seal(rpgText.points.talent(free)))
        )
      );
      fill();
      return [h('div', { class: 'profile__head' }, h('div', { class: 'bio' }, h('h2', {}, save.owner.name, nameButton(app, 'owner', refresh), title !== null && h('small', { class: 'profile__title' }, medalText.titleOf(title))), levelBar(playerLevel(rpg))), tabs), page];
    },
    {
      headEnd: () => coinChip(app.save.wallet.coins),
      stage: kit.nodes,
      onEnter: () => {
        app.preview(null);
        stage ??= new AvatarStage(screen.view, prefersReducedMotion(app.save.settings.reducedMotion));
        void dress();
      },
      onLeave: () => {
        kit.close();
        stage?.dispose();
        stage = null;
      }
    }
  );
  const { enter } = screen;
  screen.enter = () => {
    // Wer einen Punkt frei hat, kommt meist deswegen.
    if (freePoints(rpgOf(app.save)) > 0) tab = 'talente';
    enter?.();
  };
  return screen;
};
