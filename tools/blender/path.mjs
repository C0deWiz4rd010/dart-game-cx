// Findet Blender. Reihenfolge: BLENDER_PATH, übliche Installation.
import { existsSync } from 'node:fs';

const CANDIDATES = [
  process.env.BLENDER_PATH,
  'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe'
].filter(Boolean);

export const blenderPath = () => {
  const found = CANDIDATES.find((path) => existsSync(path));
  if (!found) {
    throw new Error('Blender 5.2 nicht gefunden. Umgebungsvariable BLENDER_PATH auf blender.exe setzen.');
  }
  return found;
};
