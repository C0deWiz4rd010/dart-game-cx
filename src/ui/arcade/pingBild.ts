import { BALL_R, BULL_R, POST, REACH, RING, TRACK_R, type GhostId, type Ping, type PingNews } from '../../game/arcade/ping';
import { pingDe as t } from '../texts/ping.de';
import type { Ink, Pen } from './pen';

/** Seiten des Tisches: unten Grün, oben Pink. */
const OWN = 'n', FOE = 'p';
const VALUE_INKS = ['', 'c', 'y', 'r'] as const;
/** Körper, Schatten und Form der Automatengeister. */
const LOOKS: Record<GhostId, { ink: Ink; shade: Ink; w: number; h: number; ears: 'antenne' | 'ohren' | 'locken' | 'hoerner' | 'krone' }> = {
  blinki: { ink: 'c', shade: 'b', w: 15, h: 13, ears: 'antenne' },
  pongo: { ink: 'o', shade: 'h', w: 18, h: 14, ears: 'ohren' },
  dioda: { ink: 'n', shade: 'N', w: 14, h: 15, ears: 'locken' },
  klicker: { ink: 'v', shade: 'V', w: 17, h: 13, ears: 'hoerner' },
  kern: { ink: 'r', shade: 'R', w: 19, h: 16, ears: 'krone' }
};

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  left: number;
  ink: string;
}

/** Zeichnet den runden Tisch. Drumherum ist Platz für den Geist und den Spielstand, hochkant wie quer. */
export class PingBild {
  calm = false;
  private clock = 0;
  private sparks: Spark[] = [];
  private trail: { x: number; y: number }[] = [];
  private word: { text: string; ink: string; at: number } | null = null;
  /** Leuchtet nach einem Treffer, je Seite. */
  private readonly glow = { du: 0, er: 0, bull: 0 };
  private mood: 'spielt' | 'jubelt' | 'jammert' = 'spielt';
  private moodMs = 0;
  private shake = 0;

  begin(): void {
    this.sparks = [];
    this.trail = [];
    this.word = null;
  }

  tell(news: PingNews, ghost: GhostId): void {
    if (news.id === 'hit') {
      if (news.by !== 'pfosten') this.glow[news.by] = 1;
      this.burst(Math.cos(news.angle) * TRACK_R, Math.sin(news.angle) * TRACK_R, 5, news.by === 'du' ? OWN : news.by === 'er' ? FOE : 'w');
    } else if (news.id === 'bull') {
      this.glow.bull = 1;
      this.burst(0, 0, 14, VALUE_INKS[news.value]);
      this.word = { text: t.value[news.value], ink: VALUE_INKS[news.value], at: this.clock };
    } else if (news.id === 'goal') {
      this.burst(Math.cos(news.angle) * RING, Math.sin(news.angle) * RING, 26, news.by === 'du' ? OWN : FOE);
      this.word = { text: t.goal(news.value), ink: news.by === 'du' ? OWN : FOE, at: this.clock };
      this.mood = news.by === 'du' ? 'jammert' : 'jubelt';
      this.moodMs = 1400;
      this.shake = this.calm ? 0 : 2 + news.value;
      this.trail = [];
    } else if (news.id === 'set') this.word = { text: t.beaten(t.ghosts[ghost]), ink: 'y', at: this.clock + 700 };
  }

  private burst(x: number, y: number, count: number, ink: string): void {
    if (this.calm) return;
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + (this.clock % 7);
      const v = 20 + ((i * 37) % 60);
      this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, left: 0.35 + ((i * 13) % 10) / 30, ink });
    }
    this.sparks = this.sparks.slice(-90);
  }

  /** Die Scheibe: zwanzig dunkle Felder, zwei Ringe, in jeder Hälfte ein Hauch der eigenen Farbe. */
  private table(pen: Pen, cx: number, cy: number): void {
    const back = pen.plate(`tisch ${pen.w} ${pen.h}`, (one) => {
      one.dither(['#08061c', '#161040', '#2a1a66'], (x, y) => 0.95 - Math.hypot(x - cx, y - cy) / (Math.max(one.w, one.h) * 0.62));
      for (let y = -RING - 6; y <= RING + 6; y += 1) {
        for (let x = -RING - 6; x <= RING + 6; x += 1) {
          const r = Math.hypot(x, y);
          if (r > RING + 5.5) continue;
          const field = Math.floor(((Math.atan2(y, x) + Math.PI + Math.PI / 20) / (Math.PI * 2)) * 20);
          const isRing = (r > 52 && r < 58) || (r > 78 && r < 84);
          const isPost = Math.abs(Math.atan2(y, Math.abs(x))) < POST && r > TRACK_R - 5;
          const own = y > 0;
          const ink = r > RING + 1 ? (own ? '#1c8a4c' : '#b02a84') : isPost ? '#b9c4dc' : r > RING - 1 ? '#0b0a1c' : isRing ? (field % 2 ? (own ? '#1f5a4a' : '#5e2350') : own ? '#2b3f6a' : '#4a2a6e') : field % 2 ? (own ? '#14213f' : '#241539') : own ? '#1a2c50' : '#2e1b48';
          one.rect(cx + x, cy + y, 1, 1, ink);
        }
      }
      for (let i = -RING + 8; i < RING - 6; i += 6) if (Math.abs(i) > BULL_R + 4) one.rect(cx + i, cy, 3, 1, 'rgba(255,255,255,0.3)');
    });
    pen.ink.drawImage(back, 0, 0);
  }

  private paddle(pen: Pen, cx: number, cy: number, angle: number, reach: number, ink: Ink, glow: number): void {
    // Punkt für Punkt im Raster, sonst bekäme der Bogen Lücken und Streifen.
    const [mx, my] = [Math.round(Math.cos(angle) * TRACK_R), Math.round(Math.sin(angle) * TRACK_R)];
    const span = Math.ceil(TRACK_R * Math.sin(reach)) + 8;
    for (let y = my - span; y <= my + span; y += 1) {
      for (let x = mx - span; x <= mx + span; x += 1) {
        const r = Math.hypot(x, y);
        if (r < TRACK_R - 1 || r > TRACK_R + 5) continue;
        const turn = Math.atan2(y, x) - angle;
        const off = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)));
        if (off > reach) continue;
        pen.rect(cx + x, cy + y, 1, 1, off > reach - 0.045 ? 'w' : r < TRACK_R + 1 ? (glow > 0.3 ? 'w' : 'l') : ink);
      }
    }
  }

  private digits(pen: Pen, text: string, x: number, y: number, ink: string, isTurned = false): void {
    if (!isTurned) return pen.text(text, x, y, ink, { size: 3, align: 'center' });
    // Wer gegenüber sitzt, liest die Zahl von der anderen Seite.
    pen.ink.save();
    pen.ink.translate(x * 2, y * 2 + 21);
    pen.ink.rotate(Math.PI);
    pen.text(text, x, y, ink, { size: 3, align: 'center' });
    pen.ink.restore();
  }

  private ghost(pen: Pen, x: number, y: number, id: GhostId, ball: { x: number; y: number }): void {
    const { ink, shade, w, h, ears } = LOOKS[id];
    const bob = this.calm ? 0 : Math.round(Math.sin(this.clock * (this.mood === 'jubelt' ? 0.016 : 0.004)) * (this.mood === 'jubelt' ? 3 : 1));
    const top = y + bob;
    if (ears === 'antenne') {
      pen.limb(x, top - h, x + 3, top - h - 7, 0.5, 'l');
      pen.disc(x + 3, top - h - 8, 2, 2, Math.floor(this.clock / 300) % 2 ? 'r' : 'y');
    } else if (ears === 'ohren') for (const s of [-1, 1]) {
      pen.disc(x + s * w, top - 2, 5, 5, shade);
      pen.disc(x + s * w, top - 2, 3, 3, 's');
    } else if (ears === 'locken') for (let i = -3; i <= 3; i += 1) pen.disc(x + i * 4, top - h + Math.abs(i), 3, 3, i % 2 ? 'y' : 'o');
    else if (ears === 'hoerner') for (const s of [-1, 1]) pen.limb(x + s * w * 0.6, top - h * 0.7, x + s * w * 0.95, top - h - 5, 1.4, 'u');
    else for (const [dx, tall] of [[-9, 4], [0, 7], [9, 4]]) {
      pen.rect(x + dx - 2, top - h - tall, 5, tall + 5, 'y');
      pen.disc(x + dx, top - h - tall, 1, 1, 'c');
    }
    pen.disc(x, top + 1, w, h, shade);
    pen.disc(x, top, w, h, ink);
    pen.disc(x - w * 0.4, top - h * 0.55, w * 0.3, 1.5, 'rgba(255,255,255,0.55)');
    // Gezackter Saum, wie es sich für Geister gehört
    for (let i = -2; i <= 2; i += 1) pen.disc(x + i * w * 0.4, top + h - 1 + ((Math.floor(this.clock / 200) + i) % 2 ? 1 : 0), 3, 3, ink);
    const look = Math.atan2(ball.y + 130, ball.x || 0.01);
    for (const s of [-1, 1]) {
      const ex = x + s * w * 0.4;
      pen.disc(ex, top - 2, 4, 5, 'w');
      if (this.mood === 'jammert') pen.limb(ex - 3, top - 2, ex + 3, top - 2 + s * -1, 0.6, 'k');
      else pen.disc(ex + Math.cos(look) * 2, top - 2 + Math.sin(look) * 2, 1.6, 2, 'k');
      if (id === 'kern' || id === 'klicker') pen.limb(ex - s * 4, top - 5, ex + s * 4, top - 8, 0.7, shade);
    }
    if (this.mood === 'jubelt') {
      pen.disc(x, top + h * 0.5, 5, 3, 'k');
      pen.disc(x, top + h * 0.5 + 1, 3, 1, 'r');
    } else if (this.mood === 'jammert') pen.disc(x, top + h * 0.55, 2, 2, 'k');
    else pen.rect(x - 3, top + h * 0.5, 7, 1, 'k');
  }

  paint(pen: Pen, game: Ping, dtMs: number, name: string, isPlaying: boolean): void {
    this.clock += dtMs;
    const dt = Math.min(dtMs, 60) / 1000;
    for (const key of ['du', 'er', 'bull'] as const) this.glow[key] = Math.max(this.glow[key] - dt * 3.4, 0);
    if ((this.moodMs -= dtMs) <= 0) this.mood = 'spielt';
    this.shake *= 0.88 ** (dt * 60);
    const isWide = pen.w > pen.h * 1.15;
    const jolt = this.shake > 0.3 ? Math.round(Math.sin(this.clock * 0.08) * this.shake) : 0;
    const [cx, cy] = [Math.round(pen.w / 2), Math.round(isWide ? pen.h / 2 : pen.h - RING - 9 - Math.max((pen.h - 250) * 0.3, 0))];
    this.table(pen, cx, cy);
    const [ox, oy] = [cx + jolt, cy];
    // Zahlen dunkel im Tisch, hell nach einem Punkt
    const isFresh = this.word !== null && this.clock - this.word.at < 900;
    this.digits(pen, String(game.mine), ox, oy + 28, isFresh ? OWN : '#3c8f78');
    this.digits(pen, String(game.theirs), ox, oy - 50, isFresh ? FOE : '#94468a', game.forTwo);
    // Bull: Farbe sagt, wie viel der Ball gerade wert ist
    const tone = VALUE_INKS[game.value];
    pen.disc(ox, oy, BULL_R + 1 + this.glow.bull * 4, BULL_R + 1 + this.glow.bull * 4, 'k');
    pen.disc(ox, oy, BULL_R - 1 + this.glow.bull * 3, BULL_R - 1 + this.glow.bull * 3, this.glow.bull > 0.5 ? 'w' : tone);
    pen.disc(ox, oy, BULL_R - 5, BULL_R - 5, 'k');
    pen.text(String(game.value), ox + 1, oy - 3, tone, { align: 'center' });
    const reach = REACH * (game.isEasy ? 1.35 : 1);
    this.paddle(pen, ox, oy, game.own, reach, OWN, this.glow.du);
    this.paddle(pen, ox, oy, game.foe, REACH, FOE, this.glow.er);
    const { ball } = game;
    if (game.wait <= 0) {
      this.trail.push({ x: ball.x, y: ball.y });
      this.trail = this.trail.slice(-9);
      this.trail.forEach((spot, i) => pen.disc(ox + spot.x, oy + spot.y, (BALL_R * (i + 1)) / 10, (BALL_R * (i + 1)) / 10, i > 5 ? tone : 'g'));
    }
    if (!game.over && (game.wait <= 0 || Math.floor(this.clock / 130) % 2)) {
      pen.disc(ox + ball.x, oy + ball.y, BALL_R, BALL_R, 'w');
      pen.disc(ox + ball.x + 1, oy + ball.y + 1, 2, 2, tone);
    }
    if (game.wait > 0 && !game.over) {
      // Wohin es losgeht
      const a = Math.atan2(ball.vy, ball.vx);
      for (let i = 0; i < 3; i += 1) pen.disc(ox + Math.cos(a) * (20 + i * 7), oy + Math.sin(a) * (20 + i * 7), 1.4 - i * 0.3, 1.4 - i * 0.3, 'w');
    }
    this.sparks = this.sparks.filter((spark) => (spark.left -= dt) > 0);
    for (const spark of this.sparks) {
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      pen.rect(ox + spark.x, oy + spark.y, spark.left > 0.2 ? 2 : 1, spark.left > 0.2 ? 2 : 1, spark.ink);
    }
    this.around(pen, game, isWide, cy, name, isPlaying);
    if (!this.word) return;
    const age = this.clock - this.word.at;
    if (age > 1500) this.word = null;
    else if (age > 0) this.say(pen, this.word.text, cx, cy - 22 - Math.min(age / 50, 6), this.word.ink);
  }

  private around(pen: Pen, game: Ping, isWide: boolean, cy: number, name: string, isPlaying: boolean): void {
    const side = (pen.w - RING * 2) / 2;
    const high = cy - RING - 6;
    if (game.forTwo) {
      if (isWide && side > 44) {
        this.say(pen, t.green, side / 2, cy + 40, OWN);
        this.say(pen, t.pink, pen.w - side / 2, cy - 48, FOE);
      }
      return;
    }
    if (isWide && side < 44) return;
    const [x, y] = isWide ? [side / 2, 48] : [34, Math.max(high / 2 + 6, 26)];
    if (!isWide && high < 34) return;
    this.ghost(pen, x, y, game.ghost, game.ball);
    if (isWide) {
      this.say(pen, t.ghosts[game.ghost], x, y + 26, LOOKS[game.ghost].ink);
      this.say(pen, t.stage(game.level), x, y + 38, 'w');
      if (!isPlaying) return;
      const right = pen.w - side / 2;
      this.say(pen, name, right, pen.h - 58, OWN);
      this.say(pen, String(game.score), right, pen.h - 45, 'w');
      return;
    }
    pen.text(t.ghosts[game.ghost], 64, y - 11, LOOKS[game.ghost].ink, { shadow: true });
    pen.text(t.stage(game.level), 64, y + 2, 'w', { shadow: true });
    if (isPlaying) pen.text(String(game.score), pen.w - 8, y + 2, 'y', { align: 'right', shadow: true });
  }

  private say(pen: Pen, text: string, x: number, y: number, ink: string): void {
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [0, 2]]) pen.text(text, x + dx, y + dy, 'k', { align: 'center' });
    pen.text(text, x, y, ink, { align: 'center' });
  }
}
