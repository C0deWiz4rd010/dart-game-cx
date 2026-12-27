declare const __FASSUNG__: string;

export const measureDe = {
  version: typeof __FASSUNG__ === 'string' ? __FASSUNG__ : 'Entwicklung',
  running: (name: string): string => `Messung läuft: ${name}. Bitte nichts antippen.`,
  home: 'Startseite',
  openMatch: 'Match öffnen',
  firstThrow: 'Erste Aufnahme',
  match: 'Match',
  openBar: 'Kneipe öffnen',
  bar: 'Kneipe',
  home2: 'Zurück',
  openBar2: 'Kneipe öffnen, 2. Mal',
  result: 'Ergebnis der Messung',
  explain: 'Kopier den Text und schick ihn weiter. Er bleibt auf diesem Gerät, bis du das tust. Danach kannst du noch Darts werfen, damit sich das Wurfgefühl einstellen lässt.',
  thanks: 'Kopier den Text und schick ihn weiter. Dein Spielstand ist unverändert.',
  copy: 'Text kopieren',
  copied: 'Kopiert',
  throwNow: (n: number): string => `${n} Darts werfen`,
  count: (n: number, of: number): string => `Dart ${n} von ${of}. Wirf ganz normal.`,
  finish: 'Fertig',
  close: 'Schließen'
};
