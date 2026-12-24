// Findet Blender. Reihenfolge: BLENDER_PATH, übliche Installation, vorhandene Kopie im Nachbarprojekt (nur lesend).
import { existsSync } from 'node:fs';

const CANDIDATES = [
  process.env.BLENDER_PATH,
  'C:/Program Files/Blender Foundation/Blender 4.5/blender.exe',
  'C:/Meine Projekte/nightfall-survivors/.tools/blender-4.5/blender.exe'
].filter(Boolean);

export const blenderPath = () => {
  const found = CANDIDATES.find((path) => existsSync(path));
  if (!found) {
    throw new Error('Blender 4.5 nicht gefunden. Umgebungsvariable BLENDER_PATH auf blender.exe setzen.');
  }
  return found;
};
