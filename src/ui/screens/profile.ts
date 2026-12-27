import { banded } from '../../game/rpg/wear';
import { avatarSpec } from '../../game/characters/avatar';
import { ownAvatar } from '../../game/characters/jersey';
import { dartSetById } from '../../game/darts/catalogue';
import { ownGear, statSources } from '../../game/rpg/gear';
import { MAX_SKILL, playerLevel, rpgOf, skillLevels, styleOf } from '../../game/rpg/player';
import { patchRank, shirtStars } from '../../game/rpg/lift';
import { patch } from './patch';
import { freePoints } from '../../game/rpg/talents';
import { SKILL_IDS } from '../../game/rpg/state';
import { AvatarStage } from '../../game/three/AvatarStage';
import { assetUrl } from '../../game/three/assets';
import { prefersReducedMotion } from '../a11y/motion';
import { button, h } from '../dom';
import { coinChip } from '../picture';
import type { AppPort } from '../port';
import { radar } from '../radar';
import type { Router } from '../router';
import { trainingDe } from '../texts/training.de';
import { rpgDe } from '../texts/rpg.de';
import { styleDe } from '../texts/style.de';
import { roadDe } from '../texts/road.de';
import { roadStrip, wearPicker } from './road';
import { statLens } from './statLens';
import { createFrame, type FramedScreen } from './frame';
import { fameCard } from './season';
import { levelBar } from './levelBar';
import { createTalentWall } from './talentWall';

/** Der Pfeil mit den meisten Würfen. */
const favourite = (app: AppPort): { id: string; darts: number } | null => {
  const used = Object.entries(app.save.setStats ?? {}).sort(([, a], [, b]) => b.darts - a.darts)[0];
  return used && used[1].darts > 0 ? { id: used[0], darts: used[1].darts } : null;
};

/** Ein Punkt je Wert, vorgelesen als Zahl. */
const pips = (n: number, all: number): HTMLElement => h('span', { class: 'pips', role: 'img', 'aria-label': rpgDe.sheet.skillOf(n) }, ...Array.from({ length: all }, (_, i) => h('i', { class: i < n ? 'is-on' : undefined })));

/** Spielerbogen: Figur, Stufe, Fertigkeiten, Talente und Lieblingspfeil auf einer Seite. */
export const createProfile = (router: Router, app: AppPort): FramedScreen => {
  const t = rpgDe.sheet;
  let stage: AvatarStage | null = null;

  const talents = createTalentWall(app);

  const screen: FramedScreen = createFrame(
    router,
    'profile',
    t.title,
    (refresh) => {
      const { save } = app;
      const rpg = rpgOf(save);
      const set = dartSetById(save.owner.dart.barrelId);
      const sources = statSources(save, set);
      const levels = skillLevels(rpg);
      const style = styleOf(rpg);
      const best = favourite(app);
      return [
        h(
          'div',
          { class: 'stack profile' },
          h('div', { class: 'bio' }, h('h2', {}, save.owner.name), levelBar(playerLevel(rpg))),
          fameCard(save),
          h('div', { class: 'way' }, h('h3', {}, roadDe.title), roadStrip(app)),
          wearPicker(app, refresh),
          h('div', {}, h('h3', {}, t.skills), h('ul', { class: 'skills' }, ...SKILL_IDS.map((id) => h('li', {}, h('span', {}, h('strong', {}, rpgDe.skills[id][0]), h('small', {}, rpgDe.skills[id][1])), pips(levels[id], MAX_SKILL), patch(id, patchRank(levels[id]))))), h('p', { class: 'note' }, rpgDe.patches.hint), h('p', { class: 'profile__style' }, h('strong', {}, styleDe.title), `: ${style ? `${styleDe.list[style].name}, ${styleDe.list[style].trick}` : styleDe.none}`), button(trainingDe.title, () => router.go('training'))),
          talents(refresh),
          h('div', {}, h('h3', {}, `${t.values}: ${set.name}`), radar({ precision: sources.precision.total, stability: sources.stability.total, speed: sources.speed.total, forgiveness: sources.forgiveness.total }, set.stats), statLens({ now: ownGear(save).stats, before: set.stats, versus: rpgDe.lens.stock, assist: save.owner.assist })),
          h(
            'button',
            { type: 'button', class: 'tile favourite', onclick: () => router.go('workshop') },
            h('img', { src: assetUrl(`dart/${best?.id ?? set.id}-bild.webp`), alt: '', width: 120, height: 80 }),
            h('span', {}, h('small', {}, t.favourite), h('strong', {}, best ? dartSetById(best.id).name : t.noFavourite), best && h('small', {}, t.throws(best.darts)))
          ),
          button(t.look, () => router.go('avatar'), 'ghost')
        )
      ];
    },
    {
      headEnd: () => coinChip(app.save.wallet.coins),
      onEnter: () => {
        app.preview(null);
        // Wer einen Punkt frei hat, kommt meist deswegen.
        if (freePoints(rpgOf(app.save)) > 0) screen.el.querySelector('.talents')?.scrollIntoView();
        stage ??= new AvatarStage(screen.view, prefersReducedMotion(app.save.settings.reducedMotion));
        void stage.show(banded(avatarSpec(ownAvatar(app.save), app.save.owner.handedness, shirtStars(rpgOf(app.save))), app.save));
      },
      onLeave: () => {
        stage?.dispose();
        stage = null;
      }
    }
  );
  return screen;
};
