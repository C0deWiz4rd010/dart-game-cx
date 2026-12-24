import type { DartLoadout } from '../../game/save/schema';
import { BARREL_TYPES } from '../../game/throw/dartStats';
import { h, selectField, textField } from '../dom';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { de } from '../strings.de';
import { createFrame, type FramedScreen } from './frame';

type Part = Exclude<keyof DartLoadout, 'colors'>;

export const createWorkshop = (router: Router, app: AppPort): FramedScreen => {
  const t = de.dart;
  const set = (key: Part) => (value: string): void => app.change((save) => Object.assign(save.owner.dart, { [key]: value }));
  return createFrame(
    router,
    'workshop',
    t.title,
    () => {
      const { dart } = app.save.owner;
      return [
        h(
          'div',
          { class: 'stack' },
          textField(t.name, dart.name, 18, (value) => value && set('name')(value)),
          selectField(t.barrel, Object.fromEntries(BARREL_TYPES.map(({ id }) => [id, t.barrels[id]])), dart.barrelId, set('barrelId')),
          selectField(t.grip, t.grips, dart.gripPattern, set('gripPattern')),
          selectField(t.tip, t.tips, dart.tipShape, set('tipShape')),
          selectField(t.flight, t.flights, dart.flightShape, set('flightShape')),
          ...(Object.keys(t.colors) as (keyof DartLoadout['colors'])[]).map((key) => {
            const input = h('input', { type: 'color', value: dart.colors[key], oninput: () => app.change((save) => void (save.owner.dart.colors[key] = input.value)) });
            return h('label', { class: 'field' }, h('span', {}, t.colors[key]), input);
          })
        )
      ];
    },
    { onEnter: () => app.preview(null) }
  );
};
