import { digits } from '../../i18n/lang';
import type { Greifer, GreiferNews } from '../../game/arcade/greifer';
import { TIME } from '../../game/arcade/greifer';
import { SCREEN_W } from '../../game/flow/dotScreen';
import { textWidth } from '../../game/flow/pixelFont';
import { greiferText as t } from '../texts/greifer';
import { DotPainter, INK, RAINBOW, sparkle } from './dotPainter';

const FRAME_MS = 40;
const FILM_MS: Record<GreiferNews['id'], number> = { grip: 1300, slip: 1500, miss: 1500, won: 2600, help: 2200 };

const CLAW_ART = { open: ['..ppp..', '.ppppp.', '.wpppw.', 'w..w..w', 'w..w..w', '.w.w.w.'], shut: ['..ppp..', '.ppppp.', '.wpppw.', '.w.w.w.', '.w.w.w.', '..www..'] } as const;
const CLAW_INK = { p: INK.pink, w: INK.white };

/** Leuchtanzeige des Greifautomaten. */
export class GreiferDots extends DotPainter {
  calm = false;
  private now: { news: GreiferNews; age: number } | null = null;
  private ms = 0;
  private step = -1;

  tell(news: GreiferNews): void {
    this.now = { news, age: 0 };
  }

  clear(): void {
    this.now = null;
  }

  update(dtMs: number, game: Greifer, isPlaying: boolean): void {
    this.ms += dtMs;
    if (this.now && (this.now.age += dtMs) > FILM_MS[this.now.news.id]) this.now = null;
    const step = Math.floor(this.ms / FRAME_MS);
    if (step === this.step) return;
    this.step = step;
    this.wipe();
    if (!isPlaying) this.attract();
    else if (this.now) this.film(this.now.news, this.calm ? 900 : this.now.age);
    else this.page(game);
  }

  private attract(): void {
    const slogan = t.attract[Math.floor(this.ms / 2600) % t.attract.length];
    const big = textWidth(slogan, 2) < SCREEN_W - 2;
    this.text(slogan, SCREEN_W / 2, big ? 6 : 10, this.calm ? INK.gold : RAINBOW[Math.floor(this.ms / 220) % 6], big ? 2 : 1);
    // Zwei Greifer schnappen am Rand auf und ab.
    if (big) return;
    const isShut = !this.calm && Math.floor(this.ms / 400) % 2 === 1;
    for (const x of [1, SCREEN_W - 8]) this.art(isShut ? CLAW_ART.shut : CLAW_ART.open, x, 1 + (isShut ? 2 : 0), CLAW_INK);
  }

  private page(game: Greifer): void {
    this.text(t.tries, 0, 0, INK.cyan, 1, 'left');
    for (let i = 0; i < (game.lives ?? 0); i += 1) this.art(i === 0 && Math.floor(this.ms / 400) % 2 ? CLAW_ART.shut : CLAW_ART.open, i * 11, 11, CLAW_INK);
    const isLow = game.secondsLeft <= 5 && game.phase === 'fahren';
    this.text(String(game.secondsLeft), SCREEN_W - 1, 6, isLow && Math.floor(this.ms / 200) % 2 ? INK.red : INK.gold, 2, 'right');
    this.text(digits(game.score), 62, 11, INK.white);
    for (let x = 0; x < SCREEN_W * Math.min(game.secondsLeft / TIME, 1); x += 1) this.dot(x, 25, isLow ? INK.red : INK.violet);
  }

  private film(news: GreiferNews, ms: number): void {
    const middle = SCREEN_W / 2;
    const pair = (title: string, sub: string, ink: Parameters<DotPainter['text']>[3]): void => {
      this.text(title, middle, 1, ink, textWidth(title, 2) < SCREEN_W ? 2 : 1);
      this.text(sub, middle, 18, INK.white);
    };
    if (news.id === 'won') {
      for (let i = 0; i < 6; i += 1) sparkle(this, 8 + ((i * 43) % 98), 4 + ((i * 7) % 13), (ms + 900 - i * 170) % 1000, RAINBOW[i]);
      const [name] = t.toys[news.toy];
      this.text(name, middle, 3, Math.floor(ms / 160) % 2 ? INK.gold : INK.white);
      this.text(`${news.isNew ? `${t.isNew} ` : ''}+${digits(news.points)}`, middle, 15, INK.mint);
    } else if (news.id === 'slip') {
      // Ein Pünktchen fällt aus dem Greifer.
      this.art(CLAW_ART.shut, 3, 1, CLAW_INK);
      this.disc(6, Math.min(8 + (ms / 260) ** 2 * 3, 23), 2, INK.gold);
      this.text(t.slip, 64, 1, INK.red, 2);
      this.text(t.slipSub, 64, 18, INK.white);
    } else if (news.id === 'miss') pair(t.miss, textWidth(t.missSub) < SCREEN_W ? t.missSub : '', INK.pink);
    else if (news.id === 'help') pair(t.help, t.helpSub, INK.cyan);
    else this.text(news.good ? t.grip : t.weak, middle, textWidth(news.good ? t.grip : t.weak, 2) < SCREEN_W ? 6 : 9, news.good ? INK.mint : INK.amber, textWidth(news.good ? t.grip : t.weak, 2) < SCREEN_W ? 2 : 1);
  }
}
