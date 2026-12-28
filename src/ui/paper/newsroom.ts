import type { PressPose, PressShot } from '../../game/three/PressCamera';
import type { FigureId } from '../../game/characters/figures';
import type { FigureSpec } from '../../game/characters/types';
import type { Newsroom, Snap } from './press';

interface Sources {
  name(): string;
  own(): FigureSpec;
  look(id: FigureId): FigureSpec;
  shoot(shot: PressShot): Promise<HTMLCanvasElement>;
}

/** Wer aufs Bild kommt. Verliert man ein Turnier, steht vorn, wer gewonnen hat, und man selbst klatscht daneben. */
const shotOf = (what: Snap, { own, look }: Sources): PressShot => {
  if (typeof what === 'string') return { star: own(), pose: what };
  const { kind, won, champ, foe } = what;
  if (kind === 'pfeil') return { star: own(), pose: 'pfeil', other: { spec: look('kalle'), happy: true } };
  if (kind === 'liga') return { star: own(), pose: 'liga' };
  const pose: PressPose = kind === 'krone' ? 'krone' : 'pokal';
  if (!won && champ) return { star: look(champ as FigureId), pose, other: { spec: own(), happy: false } };
  return { star: own(), pose, ...(foe && { other: { spec: look(foe as FigureId), happy: false } }) };
};

const KEPT = 6;

/** Redaktion des Kneipenboten: Name und Fotos. Ein Foto entsteht nur neu, wenn sich jemand umgezogen hat. */
export const createNewsroom = (sources: Sources): Newsroom => {
  const photos = new Map<string, Promise<HTMLCanvasElement>>();
  return {
    get name() {
      return sources.name();
    },
    get dress() {
      const { palette, parts } = sources.own();
      return JSON.stringify([palette, parts]);
    },
    snap(what) {
      const shot = shotOf(what, sources);
      const key = JSON.stringify(shot);
      const known = photos.get(key);
      if (known) return known;
      const photo = sources.shoot(shot);
      photos.set(key, photo);
      photo.catch(() => photos.delete(key));
      for (const old of [...photos.keys()].slice(0, Math.max(photos.size - KEPT, 0))) photos.delete(old);
      return photo;
    }
  };
};
