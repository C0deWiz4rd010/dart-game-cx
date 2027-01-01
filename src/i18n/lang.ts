export type Lang = 'de' | 'en';

/** Gehört zum Gerät, nicht zum Spielstand. Deshalb wandert sie bei einer Übertragung nicht mit. */
const KEY = 'dart-strike-sprache';
const isLang = (value: unknown): value is Lang => value === 'de' || value === 'en';

/** Erst die eigene Wahl, dann die liebste Sprache des Geräts. Wer kein Deutsch eingestellt hat, bekommt Englisch. */
export const pickLang = (chosen: unknown, wished: readonly string[]): Lang => {
  if (isLang(chosen)) return chosen;
  return /^de\b/i.test(wished[0] ?? 'en') ? 'de' : 'en';
};

const chosen = (): string | null => {
  // `?lang=en` gilt nur für diesen Besuch.
  const asked = new URLSearchParams(window.location.search).get('lang');
  if (isLang(asked)) return asked;
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

/** Steht fest, bevor der erste Text gelesen wird. Prüfungen ohne Browser laufen auf Deutsch. */
export const LANG: Lang = typeof window === 'undefined' || !window.location ? 'de' : pickLang(chosen(), navigator.languages ?? [navigator.language]);

/** Merkt sich die Wahl und lädt neu. Vorher muss der Spielstand gesichert sein. */
export const switchLang = (lang: Lang): void => {
  try {
    window.localStorage.setItem(KEY, lang);
  } catch {
    // Ohne Speicher gilt die Wahl nur bis zum nächsten Laden.
  }
  const url = new URL(window.location.href);
  url.searchParams.delete('lang');
  if (window.localStorage?.getItem(KEY) !== lang) url.searchParams.set('lang', lang);
  const replace = (): void => window.location.replace(url);
  // Das Vollbild endet beim Neuladen ohnehin. Erst sauber hinaus, sonst rechnet Chrome auf der neuen Seite noch mit der Höhe ohne Leisten.
  const reload = (): void => {
    if (!document.fullscreenElement) return replace();
    void Promise.race([document.exitFullscreen().catch(() => undefined), new Promise((done) => window.setTimeout(done, 500))]).then(replace);
  };
  // Erst zurück zum ersten Eintrag. Sonst läge der alte Startbildschirm noch unter dem neuen, und „Zurück“ lüde das Spiel noch einmal.
  const depth = Number((window.history.state as { depth?: number } | null)?.depth ?? 0);
  if (!(depth > 0)) return reload();
  window.addEventListener('popstate', reload, { once: true });
  window.setTimeout(reload, 600);
  window.history.go(-depth);
};

/** Derselbe Aufbau mit beliebigem Wortlaut. Fehlt in der Übersetzung etwas, meldet es die Typprüfung. */
export type Text<T> = T extends string
  ? string
  : T extends number | boolean | null | undefined
    ? T
    : T extends (...args: infer A) => infer R
      ? (...args: A) => Text<R>
      : { readonly [K in keyof T]: Text<T[K]> };

export const choose = <T>(de: T, en: NoInfer<T | Text<T>>): T => (LANG === 'en' ? (en as T) : de);

/** Die andere Sprache, für den Umschalter. */
export const OTHER: Lang = LANG === 'de' ? 'en' : 'de';

/** Wörtliche Rede in den Anführungszeichen der Sprache. */
export const quoted = (text: string): string => (LANG === 'en' ? `‘${text}’` : `„${text}“`);

const LOCALE = LANG === 'en' ? 'en-GB' : 'de-DE';

/** 1.234 oder 1,234, mit so vielen Nachkommastellen, wie verlangt sind. */
export const digits = (n: number, least = 0, most = Math.max(least, 0)): string => n.toLocaleString(LOCALE, { minimumFractionDigits: least, maximumFractionDigits: most });
export const dateText = (date: Date, how: Intl.DateTimeFormatOptions): string => date.toLocaleString(LOCALE, how);
export const loud = (text: string): string => text.toLocaleUpperCase(LOCALE);
