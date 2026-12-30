import { isNativeApp } from './game/systems/platform';

/** Eigene Java-Teile der App, siehe `android/app/src/main/java/com/dartstrike/publegends/GeraetPlugin.java`. */
interface Geraet {
  /** Hält den Bildschirm an. */
  wach(options: { an: boolean }): Promise<void>;
  /** Öffnet das Teilen-Menü mit einer Datei, Inhalt in Base64. */
  teilen(options: { name: string; typ: string; titel: string; daten: string }): Promise<void>;
}

let geraet: Promise<Geraet> | null = null;
// Als Hülle, denn ein Capacitor-Plugin antwortet auf jeden Namen, auch auf `then`.
const plugin = (): Promise<Geraet> =>
  (geraet ??= import('@capacitor/core').then(({ registerPlugin }) => {
    const raw = registerPlugin<Geraet>('Geraet');
    return { wach: (options) => raw.wach(options), teilen: (options) => raw.teilen(options) };
  }));

export const nativeAwake = async (): Promise<{ release(): Promise<void>; addEventListener(name: 'release', run: () => void): void }> => {
  const { wach } = await plugin();
  await wach({ an: true });
  return { release: () => wach({ an: false }), addEventListener: () => undefined };
};

export const nativeShare = async (file: File, title: string): Promise<void> => {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let text = '';
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  await (await plugin()).teilen({ name: file.name, typ: file.type, titel: title, daten: btoa(text) });
};

/** Uhr und Knöpfe des Handys. Anders als im Browser geht das ohne Tipp. */
export const nativeBars = async (shown: boolean): Promise<void> => {
  const { SystemBars } = await import('@capacitor/core');
  await (shown ? SystemBars.show() : SystemBars.hide());
};

/** Zurück-Taste und Zurück-Wischen: erst Dialog, dann ein Bildschirm zurück, auf der Startseite in den Hintergrund. */
export const setupBack = (closeDialog: () => boolean): void => {
  if (!isNativeApp()) return;
  void import('@capacitor/app').then(({ App }) =>
    App.addListener('backButton', ({ canGoBack }) => {
      if (canGoBack) window.history.back();
      else if (!closeDialog()) void App.minimizeApp();
    })
  );
};
