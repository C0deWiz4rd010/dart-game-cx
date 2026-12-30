import { strings } from '../strings';

export type MessageKind =
  | 'matchWin'
  | 'legWin'
  | 'bust'
  | 'oneEighty'
  | 'feat'
  | 'finishChance'
  | 'strain'
  | 'bounceOut'
  | 'visitTotal'
  | 'dart';

export interface Message {
  kind: MessageKind;
  text: string;
  sub?: string;
  /** So viele gleichartige Meldungen stecken noch darin. */
  more?: number;
}

export interface MessageRule {
  priority: number;
  /** So lange bleibt die Meldung stehen, bevor eine gleich wichtige oder unwichtigere folgt. */
  minMs: number;
  /** Danach verschwindet sie. `null` bleibt bis zum nächsten Match. */
  maxMs: number | null;
  /** So lange darf sie warten. `null` verfällt nie. */
  ttlMs: number | null;
}

export const RULES: Record<MessageKind, MessageRule> = {
  matchWin: { priority: 100, minMs: 2500, maxMs: null, ttlMs: null },
  legWin: { priority: 95, minMs: 2200, maxMs: 4000, ttlMs: null },
  bust: { priority: 90, minMs: 1600, maxMs: 2200, ttlMs: null },
  oneEighty: { priority: 80, minMs: 2000, maxMs: 2600, ttlMs: 2500 },
  feat: { priority: 70, minMs: 1600, maxMs: 2600, ttlMs: 8000 },
  finishChance: { priority: 60, minMs: 1200, maxMs: 2400, ttlMs: 1500 },
  strain: { priority: 55, minMs: 1200, maxMs: 2200, ttlMs: 3000 },
  bounceOut: { priority: 50, minMs: 900, maxMs: 1600, ttlMs: 1000 },
  visitTotal: { priority: 40, minMs: 1000, maxMs: 1800, ttlMs: 1500 },
  dart: { priority: 20, minMs: 300, maxMs: 1600, ttlMs: 400 }
};

const MAX_WAITING = 3;

interface Waiting {
  message: Message;
  since: number;
}

const rule = (message: Message): MessageRule => RULES[message.kind];

/** Mehrere Erfolge zugleich werden eine Meldung. Auf der Ergebniskarte stehen später alle. */
const joined = (first: Message, next: Message): Message => {
  const more = (first.more ?? 0) + 1 + (next.more ?? 0);
  return { ...first, more, sub: strings.msg.more(more) };
};

/**
 * Entscheidet, welche Meldung zu sehen ist. Die Zeit kommt von der Spieluhr, in der Pause steht also alles still.
 */
export class MessageQueue {
  private shown: Waiting | null = null;
  private waiting: Waiting[] = [];

  get current(): Message | null {
    return this.shown?.message ?? null;
  }

  get waitingCount(): number {
    return this.waiting.length;
  }

  push(message: Message, now: number): void {
    const { shown } = this;
    // Hintergrundwissen drängt sich nicht dazwischen: Es kommt nur, wenn gerade nichts anderes zu lesen ist.
    if (message.kind === 'strain' && (this.waiting.length > 0 || (shown && rule(shown.message).priority > RULES.visitTotal.priority))) return;
    if (shown && rule(message).priority <= rule(shown.message).priority && !this.replaceable(shown, now, rule(message).priority)) {
      this.enqueue({ message, since: now });
      return;
    }
    // Was nie verfallen darf und noch nicht lange genug zu lesen war, kommt später noch einmal.
    if (shown && rule(shown.message).ttlMs === null && now - shown.since < rule(shown.message).minMs) this.enqueue({ ...shown, since: now });
    this.shown = { message, since: now };
  }

  tick(now: number): Message | null {
    this.waiting = this.waiting.filter(({ message, since }) => {
      const { ttlMs } = rule(message);
      return ttlMs === null || now - since <= ttlMs;
    });
    const { shown } = this;
    if (!shown) {
      this.showNext(now);
    } else {
      const { minMs, maxMs } = rule(shown.message);
      const age = now - shown.since;
      if (maxMs !== null && (age >= maxMs || (age >= minMs && this.waiting.length > 0))) this.showNext(now);
    }
    return this.current;
  }

  clear(): void {
    this.shown = null;
    this.waiting = [];
  }

  /** Eine neue gleich wichtige Meldung ist aktueller, sobald die alte lesbar war. Eine unwichtigere wartet immer. */
  private replaceable(shown: Waiting, now: number, priority: number): boolean {
    const { minMs, maxMs, priority: held } = rule(shown.message);
    return maxMs !== null && now - shown.since >= (priority < held ? maxMs : minMs);
  }

  private showNext(now: number): void {
    const next = this.waiting.shift();
    this.shown = next ? { message: next.message, since: now } : null;
  }

  private enqueue(entry: Waiting): void {
    const same = this.waiting.findIndex(({ message }) => message.kind === entry.message.kind);
    const [old] = same >= 0 ? this.waiting.splice(same, 1) : [];
    this.waiting.push(old && entry.message.kind === 'feat' ? { ...entry, message: joined(old.message, entry.message) } : entry);
    this.waiting.sort((a, b) => rule(b.message).priority - rule(a.message).priority);
    if (this.waiting.length <= MAX_WAITING) return;
    // Sortiert ist nach Rang, also fällt die unwichtigste weg. Unverzichtbares steht vorn.
    this.waiting.pop();
  }
}
