import { migrateV1 } from './migrateV1';
import { rpgOf } from '../rpg/player';
import { asRecord, defaultSave, parseSave, type SaveV2 } from './schema';

export interface KeyValue {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const KEYS = {
  main: 'dart-strike-save',
  backup: 'dart-strike-save.bak',
  corrupt: 'dart-strike-save-corrupt',
  /** Stand vor dem letzten Einlesen, samt offenen Matches. */
  previous: 'dart-strike-save-previous',
  /** Stand der alten Version. Wird nur gelesen, nie verändert. */
  v1: 'dart-strike-state-v1'
} as const;

/** `memoryOnly`: Speichern geht hier nicht, das Spiel läuft trotzdem weiter. */
export type SaveStatus = 'ok' | 'memoryOnly' | 'restoredBackup' | 'newerVersion';

const parseJson = (raw: string | null): unknown => {
  if (raw === null) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export class SaveStore {
  private current: SaveV2 = defaultSave();
  private writable = true;
  /** So steht `current` im Speicher. Ist der Text unverändert, muss ihn niemand neu lesen und prüfen. */
  private written: string | null = null;
  private isBatching = false;
  private isDirty = false;
  /** Das Speichern ging eben noch und klappt jetzt nicht mehr, etwa weil der Platz ausging. */
  onLost: () => void = () => undefined;
  /** Was in diesem Tab seit dem Start dazukam. Ein Unterschied zweier Stände enthielte auch, was ein anderer Tab verdient oder ausgibt. */
  private readonly own = { coins: 0, xp: 0 };

  constructor(
    private readonly storage: KeyValue | null,
    private readonly now: () => Date = () => new Date()
  ) {}

  get data(): SaveV2 {
    return this.current;
  }

  get gained(): { coins: number; xp: number } {
    return { ...this.own };
  }

  /** Übernimmt, was ein zweiter Tab inzwischen gespeichert hat. */
  refresh(): void {
    const stored = this.readStored();
    if (stored && stored.revision > this.current.revision) this.take(stored);
  }

  /** Mehrere Änderungen am Stück, gespeichert wird einmal am Ende. */
  batch<T>(work: () => T): T {
    if (this.isBatching) return work();
    this.refresh();
    this.isBatching = true;
    try {
      return work();
    } finally {
      this.isBatching = false;
      if (this.isDirty) this.save();
      this.isDirty = false;
    }
  }

  load(): SaveStatus {
    const main = this.read(KEYS.main);
    const parsed = parseJson(main);
    const version = asRecord(parsed).version;
    if (typeof version === 'number' && version > 2) {
      // Ein neuerer Stand gehört einer neueren Version des Spiels und bleibt unangetastet.
      this.writable = false;
      return 'newerVersion';
    }
    const good = parseSave(parsed);
    if (good) {
      this.current = good;
      this.written = main;
      return this.storage ? 'ok' : 'memoryOnly';
    }
    if (main !== null) this.write(KEYS.corrupt, main);
    const backup = parseSave(parseJson(this.read(KEYS.backup)));
    if (backup) {
      this.current = backup;
      return this.persist() ? 'restoredBackup' : 'memoryOnly';
    }
    const old = parseJson(this.read(KEYS.v1));
    this.current = old === null ? defaultSave() : migrateV1(old);
    return this.persist() ? 'ok' : 'memoryOnly';
  }

  /** Ändert den Stand und speichert ihn. Hat ein zweiter Tab inzwischen gespeichert, gilt die Änderung auf dessen Stand. */
  update(change: (save: SaveV2) => void): SaveStatus {
    if (!this.isBatching) this.refresh();
    const next = structuredClone(this.current);
    const [coins, { xp }] = [next.wallet.coins, rpgOf(next)];
    change(next);
    this.own.coins += next.wallet.coins - coins;
    this.own.xp += rpgOf(next).xp - xp;
    this.current = next;
    if (!this.isBatching) return this.save();
    this.isDirty = true;
    return 'ok';
  }

  private save(): SaveStatus {
    if (!this.writable) return 'newerVersion';
    const worked = this.written !== null;
    if (this.persist()) return 'ok';
    if (worked) this.onLost();
    return 'memoryOnly';
  }

  /** Schreibt einen frischen Stand. Würde er fehlen, käme beim nächsten Start der alte v1-Stand zurück. */
  reset(): SaveStatus {
    const revision = Math.max(this.current.revision, this.readStored()?.revision ?? 0);
    this.current = { ...defaultSave(), revision };
    if (!this.writable) return 'newerVersion';
    const saved = this.persist();
    if (saved) this.write(KEYS.backup, JSON.stringify(this.current));
    // Wer alles zurücksetzt, will auch keinen alten Stand mehr im Schrank.
    if (this.read(KEYS.previous) !== null) this.write(KEYS.previous, 'null');
    return saved ? 'ok' : 'memoryOnly';
  }

  /** Tauscht den ganzen Stand aus. `matches` sind die offenen Matches des alten, sie werden mit ihm aufgehoben. Ist dafür kein Platz, bleibt mit `full` alles, wie es ist. */
  replace(next: SaveV2, matches: readonly unknown[]): SaveStatus | 'full' {
    const old = this.readStored();
    if (!this.writable) return 'newerVersion';
    const mine = old && old.revision > this.current.revision ? old : this.current;
    if (this.storage && !this.write(KEYS.previous, JSON.stringify({ save: mine, matches }))) return 'full';
    this.current = { ...structuredClone(next), revision: Math.max(mine.revision, next.revision) };
    return this.persist() ? 'ok' : 'memoryOnly';
  }

  /** Der Stand vor dem letzten Tausch mit seinen offenen Matches. */
  get previous(): { save: SaveV2; matches: unknown[] } | null {
    const raw = asRecord(parseJson(this.read(KEYS.previous)));
    const save = parseSave(raw.save);
    return save && { save, matches: Array.isArray(raw.matches) ? raw.matches : [] };
  }

  /** Liest den Stand vor jedem Schreiben neu, weil ein anderer Tab ihn geändert haben kann. */
  private readStored(): SaveV2 | null {
    const text = this.read(KEYS.main);
    if (text !== null && text === this.written) return this.current;
    const raw = parseJson(text);
    const { version } = asRecord(raw);
    if (typeof version === 'number' && version > 2) this.writable = false;
    return this.writable ? parseSave(raw) : null;
  }

  /** Übernimmt den Stand eines anderen Tabs. */
  private take(stored: SaveV2): void {
    this.current = stored;
    this.written = this.read(KEYS.main);
  }

  private persist(): boolean {
    this.current.revision += 1;
    this.current.updatedAt = this.now().toISOString();
    const previous = this.read(KEYS.main);
    if (previous !== null && (previous === this.written || parseSave(parseJson(previous)))) this.write(KEYS.backup, previous);
    const text = JSON.stringify(this.current);
    const isSaved = this.write(KEYS.main, text);
    this.written = isSaved ? text : null;
    return isSaved;
  }

  private read(key: string): string | null {
    try {
      return this.storage?.getItem(key) ?? null;
    } catch {
      return null;
    }
  }

  private write(key: string, value: string): boolean {
    try {
      if (!this.storage) return false;
      this.storage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }
}

/** Schon der Zugriff auf localStorage kann in gesperrten Browsern einen Fehler werfen. */
/** Die Messung mit `?messen` spielt auf einer Kopie, der echte Stand bleibt unberührt. */
const copyOf = (from: KeyValue): KeyValue => {
  const own = new Map<string, string>();
  return { getItem: (key) => own.get(key) ?? from.getItem(key), setItem: (key, value) => void own.set(key, value) };
};

export const isMeasuring = (): boolean => new URLSearchParams(window.location.search).has('messen');

export const browserStorage = (): KeyValue | null => {
  try {
    return isMeasuring() ? copyOf(window.localStorage) : window.localStorage;
  } catch {
    return null;
  }
};
