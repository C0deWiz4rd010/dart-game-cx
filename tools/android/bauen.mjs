// Baut die Android-App auf diesem Rechner.
// npm run app:test   APK zum Ausprobieren auf dem eigenen Handy, ohne Schlüssel
// npm run app:store  AAB für den Play Store und APK, beide mit dem eigenen Schlüssel
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ENV, ROOT } from './ort.mjs';
import { askPassword, KEY } from './schluessel.mjs';

const forStore = process.argv.includes('--store');
const { version } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const run = (command, options = {}) => {
  const { status } = spawnSync(command, { cwd: ROOT, stdio: 'inherit', shell: true, env: ENV, ...options });
  if (status !== 0) {
    console.error(`\nAbgebrochen bei: ${command}`);
    process.exit(status ?? 1);
  }
};

const env = { ...ENV };
if (forStore) {
  if (!existsSync(KEY)) {
    console.error(`Noch kein Schlüssel unter ${KEY}. Erst: npm run app:schluessel`);
    process.exit(1);
  }
  env.DART_SCHLUESSEL = KEY;
  env.DART_PASSWORT = await askPassword('Passwort für deinen Schlüssel: ');
}

run('npx tsc');
run('npx vite build --mode app --outDir dist-app');
// Offline-Speicher und Vorschaubilder braucht nur der Browser.
for (const extra of ['sw.js', 'vorschau']) rmSync(join(ROOT, 'dist-app', extra), { recursive: true, force: true });
// Kommt nur, wenn das Handy eine zu alte Web-Ansicht hat.
copyFileSync(join(ROOT, 'tools/android/zu-alt.html'), join(ROOT, 'dist-app/zu-alt.html'));
run('npx cap sync android');
run(`.\\gradlew.bat ${forStore ? 'bundleRelease assembleRelease' : 'assembleRelease'} --no-daemon --console=plain`, { cwd: join(ROOT, 'android'), env });

const out = join(ROOT, 'ausgabe');
mkdirSync(out, { recursive: true });
const made = [['apk/release/app-release.apk', `dart-strike-${version}${forStore ? '' : '-test'}.apk`], ...(forStore ? [['bundle/release/app-release.aab', `dart-strike-${version}.aab`]] : [])];
for (const [from, to] of made) {
  copyFileSync(join(ROOT, 'android/app/build/outputs', from), join(out, to));
  console.log(`ausgabe/${to}  ${(statSync(join(out, to)).size / 1e6).toFixed(1)} MB`);
}
if (forStore) execFileSync(join(ENV.JAVA_HOME, 'bin/jarsigner.exe'), ['-verify', join(out, made[1][1])], { stdio: 'ignore' });
