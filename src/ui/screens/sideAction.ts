import { rivalById } from '../../game/ai/roster';
import { sideStep } from '../../game/career/calls';
import type { TargetId } from '../../game/bar/places';
import { isSide } from '../../game/tale/sides';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { goSide } from '../tale/go';
import { sidesText } from '../texts/sides';
import { taleText } from '../texts/tale';
import type { BarAction } from './barCards';

/** Auf der Karte eines Stammgasts: seine eigene Geschichte, sobald es etwas zu hören oder zu spielen gibt. */
export const sideAction = (app: AppPort, router: Router, id: TargetId): BarAction[] => {
  const step = app.bar.site === null ? null : sideStep(app.save, app.bar.site, id);
  if (!step || !isSide(id)) return [];
  return [{ label: taleText.goals[step] ?? '', text: sidesText.kind(rivalById(id).name), kind: 'match', picture: 'buch', run: () => void goSide(app, router, id) }];
};
