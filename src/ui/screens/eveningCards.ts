import { QUIZ_COINS, quizAt, type EveningId } from '../../game/bar/evenings';
import type { PlaceId } from '../../game/bar/places';
import { pubOf } from '../../game/bar/pub';
import { rivalById } from '../../game/ai/roster';
import { localDay } from '../../game/systems/day';
import type { AppPort } from '../port';
import { barText } from '../texts/bar';
import { eveningsText } from '../texts/evenings';
import type { BarCard, CardContext } from './barCards';

/** Den Abend hat man miterlebt, sobald man mitmacht. */
const remember = (app: AppPort, id: EveningId): void => {
  const pub = pubOf(app.save);
  if (!pub.nights.includes(id)) app.change((save) => void (save.pub = { ...pubOf(save), nights: [...pubOf(save).nights, id] }));
};

/** Die Antwort von eben, solange die Karte offen ist. */
let verdict: { day: string; text: string } | null = null;

const fuse = ({ app, again }: CardContext): BarCard => {
  const t = eveningsText.strom;
  const isDark = app.bar.evening?.isDark ?? false;
  return { title: barText.places.sicherung, text: isDark ? t.dark : t.lit, actions: [{ label: isDark ? t.fix : t.out, run: () => {
    app.bar.power(isDark);
    remember(app, 'strom');
    again();
  } }] };
};

let cheeredOn = '';
const cake = ({ app, again }: CardContext): BarCard => {
  const t = eveningsText.geburtstag;
  const child = app.bar.evening?.child ?? 'kalle';
  const { name } = rivalById(child);
  const isOut = cheeredOn === localDay();
  return { title: barText.places.torte, text: isOut ? t.cheered(name) : t.text(name), actions: isOut ? [] : [{ label: t.cheer, run: () => {
    app.bar.celebrate(true);
    cheeredOn = localDay();
    remember(app, 'geburtstag');
    again();
  } }] };
};

const quiz = ({ app, again }: CardContext): BarCard => {
  const t = eveningsText.quiz;
  const day = localDay();
  const pub = pubOf(app.save);
  const { no, order } = quizAt(new Date(), eveningsText.questions.length);
  const [ask, ...rest] = eveningsText.questions[no];
  const [answers, note] = [rest.slice(0, 3), rest[3]];
  const card = { title: barText.places.quiztafel, ...(pub.quiz > 0 && { note: t.score(pub.quiz) }) };
  if (pub.asked === day) return { ...card, text: verdict?.day === day ? verdict.text : t.done, actions: [] };
  return { ...card, isQuiz: true, text: `${t.says} ${ask}`, actions: order.map((i) => ({ label: answers[i], run: () => {
    const isRight = i === 0;
    app.change((save) => {
      const now = pubOf(save);
      save.pub = { ...now, asked: day, quiz: now.quiz + (isRight ? 1 : 0), nights: now.nights.includes('quiz') ? now.nights : [...now.nights, 'quiz'] };
      if (isRight) save.wallet.coins += QUIZ_COINS;
    });
    verdict = { day, text: `${isRight ? t.right(QUIZ_COINS) : t.wrong(answers[0])} ${note}` };
    app.sound(isRight ? 'good' : 'bust');
    if (isRight) app.bar.celebrate(false);
    again();
  } })) };
};

const tv = ({ app }: CardContext): BarCard => {
  const t = eveningsText.fernsehen;
  const [a, b] = app.bar.evening?.match ?? ['', ''];
  const { cup } = app.save.career;
  return { title: barText.places.fernseher, text: cup?.kind === 'krone' && cup.status === 'running' ? `${t.text(a, b)} ${t.own}` : t.text(a, b), actions: [{ label: t.cheer, run: () => {
    app.bar.celebrate(false);
    remember(app, 'fernsehen');
  } }] };
};

export const EVENING_CARDS = { sicherung: fuse, torte: cake, quiztafel: quiz, fernseher: tv } satisfies Partial<Record<PlaceId, (context: CardContext) => BarCard>>;
