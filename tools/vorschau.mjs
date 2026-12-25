// Bilder für den Installationsdialog (Manifest, `screenshots`), aufgenommen im laufenden Spiel.
// Dev-Server starten, dann: node tools/vorschau.mjs [Port]
import { mkdirSync, writeFileSync } from 'node:fs';
import { openBrowser, sleep } from './browser.mjs';

const [port = '4184'] = process.argv.slice(2);
const OUT = new URL('../public/vorschau/', import.meta.url);
mkdirSync(OUT, { recursive: true });

const browser = await openBrowser();
try {
  const shoot = async (name, size, act) => {
    const page = await browser.page(size);
    // ?debug öffnet window.dartStrike. Dessen Anzeige gehört nicht ins Bild.
    await page.goto(`http://localhost:${port}/?debug`, 3000);
    await page.eval(`document.head.insertAdjacentHTML('beforeend', '<style>[class*=debug]{display:none!important}:focus{outline:none!important}</style>')`);
    await act?.(page);
    await sleep(1800);
    const { data } = await page.call('Page.captureScreenshot', { format: 'webp', quality: 84 });
    writeFileSync(new URL(`${name}.webp`, OUT), Buffer.from(data, 'base64'));
    console.log(name, page.errors);
    await page.close();
  };
  const phone = { width: 390, height: 844, mobile: true, scale: 2 };
  const open = (selector) => (page) => page.eval(`document.querySelector('.screen--home ${selector}').click()`);
  // Ohne die Einladung zum Tutorial zeigt die Startseite, was man später täglich sieht.
  const known = (page) => page.eval(`dartStrike.store.update((save) => { save.tutorialVersion = 2; save.wallet.coins = 120; }); dartStrike.ui.refreshHome()`);
  await shoot('start', phone, known);
  await shoot('karriere', phone, open('.poster--red'));
  await shoot('match', phone, async (page) => {
    await page.eval(`dartStrike.play({ format: { mode: 'x01', start: 301, out: 'single', legsToWin: 1 }, seats: [{ kind: 'human', name: 'Du', profile: 'owner', rivalId: null, strengthOffset: 0 }, { kind: 'bot', name: 'Kalle', profile: null, rivalId: 'kalle', strengthOffset: 0 }] })`);
    await sleep(1200);
    await page.eval('dartStrike.skip()');
  });
  await shoot('breit', { width: 1280, height: 800 }, known);
} finally {
  await browser.close();
}
