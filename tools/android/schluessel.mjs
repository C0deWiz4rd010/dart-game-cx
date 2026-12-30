// Erzeugt den Schlüssel, mit dem die App unterschrieben wird. Das Passwort tippst nur du, es wird nirgends gespeichert.
// Aufruf: npm run app:schluessel
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JAVA } from './ort.mjs';

/** Außerhalb des Projekts, damit er nie aus Versehen veröffentlicht wird. */
export const KEY = process.env.DART_KEYDATEI ?? join(homedir(), 'Documents', 'Dart-Strike-Schluessel', 'dart-strike.jks');

/** Fragt ohne Anzeige. */
export const askPassword = (question) =>
  new Promise((done, stop) => {
    const { stdin, stdout } = process;
    if (!stdin.isTTY) return stop(new Error('Das Passwort lässt sich nur in einem Terminal eingeben.'));
    stdout.write(question);
    let text = '';
    stdin.setRawMode(true).resume().setEncoding('utf8');
    const read = (keys) => {
      for (const key of keys) {
        if (key === '\u0003') process.exit(1);
        if (key === '\r' || key === '\n') {
          stdin.setRawMode(false).pause().off('data', read);
          stdout.write('\n');
          return done(text);
        }
        text = key === '\b' || key === '\u007f' ? text.slice(0, -1) : text + key;
      }
    };
    stdin.on('data', read);
  });

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (existsSync(KEY)) {
    console.log(`Es gibt schon einen Schlüssel: ${KEY}\nEr bleibt, wie er ist.`);
    process.exit(0);
  }
  console.log('Denk dir ein Passwort mit mindestens 12 Zeichen aus und schreib es an zwei sichere Orte.\nBeim Tippen siehst du nichts, das ist richtig so.\n');
  const [first, second] = [await askPassword('Passwort: '), await askPassword('Noch einmal: ')];
  if (first !== second || first.length < 12) {
    console.error(first !== second ? 'Die beiden Eingaben sind verschieden. Bitte noch einmal starten.' : 'Bitte mindestens 12 Zeichen. Noch einmal starten.');
    process.exit(1);
  }
  mkdirSync(dirname(KEY), { recursive: true });
  // Das Passwort geht über die Umgebung, so steht es in keiner Befehlszeile.
  const { status } = spawnSync(join(JAVA, 'bin/keytool.exe'), ['-genkeypair', '-keystore', KEY, '-storetype', 'PKCS12', '-alias', 'dart-strike', '-keyalg', 'RSA', '-keysize', '4096', '-validity', '18250', '-dname', 'CN=Dart Strike', '-storepass:env', 'DART_PASSWORT', '-keypass:env', 'DART_PASSWORT'], { stdio: 'inherit', env: { ...process.env, DART_PASSWORT: first } });
  if (status !== 0) process.exit(status ?? 1);
  console.log(`\nFertig: ${KEY}\nKopiere die Datei jetzt auf deine SSD und an einen zweiten Ort. Ohne sie und das Passwort kannst du die App nicht mehr so einfach aktualisieren.`);
}
