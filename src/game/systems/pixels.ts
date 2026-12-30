import { assetUrl } from '../../i18n/assetUrl';
import type { Sheet } from '../flow/dotScreen';

/** Lädt einen Bilderbogen als rohe Farbwerte, `null` wenn er fehlt. */
export const sheetOf = async (path: string): Promise<Sheet | null> => {
  const image = new Image();
  image.src = assetUrl(path);
  try {
    await image.decode();
  } catch {
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ink = canvas.getContext('2d', { willReadFrequently: true });
  ink?.drawImage(image, 0, 0);
  return ink && { width: canvas.width, data: ink.getImageData(0, 0, canvas.width, canvas.height).data };
};
