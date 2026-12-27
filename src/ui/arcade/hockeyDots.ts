import { GOALS, HOLD_S, type Hockey, type HockeyNews } from '../../game/arcade/hockey';
import { SCREEN_W, type Dot } from '../../game/flow/dotScreen';
import { textWidth } from '../../game/flow/pixelFont';
import { hockeyDe as t } from '../texts/hockey.de';
import { DotPainter, INK, RAINBOW, sparkle } from './dotPainter';

const FRAME_MS = 40;
const FILM_MS: Record<HockeyNews['id'], number> = { goal: 1700, save: 700, post: 700, double: 2100, hold: 1500, end: 5000 };
const MIDDLE = SCREEN_W / 2;

/** Luftikus watschelt: zwei Bilder. */
const PENGUIN = [
  ['..kkk..', '.kwkwk.', '.kkokk.', 'kpppppk', 'kkwwwkk', 'k.www.k', '..www..', '.oo....'],
  ['..kkk..', '.kwkwk.', '.kkokk.', 'kpppppk', 'kkwwwkk', 'k.www.k', '..www..', '....oo.']
] as const;
const PENGUIN_INK: Record<string, Dot> = { k: [70, 90, 220], w: INK.white, o: INK.amber, p: INK.pink };

/** Leuchtanzeige des Lufthockeytischs. */
export class HockeyDots extends DotPainter {
  calm = false;
  names: readonly [string, string] = ['', ''];
  private now: { news: HockeyNews; age: number } | null = null;
  private ms = 0;
  private step = -1;

  tell(news: HockeyNews): void {
    // Ein Tor lässt sich von keiner Parade unterbrechen.
    if (this.now && (this.now.news.id === 'goal' || this.now.news.id === 'end') && (news.id === 'save' || news.id === 'post')) return;
    this.now = { news, age: 0 };
  }

  clear(): void {
    this.now = null;
  }

  update(dtMs: number, game: Hockey, isPlaying: boolean): void {
    this.ms += dtMs;
    if (this.now && (this.now.age += dtMs) > FILM_MS[this.now.news.id]) this.now = null;
    const step = Math.floor(this.ms / FRAME_MS);
    if (step === this.step) return;
    this.step = step;
    this.wipe();
    if (!isPlaying) this.attract();
    else if (this.now) this.film(this.now.news, this.calm ? 800 : this.now.age, game);
    else this.page(game);
  }

  private attract(): void {
    const turn = Math.floor(this.ms / 2800) % t.attract.length;
    const slogan = t.attract[turn];
    const u = (this.ms % 2800) / 2800;
    this.text(slogan, MIDDLE, 3, this.calm ? INK.cyan : RAINBOW[Math.floor(this.ms / 220) % 6]);
    for (let x = 0; x < SCREEN_W; x += 2) this.dot(x, 25, [40, 80, 130]);
    const x = this.calm ? MIDDLE - 3 : turn % 2 ? SCREEN_W + 8 - u * (SCREEN_W + 24) : u * (SCREEN_W + 24) - 12;
    this.art(PENGUIN[Math.floor(this.ms / 160) % 2], x, 17, PENGUIN_INK);
    // Der Puck rutscht ihm davon.
    this.disc(x + (turn % 2 ? -9 : 15), 23, 1.4, INK.amber);
  }

  private page(game: Hockey): void {
    const [mine, theirs] = this.names;
    this.text(mine, 0, 0, INK.mint, 1, 'left');
    this.text(theirs, SCREEN_W - 1, 0, INK.red, 1, 'right');
    const isHot = Math.max(game.mine, game.theirs) === GOALS - 1;
    const beat = isHot && Math.floor(this.ms / 260) % 2 === 0;
    this.text(String(game.mine), 34, 10, beat && game.mine === GOALS - 1 ? INK.white : INK.mint, 2);
    this.text(String(game.theirs), SCREEN_W - 34, 10, beat && game.theirs === GOALS - 1 ? INK.white : INK.red, 2);
    for (const y of [13, 19]) this.disc(MIDDLE, y, 0.8, INK.gold);
    if (isHot && game.pause > 0) this.text(t.matchPoint, MIDDLE, 0, INK.gold);
    // Die Uhr läuft erst sichtbar, wenn es knapp wird.
    const left = HOLD_S - game.held;
    if (left > HOLD_S - 3) return;
    const wide = Math.ceil((left / (HOLD_S - 3)) * (MIDDLE - 2));
    for (let i = 0; i < wide; i += 1) this.dot(game.heldBy === 'du' ? i : SCREEN_W - 1 - i, 25, left < 2 ? INK.red : INK.amber);
  }

  private film(news: HockeyNews, ms: number, game: Hockey): void {
    const wide = (text: string): 1 | 2 => (textWidth(text, 2) < SCREEN_W - 2 ? 2 : 1);
    const pair = (title: string, sub: string, ink: Dot): void => {
      this.text(title, MIDDLE, sub ? 1 : 6, ink, wide(title));
      if (sub) this.text(sub, MIDDLE, 18, INK.white);
    };
    const blink = Math.floor(ms / 130) % 2 === 0;
    if (news.id === 'goal') {
      const isGood = news.by === 'du' || game.forTwo;
      // Der Puck fliegt quer durchs Bild und zieht den Schriftzug hinter sich her.
      const x = news.by === 'du' ? (ms / 380) * SCREEN_W : SCREEN_W - (ms / 380) * SCREEN_W;
      if (ms < 420) {
        for (let i = 0; i < 18; i += 1) this.dot(x + (news.by === 'du' ? -i : i) * 1.4, 13 + ((i * 7) % 5) - 2, i < 6 ? INK.gold : INK.dim);
        return this.disc(x, 13, 4, INK.amber);
      }
      if (isGood) for (let i = 0; i < 6; i += 1) sparkle(this, 9 + ((i * 41) % 96), 5 + ((i * 7) % 12), (ms + 800 - i * 190) % 1000, RAINBOW[i]);
      pair(news.isOwn ? t.ownGoal : isGood ? t.goal : t.lost, t.result(news.mine, news.theirs), isGood ? (blink ? INK.gold : INK.white) : INK.red);
    } else if (news.id === 'end') {
      const isGood = news.by === 'du' || game.forTwo;
      if (isGood) for (let i = 0; i < 6; i += 1) sparkle(this, 9 + ((i * 41) % 96), 5 + ((i * 7) % 12), (ms + 800 - i * 190) % 1000, RAINBOW[i]);
      pair(game.forTwo ? t.duoWon(t.colours[news.by === 'du' ? 0 : 1]).toLocaleUpperCase('de') : isGood ? t.won : t.beaten, t.result(game.mine, game.theirs), isGood ? INK.gold : INK.red);
    } else if (news.id === 'double') {
      const gap = 30 + Math.sin(ms / 160) * 8;
      for (const s of [-1, 1]) this.disc(MIDDLE + s * gap, 21, 2, INK.amber);
      this.text(t.double, MIDDLE, 3, blink ? INK.gold : INK.pink);
    } else if (news.id === 'hold') pair(t.hold, t.holdSub, INK.amber);
    else if (news.id === 'save') pair(t.save, '', news.by === 'du' ? INK.mint : INK.red);
    else pair(t.post, '', blink ? INK.white : INK.cyan);
  }
}
