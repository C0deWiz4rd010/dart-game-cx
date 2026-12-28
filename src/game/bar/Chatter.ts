import type { FigureId } from '../characters/figures';

/** Kurzes Gespräch zweier Gäste. Jede Zeile nennt, wer sie sagt. */
export interface Talk {
  who: readonly [FigureId, FigureId];
  lines: readonly (readonly [0 | 1, string])[];
  /** Danach stoßen beide an. */
  toast?: boolean;
  /** Sie zanken sich. */
  row?: boolean;
  /** Es geht um den Spieler: kommt vor allem anderen dran, und man schaut zu ihm hinüber. */
  about?: boolean;
  /** Heute ein besonderer Abend: Darüber reden sie zuerst. */
  topic?: boolean;
}

export type TalkEvent = { t: 'line'; speaker: FigureId; listener: FigureId; text: string; ms: number; toast: boolean; row: boolean; about: boolean } | { t: 'toast' | 'end'; who: readonly [FigureId, FigureId] };

const FIRST_MS = [4000, 7000] as const;
const PAUSE_MS = [9000, 18000] as const;
/** Anstoßen und ein Schluck. Wer noch auf dem Weg ist, kommt in dieser Zeit an. */
const TOAST_MS = 3600;
/** Lesezeit einer Zeile. */
const lineMs = (text: string): number => Math.min(1500 + text.length * 55, 4200);

/** Lässt die Gäste ab und zu miteinander reden, ohne dass sich etwas gleich wiederholt. */
export class Chatter {
  private waitMs: number;
  private talk: Talk | null = null;
  private next = 0;
  private readonly told = new Set<Talk>();

  constructor(private readonly talks: readonly Talk[], private readonly random: () => number) {
    this.waitMs = this.between(FIRST_MS);
  }

  /** Einmal je Bild. `present` ist, wer da ist und Zeit hat. Mit 0 ms geht das Gespräch nicht weiter, es kann aber enden. */
  step(dtMs: number, present: readonly FigureId[]): TalkEvent | null {
    const { talk } = this;
    // Wer angesprochen wird, hört mitten im Satz auf.
    if (talk && !talk.who.every((id) => present.includes(id))) return this.stop(talk);
    this.waitMs -= dtMs;
    if (this.waitMs > 0 || dtMs === 0) return null;
    if (!talk) {
      this.talk = this.pick(present);
      if (!this.talk) this.waitMs = this.between(PAUSE_MS);
      return null;
    }
    const line = talk.lines[this.next];
    if (line) {
      const [turn, text] = line;
      this.next += 1;
      this.waitMs = lineMs(text);
      return { t: 'line', speaker: talk.who[turn], listener: talk.who[1 - turn], text, ms: this.waitMs, toast: talk.toast ?? false, row: talk.row ?? false, about: talk.about ?? false };
    }
    if (talk.toast && this.next === talk.lines.length) {
      this.next += 1;
      this.waitMs = TOAST_MS;
      return { t: 'toast', who: talk.who };
    }
    return this.stop(talk);
  }

  private stop({ who }: Talk): TalkEvent {
    this.talk = null;
    this.next = 0;
    this.waitMs = this.between(PAUSE_MS);
    return { t: 'end', who };
  }

  private pick(present: readonly FigureId[]): Talk | null {
    const fit = this.talks.filter(({ who }) => who.every((id) => present.includes(id)));
    if (fit.length === 0) return null;
    let fresh = fit.filter((talk) => !this.told.has(talk));
    if (fresh.length === 0) {
      // Über das letzte Match wird nur einmal geredet.
      fresh = fit.filter(({ about }) => !about);
      if (fresh.length === 0) return null;
      fresh.forEach((talk) => this.told.delete(talk));
    }
    for (const news of [fresh.filter(({ about }) => about), fresh.filter(({ topic }) => topic)]) {
      if (news.length === 0) continue;
      fresh = news;
      break;
    }
    const talk = fresh[Math.min(Math.floor(this.random() * fresh.length), fresh.length - 1)];
    this.told.add(talk);
    return talk;
  }

  private between([from, to]: readonly [number, number]): number {
    return from + this.random() * (to - from);
  }
}
