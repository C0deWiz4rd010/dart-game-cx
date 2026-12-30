// Wo die Werkzeuge für die Android-App liegen. Nichts davon ist installiert, der Ordner lässt sich einfach löschen.
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const HOME = process.env.DART_ANDROID ?? resolve(ROOT, '../tools/android');
export const SDK = join(HOME, 'sdk');
const jdk = existsSync(HOME) ? readdirSync(HOME).filter((name) => name.startsWith('jdk-')).sort().at(-1) : undefined;
if (!jdk) throw new Error(`Java fehlt unter ${HOME}. Siehe docs/android.md.`);
export const JAVA = join(HOME, jdk);
export const ENV = {
  ...process.env,
  JAVA_HOME: JAVA,
  ANDROID_HOME: SDK,
  ANDROID_SDK_ROOT: SDK,
  ANDROID_USER_HOME: join(HOME, 'nutzer'),
  GRADLE_USER_HOME: join(HOME, 'gradle'),
  PATH: `${join(JAVA, 'bin')};${process.env.PATH ?? process.env.Path}`
};
