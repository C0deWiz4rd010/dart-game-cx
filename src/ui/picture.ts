import type { ShowId } from '../game/tale/script';
import { assetUrl } from '../i18n/assetUrl';
import { h } from './dom';
import { careerText } from './texts/career';

/** Gerenderte Stillleben für Menüs, gebaut von tools/blender/icons.py. */
export type PictureId =
  | 'pokal' | 'krone' | 'duell' | 'runde' | 'sessel' | 'scheibe' | 'pfeile' | 'tafel' | 'muenze' | 'uhr' | 'kreide' | 'ziel' | 'blitz'
  | 'gabel' | 'laterne' | 'halbe' | 'herz' | 'podest' | 'lauflicht' | 'farben' | 'turm' | 'dreier' | 'bombe' | 'schatz' | 'klee' | 'leiter'
  | 'dose' | 'wasserglas' | 'ballon' | 'metronom' | 'letzter' | 'marathon' | 'album' | 'orden' | 'deckel' | 'laden'
  | 'stempel' | 'geschenk' | 'zahnrad' | 'frage' | 'spiegel' | 'musikbox' | 'tuer' | 'strikeomat' | 'publikum'
  | 'steuerrad' | 'nebelhorn' | 'fernrohr' | 'fenster' | 'klabauter' | 'lorbeer' | 'rakete' | 'keks' | 'handschuh' | 'steine' | 'marke' | 'plane' | 'komet' | 'kralle' | 'puck' | 'lenkrad' | 'ping' | 'neonfarben' | 'los' | 'limo' | 'falter' | 'birne' | 'gebiss' | 'drehwurm' | 'flix' | 'buch' | 'glas' | 'sicherung' | 'torte' | 'quiz' | 'fernseher' | 'zeitung'
  | 'faeustling' | 'wuerfel' | 'doppelherz' | 'ziffern' | 'abakus' | 'roboter'
  | 'bierfilz' | 'medaille' | 'muenzstapel' | 'schwamm' | 'haengeschild'
  | 'werbepost' | 'werbepudding' | 'werbebett' | 'werbechips' | 'werbeschirm'
  | ShowId
  | 'foto' | 'zettel' | 'rezept' | 'gedicht' | 'kleeglas' | 'jaeckchen' | 'silbermarke';

export const pictureUrl = (name: string): string => assetUrl(`ui/${name}.webp`);

/** Für CSS-Variablen. Dort gälte ein relativer Pfad ab der CSS-Datei, im fertigen Spiel also ab dem falschen Ordner. */
export const cssUrl = (address: string, page = document.baseURI): string => `url("${new URL(address, page).href}")`;
export const pictureCss = (name: string, page?: string): string => cssUrl(pictureUrl(name), page);

const SURFACES = ['schild-rot', 'schild-blau', 'schild-holz', 'schild-gelb', 'flaeche-kork', 'flaeche-nussholz', 'flaeche-filz', 'flaeche-teppich', 'flaeche-leder', 'flaeche-papier', 'flaeche-samt', 'preisschild', 'werkbank', 'zettel-gelb', 'zettel-mint', 'zettel-rosa', 'zettel-blau', 'zwecke', 'kalletafel', 'siegerband'];
/** Gerenderte Flächen als CSS-Variablen, siehe styles/things.css. Geladen wird jede erst, wenn sie zu sehen ist. */
export const paintSurfaces = (): void => SURFACES.forEach((name) => document.documentElement.style.setProperty(`--${name}`, pictureCss(name)));

/** Schmückt nur. Fehlt die Datei, bleibt die Beschriftung stehen. */
export const picture = (id: PictureId): HTMLImageElement => {
  const image = h('img', { class: 'picture', src: pictureUrl(id), alt: '', width: 112, height: 112, draggable: false });
  image.addEventListener('error', () => image.remove());
  return image;
};

/** So lange fliegen neue Münzen ins Schild, wie `coin-in` in styles/things.css. */
const FLY_MS = 240;
let lastCoins: number | null = null;
let gainAt = -Infinity;

/** Münzstand mit Bild, vorgelesen als „12 Münzen“. Ist er gewachsen, fliegen drei Münzen hinein. */
export const coinChip = (coins: number, image: PictureId = 'muenze'): HTMLElement => {
  const now = performance.now();
  if (lastCoins !== null && coins > lastCoins) gainAt = now;
  lastCoins = coins;
  // Baut sich der Bildschirm gleich noch einmal auf, fliegen sie weiter.
  const more = now - gainAt < FLY_MS;
  const flying = more ? [0, 1, 2].map(() => Object.assign(picture('muenze'), { className: 'picture coins__fly' })) : [];
  return h('span', { class: more ? 'coins coins--more' : 'coins' }, ...flying, picture(image), h('span', { 'aria-hidden': 'true' }, String(coins)), h('span', { class: 'sr-only' }, careerText.coins(coins)));
};
