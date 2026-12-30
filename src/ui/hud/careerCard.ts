import type { CareerBooking } from '../../game/career/career';
import { opponentAt, opponentOf } from '../../game/career/ladder';
import { dartSetById } from '../../game/darts/catalogue';
import { placeOf } from '../../game/career/season';
import { kindOf } from '../../game/career/cup';
import { careerText } from '../texts/career';
import { seasonText } from '../texts/season';
import { feudText } from '../texts/feud';
import { taleText } from '../texts/tale';
import { CHAPTERS } from '../../game/tale/chapters';
import { CARD_IDS, cardNews, cardOpponent, recordOf } from '../../game/album/rivals';
import type { SaveV2 } from '../../game/save/schema';
import { albumText } from '../texts/album';
import { newsOf, type News } from './resultCard';

type AlbumSave = Pick<SaveV2, 'album' | 'career'>;

/** Neue Karten und neue Kartenränder. */
export const albumLines = (before: AlbumSave, after: AlbumSave): News[] =>
  CARD_IDS.flatMap((id) => {
    const news = cardNews(id, recordOf(before, id), recordOf(after, id));
    if (!news) return [];
    const { name } = cardOpponent(id);
    return newsOf('album', [news.fresh ? albumText.rival.fresh(name) : '', news.rim > 0 ? albumText.rival.newRim(name, news.rim as 1 | 2 | 3) : '']);
  });

/** Der eine Satz unter dem Ergebnis, nach einem Sieg spricht schon das Band. */
export const defeatLine = (booking: CareerBooking | null): string[] => {
  if (!booking || booking.won) return [];
  const { inCup, save: { career } } = booking;
  const champion = career.cup?.results[career.cup.results.length - 1]?.winner;
  return [inCup && career.cup?.status === 'lost' && champion ? careerText.cups[kindOf(career.cup)].lost(opponentOf(career, champion).name) : careerText.lost];
};

/** Was das Match gebracht hat, das Wichtigste zuerst. Die Münzen stehen darunter auf dem Zettel. */
export const careerNews = (booking: CareerBooking | null): News[] => {
  if (!booking) return [];
  const { cupWon, tierUp, unlocked, save, season, feud, asks } = booking;
  const { career } = save;
  return [
    ...newsOf('pokal', cupWon ? [careerText.cups[cupWon].won] : []),
    ...newsOf('leiter', tierUp ? [[careerText.tierUp(tierUp), careerText.tierHint[tierUp] ?? ''].filter(Boolean).join('. ')] : []),
    ...newsOf('tafel', season && career.season ? [season.end ? seasonText.end.title(season.end) : `${seasonText.day(season.day)}: ${seasonText.standing(placeOf(career.season), career.season.division)}`] : []),
    ...newsOf('duell', feud ? [feud.end ? feudText.result[feud.end.won ? 'won' : 'lost'](opponentAt(feud.id, 0).name) : feudText.result.evening(feud.won, feud.lost, opponentAt(feud.id, 0).name)] : []),
    ...newsOf('duell', asks ? [`${feudText.asks(opponentAt(asks, 0).name)}.`] : []),
    ...newsOf('buch', booking.tale?.done ? [taleText.done(CHAPTERS.indexOf(booking.tale.done)), taleText.raised(booking.tale.done.jar)] : []),
    ...newsOf('pfeile', unlocked.filter((id) => id.startsWith('set:')).map((id) => careerText.newSet(dartSetById(id.slice(4)).name)))
  ];
};
