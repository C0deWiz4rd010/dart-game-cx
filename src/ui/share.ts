import { isNativeApp } from '../game/systems/platform';
import { nativeShare } from '../native';
import { h } from './dom';

/** Am Handy das Teilen-Menü, sonst eine Datei im Ordner für Downloads. `true`, wenn die Datei dort liegt. */
export const handOver = async (file: File, title: string): Promise<boolean> => {
  if (isNativeApp()) {
    await nativeShare(file, title);
    return false;
  }
  if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return false;
    } catch (error) {
      // Wer das Menü schließt, will nichts mehr. Klappt das Teilen nicht, bleibt die Datei.
      if (error instanceof DOMException && error.name === 'AbortError') return false;
    }
  }
  const url = URL.createObjectURL(file);
  const link = h('a', { href: url, download: file.name });
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
  return true;
};
