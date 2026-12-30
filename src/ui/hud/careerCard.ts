import type { CareerBooking } from '../../game/career/career';
import { opponentAt, opponentOf } from '../../game/career/ladder';
import { dartSetById } from '../../game/darts/catalogue';
import { placeOf } from '../../game/career/season';
import { kindOf } from '../../game/career/cup';
import { careerDe } from '../texts/career.de';
import { seasonDe } from '../texts/season.de';
import { feudDe } from '../texts/feud.de';
import { taleDe } from '../texts/tale.de';
import { CHAPTERS } from '../../game/tale/chapters';
import { CARD_IDS, cardNews, cardOpponent, recordOf } from '../../game/album/rivals';
import type { SaveV2 } from '../../game/save/schema';
import { albumDe } from '../texts/album.de';
import { newsOf, type News } from './resultCard';

type AlbumSave = Pick<SaveV2, 'album' | 'career'>;

/** Neue Karten und neue Kartenränder. */
export const albumLines = (before: AlbumSave, after: AlbumSave): News[] =>
  CARD_IDS.flatMap((id) => {
    const news = cardNews(id, recordOf(before, id), recordOf(after, id));
    if (!news) return [];
    const { name } = cardOpponent(id);
    return newsOf('album', [news.fresh ? albumDe.rival.fresh(name) : '', news.rim > 0 ? albumDe.rival.newRim(name, news.rim as 1 | 2 | 3) : '']);
  });

/** Der eine Satz unter dem Ergebnis, nach einem Sieg spricht schon das Band. */
export const defeatLine = (booking: CareerBooking | null): string[] => {
  if (!booking || booking.won) return [];
  const { inCup, save: { career } } = booking;
  const champion = career.cup?.results[career.cup.results.length - 1]?.winner;
  return [inCup && career.cup?.status === 'lost' && champion ? careerDe.cups[kindOf(career.cup)].lost(opponentOf(career, champion).name) : careerDe.lost];
};

/** Was das Match gebracht hat, das Wichtigste zuerst. Die Münzen stehen darunter auf dem Zettel. */
export const careerNews = (booking: CareerBooking | null): News[] => {
  if (!booking) return [];
  const { cupWon, tierUp, unlocked, save, season, feud, asks } = booking;
  const { career } = save;
  return [
    ...newsOf('pokal', cupWon ? [careerDe.cups[cupWon].won] : []),
    ...newsOf('leiter', tierUp ? [[careerDe.tierUp(tierUp), careerDe.tierHint[tierUp] ?? ''].filter(Boolean).join('. ')] : []),
    ...newsOf('tafel', season && career.season ? [season.end ? seasonDe.end.title(season.end) : `${seasonDe.day(season.day)}: ${seasonDe.standing(placeOf(career.season), career.season.division)}`] : []),
    ...newsOf('duell', feud ? [feud.end ? feudDe.result[feud.end.won ? 'won' : 'lost'](opponentAt(feud.id, 0).name) : feudDe.result.evening(feud.won, feud.lost, opponentAt(feud.id, 0).name)] : []),
    ...newsOf('duell', asks ? [`${feudDe.asks(opponentAt(asks, 0).name)}.`] : []),
    ...newsOf('buch', booking.tale?.done ? [taleDe.done(CHAPTERS.indexOf(booking.tale.done)), taleDe.raised(booking.tale.done.jar)] : []),
    ...newsOf('pfeile', unlocked.filter((id) => id.startsWith('set:')).map((id) => careerDe.newSet(dartSetById(id.slice(4)).name)))
  ];
};
