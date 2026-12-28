import type { ChapterId } from '../../game/tale/chapters';
import { sceneIn, type Scene, type SceneBook } from '../../game/tale/script';
import { flagsOf, taleMatch, taleNow, taleOf } from '../../game/tale/tale';
import { sideMatch, sideNow, type SideId } from '../../game/tale/sides';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { taleDe } from '../texts/tale.de';

/** Jedes Kapitel ist eine eigene Datei und kommt erst, wenn man es spielt. */
const BOOKS: Partial<Record<ChapterId, () => Promise<{ scenes: SceneBook }>>> = {
  runde: () => import('../texts/tale/runde'),
  wasser: () => import('../texts/tale/wasser'),
  zelt: () => import('../texts/tale/zelt'),
  heim: () => import('../texts/tale/heim'),
  palast: () => import('../texts/tale/palast'),
  krone: () => import('../texts/tale/krone')
};

export interface Showing {
  id: string;
  scene: Scene;
  /** Gehört zur Geschichte dieses Stammgasts. */
  side?: SideId;
}

let showing: Showing | null = null;
/** Die Szene, die der Raum gleich zeigen soll. */
export const nowShowing = (): Showing | null => showing;

type Curtain = (go: () => void) => void;
let curtain: Curtain | null = null;
/** Solange der Raum offen ist, wechselt er im Dunkeln. */
export const hangCurtain = (run: Curtain | null): void => void (curtain = run);

/** Räumt die Szene ab. Danach ist es wieder der gewöhnliche Raum. */
export const endScene = (app: AppPort): void => {
  showing = null;
  curtain?.(() => app.bar.stage(null));
};

type Book = () => Promise<{ scenes: SceneBook }>;
const open = async (app: AppPort, router: Router, book: Book | undefined, id: string, side?: SideId): Promise<void> => {
  const from = router.current;
  const scene = await book?.().then(({ scenes }) => sceneIn(scenes, id, { flags: flagsOf(app.save.career), corner: taleOf(app.save.career).corner }), () => undefined);
  // Wer inzwischen woanders ist, will nicht mehr dorthin.
  if (router.current !== from) return;
  if (!scene) return app.tell(taleDe.failed);
  const set = (): void => {
    showing = { id, scene, ...(side && { side }) };
    app.bar.stage(scene);
  };
  if (from === 'bar' && curtain) return curtain(set);
  set();
  // Nach einem Match soll Zurück nicht wieder zum Ergebnis führen.
  if (from === 'match') router.backTo('bar');
  else router.go('bar');
};

export const showScene = (app: AppPort, router: Router, chapter: ChapterId, id: string): Promise<void> => open(app, router, BOOKS[chapter], id);
export const showSide = (app: AppPort, router: Router, side: SideId, id: string): Promise<void> => open(app, router, () => import('../texts/tale/stammgaeste'), id, side);

/** Wie es bei einem Stammgast weitergeht. Welchen Gefallen er braucht, steht im Kneipenbuch. */
export const goSide = async (app: AppPort, router: Router, side: SideId): Promise<void> => {
  const match = sideMatch(app.save.career, side);
  if (match) return app.playCareer(match.id);
  const step = sideNow(app.save, side);
  if (step?.kind !== 'scene') return router.current === 'match' ? router.backTo('tale') : router.go('tale');
  return showSide(app, router, side, step.id);
};

/** Was in der Geschichte als Nächstes dran ist. Kleine Aufgaben und Wartezeiten erklärt das Kneipenbuch. */
export const goTale = async (app: AppPort, router: Router): Promise<void> => {
  const { career } = app.save;
  const now = taleNow(career);
  const match = taleMatch(career);
  if (match) return app.playCareer(match.id);
  if (!now || now.needs || now.step.kind !== 'scene') return router.current === 'match' ? router.backTo('tale') : router.go('tale');
  return showScene(app, router, now.chapter.id, now.step.id);
};
