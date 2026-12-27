import type { CareerBooking } from '../../game/career/career';
import { opponentOf } from '../../game/career/ladder';
import { dartSetById } from '../../game/darts/catalogue';
import { placeOf } from '../../game/career/season';
import { careerDe } from '../texts/career.de';
import { seasonDe } from '../texts/season.de';
import { CARD_IDS, cardNews, cardOpponent, recordOf } from '../../game/album/rivals';
import type { SaveV2 } from '../../game/save/schema';
import { albumDe } from '../texts/album.de';

type AlbumSave = Pick<SaveV2, 'album' | 'career'>;

/** Neue Karten und neue Kartenränder. */
export const albumLines = (before: AlbumSave, after: AlbumSave): string[] =>
  CARD_IDS.flatMap((id) => {
    const news = cardNews(id, recordOf(before, id), recordOf(after, id));
    if (!news) return [];
    const { name } = cardOpponent(id);
    return [...(news.fresh ? [albumDe.rival.fresh(name)] : []), ...(news.rim > 0 ? [albumDe.rival.newRim(name, news.rim as 1 | 2 | 3)] : [])];
  });

/** Was das Match gebracht hat, als Zeilen der Ergebniskarte. Die Münzen stehen darunter auf dem Zettel. */
export const careerLines = (booking: CareerBooking | null): string[] => {
  if (!booking) return [];
  const { won, cupWon, tierUp, unlocked, inCup, save, season } = booking;
  const { career } = save;
  const champion = career.cup?.results[career.cup.results.length - 1]?.winner;
  const defeat = inCup && career.cup?.status === 'lost' && champion ? careerDe.cup.lost(opponentOf(career, champion).name) : careerDe.lost;
  return [
    ...(won ? [] : [defeat]),
    ...(season && career.season ? [season.end ? seasonDe.end.title(season.end) : `${seasonDe.day(season.day)}: ${seasonDe.standing(placeOf(career.season), career.season.division)}`] : []),
    ...(cupWon ? [careerDe.cup.won] : []),
    ...(tierUp ? [careerDe.tierUp(tierUp), careerDe.tierHint[tierUp] ?? ''].filter(Boolean) : []),
    ...unlocked.filter((id) => id.startsWith('set:')).map((id) => careerDe.newSet(dartSetById(id.slice(4)).name))
  ];
};
