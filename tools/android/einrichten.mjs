// Lädt die Android-Bausteine von Google (rund 137 MB). Dabei zeigt Google seine Lizenz, annehmen kann sie nur ein Mensch.
// Aufruf: npm run app:einrichten
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { ENV, SDK } from './ort.mjs';

const wanted = ['platforms;android-37.0', 'build-tools;37.0.0', 'platform-tools'];
console.log('Google zeigt gleich seine Lizenz. Lies sie und tippe y und die Eingabetaste, wenn du einverstanden bist.\n');
const { status } = spawnSync(`"${join(SDK, 'cmdline-tools/latest/bin/sdkmanager.bat')}" --sdk_root="${SDK}" ${wanted.map((name) => `"${name}"`).join(' ')}`, { env: ENV, stdio: 'inherit', shell: true });
console.log(status === 0 ? '\nFertig. Die App lässt sich jetzt bauen.' : '\nDas hat nicht geklappt. Einfach noch einmal starten.');
process.exit(status ?? 1);
