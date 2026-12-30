// Bilder für den Installationsdialog (Manifest, `screenshots`) und die Galerie im README, aufgenommen im laufenden Spiel.
// Dev-Server starten, dann: node tools/vorschau.mjs [Port] [de|en]
import { mkdirSync, writeFileSync } from 'node:fs';
import { openBrowser, sleep } from './browser.mjs';

const [port = '4184', lang = 'de'] = process.argv.slice(2);
const OUT = new URL(lang === 'en' ? '../public/vorschau/en/' : '../public/vorschau/', import.meta.url);
const GALLERY = new URL('../docs/bilder/', import.meta.url);
[OUT, GALLERY].forEach((folder) => mkdirSync(folder, { recursive: true }));

const browser = await openBrowser();
try {
  const shoot = async (name, size, act, folder = OUT) => {
    const page = await browser.page(size);
    // ?debug öffnet window.dartStrike. Dessen Anzeige gehört nicht ins Bild.
    await page.goto(`http://localhost:${port}/?debug&lang=${lang}`, 3000);
    await page.eval(`document.head.insertAdjacentHTML('beforeend', '<style>[class*=debug]{display:none!important}:focus{outline:none!important}</style>')`);
    await act?.(page);
    await sleep(1800);
    const { data } = await page.call('Page.captureScreenshot', { format: 'webp', quality: 84 });
    writeFileSync(new URL(`${name}.webp`, folder), Buffer.from(data, 'base64'));
    console.log(name, page.errors);
    await page.close();
  };
  const phone = { width: 390, height: 844, mobile: true, scale: 2 };
  // Ohne die Einladung zum Tutorial zeigt die Startseite, was man später täglich sieht.
  const known = async (page) => {
    await page.eval(`dartStrike.store.update((save) => {
      save.tutorialVersion = 2;
      save.wallet.coins = 420;
      save.owner.name = 'Mara';
      save.tips = ['werkbank', 'training', 'automat', 'sterne', 'league', 'puls', 'knauf', 'laden'];
      save.career = { ...save.career, tier: 'stadt', cupsWon: 1, beaten: { heinz: 2, mia: 1, kalle: 1, bruno: 1, selma: 1, rex: 1 } };
    }); dartStrike.applySave(); dartStrike.ui.router.home()`);
    // Fällige Orden und Bierdeckel wegklicken
    for (let i = 0; i < 16; i += 1) {
      await page.eval(`[...document.querySelectorAll('button')].find((b) => b.offsetParent && ['Alle überspringen', 'Weiter', 'Danke!', 'Danke', 'Skip all', 'Next', 'Cheers!'].includes(b.textContent))?.click()`);
      await sleep(120);
    }
  };
  const go = (id, wait = 0) => async (page) => {
    await known(page);
    await page.eval(`dartStrike.ui.router.go('${id}')`);
    await sleep(wait);
  };
  const walk = (site) => async (page) => {
    await go('bar', 4000)(page);
    if (site !== 'kneipe') await page.eval(`dartStrike.travel('${site}')`);
    await sleep(5000);
  };
  const final = async (page) => {
    await known(page);
    await page.eval(`(async () => {
      const { createCrown, resolveRound } = await import('/src/game/career/cup.ts');
      const { openMatches } = await import('/src/game/career/career.ts');
      let cup = createCrown(5);
      for (let i = 0; i < 3; i += 1) cup = resolveRound(cup, [2, 1], () => 50);
      dartStrike.store.update((save) => void (save.career.cup = cup));
      dartStrike.playCareer(openMatches(dartStrike.save.career).find(({ kind }) => kind === 'cup'));
    })()`);
    await sleep(3500);
    await page.eval('dartStrike.skip()');
    await sleep(3500);
  };
  await shoot('start', phone, known);
  await shoot('karriere', phone, go('career'));
  await shoot('match', phone, async (page) => {
    await page.eval(`dartStrike.play({ format: { mode: 'x01', start: 301, out: 'single', legsToWin: 1 }, seats: [{ kind: 'human', name: '${lang === 'en' ? 'You' : 'Du'}', profile: 'owner', rivalId: null, strengthOffset: 0 }, { kind: 'bot', name: '${lang === 'en' ? 'Charlie' : 'Kalle'}', profile: null, rivalId: 'kalle', strengthOffset: 0 }] })`);
    await sleep(1200);
    await page.eval('dartStrike.skip()');
  });
  const wide = { width: 1280, height: 800 };
  await shoot('breit', wide, known);
  // Die Galerie gehört zum deutschen README.
  if (lang === 'de') {
  for (const site of ['kneipe', 'spielhalle', 'hafen', 'halle']) await shoot(site, wide, walk(site), GALLERY);
  await shoot('finale', wide, final, GALLERY);
  await shoot('laden', wide, go('shop', 1500), GALLERY);
  }
} finally {
  await browser.close();
}
