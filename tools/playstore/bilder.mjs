// Bilder für den Play Store, aufgenommen im laufenden Spiel: je Sprache 8 fürs Handy, je 4 für kleine und große Tablets, dazu Symbol und Titelbild.
// Dev-Server starten, dann: node tools/playstore/bilder.mjs [Port] [de|en|titel] [nur=wurf,halle] [handy|tablet-klein|tablet-gross]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { openBrowser, sleep } from '../browser.mjs';

const [port = '4184', lang = 'de', pick = 'nur=', only] = process.argv.slice(2);
const wanted = pick.slice(4).split(',').filter(Boolean);
const OUT = new URL('../../docs/playstore/bilder/', import.meta.url);
const ROOT = new URL('../../', import.meta.url);
const texts = JSON.parse(readFileSync(new URL('docs/playstore/texte.json', ROOT), 'utf8')).bilder;
const inline = (path, type) => `data:image/${type};base64,${readFileSync(new URL(path, ROOT)).toString('base64')}`;

/** Tablets zeigen nur das Spiel selbst, so will es Google für große Bildschirme. */
const DEVICES = {
  handy: { size: { width: 390, height: 694, mobile: true, scale: 2.25 }, ids: texts.de.map(([id]) => id) },
  'tablet-klein': { size: { width: 1024, height: 576, mobile: true, scale: 1.875 }, ids: ['wurf', 'kneipe', 'spielhalle', 'karriere'] },
  'tablet-gross': { size: { width: 1280, height: 720, mobile: true, scale: 1.5 }, ids: ['halle', 'kneipe', 'edart', 'werkbank'] }
};

const browser = await openBrowser();
/** Macht aus HTML ein PNG ohne Durchsicht. */
const compose = async (width, height, html, file) => {
  const page = await browser.page({ width, height });
  await page.eval(`(async () => { document.body.style.margin = 0; document.body.innerHTML = ${JSON.stringify(html)}; await Promise.all([...document.images].map((image) => image.decode())); })()`);
  await sleep(200);
  const { data } = await page.call('Page.captureScreenshot', { format: 'png' });
  writeFileSync(new URL(file, OUT), Buffer.from(data, 'base64'));
  await page.close();
};

const known = async (page) => {
  await page.eval(`(async () => {
    document.head.insertAdjacentHTML('beforeend', '<style>[class*=debug]{display:none!important}:focus{outline:none!important}</style>');
    const { rpgOf } = await import('/src/game/rpg/player.ts');
    dartStrike.store.update((save) => {
      save.tutorialVersion = 2;
      save.owner.name = 'Mara';
      save.wallet.coins = 1420;
      save.stats.darts = 900;
      save.settings.fullscreen = false;
      save.settings.caller = { on: false, voice: 'arena', when: 'big', gain: 1 };
      save.owner.assist = 'locker';
      save.rpg = { ...rpgOf(save), xp: 2600 };
      save.tips = ['werkbank', 'training', 'automat', 'sterne', 'league', 'puls', 'knauf', 'laden'];
      save.career = { ...save.career, tier: 'stadt', cupsWon: 1, beaten: { heinz: 2, mia: 1, kalle: 1, bruno: 1, selma: 1, rex: 1 } };
    });
    dartStrike.settleAwards(); dartStrike.applySave(); dartStrike.honours.length = 0; dartStrike.ui.router.home();
  })()`);
  await clear(page);
};
const clear = async (page) => {
  await sleep(400);
  await page.eval(`dartStrike.honours.length = 0; document.querySelectorAll('dialog[open]').forEach((dialog) => dialog.close()); 0`);
  await sleep(300);
};
const go = (id, wait = 1500) => async (page) => {
  await page.eval(`dartStrike.ui.router.go('${id}'); 0`);
  await sleep(wait);
  await clear(page);
};
const walk = (site) => async (page) => {
  await go('bar', 4500)(page);
  if (site !== 'kneipe') await page.eval(`dartStrike.travel('${site}'); 0`);
  await sleep(5000);
  await clear(page);
  await sleep(1200);
};
/** So lange schließt sich der Ring. */
const HOLD_MS = 1000;
/** Startet ein Match, wartet auf den eigenen Wurf und wirft mit echten Berührungen, bis `darts` stecken. */
const play = (format, rival, darts) => async (page) => {
  await page.eval(`(async () => {
    const { humanSeat, botSeat } = await import('/src/game/flow/matchSetup.ts');
    const { namesText } = await import('/src/ui/texts/names.ts').catch(() => ({ namesText: null }));
    dartStrike.play({ format: ${format}, seats: [humanSeat('Mara', 'owner'), botSeat(dartStrike.nameOf?.('${rival}') ?? '${rival[0].toUpperCase() + rival.slice(1)}', '${rival}')] });
  })()`);
  const aiming = async () => {
    for (let i = 0; i < 80; i += 1) {
      if ((await page.eval('dartStrike.match?.phase')) === 'aiming') return;
      await page.eval(`document.querySelector('.skip:not([hidden])')?.click(); 0`);
      await sleep(250);
    }
  };
  await sleep(2500);
  await aiming();
  await sleep(1200);
  // Drei Versuche: Das Bild soll Treffer zeigen, geworfen wird aber wirklich.
  for (let i = 0; i < darts; i += 1) {
    await aiming();
    await sleep(500);
    await page.eval(`(async () => { const { STEEL } = await import('/src/game/rules/board.ts'); dartStrike.input.machine.setAim(STEEL.aimPoint('T20')); })()`);
    await sleep(150);
    await page.eval(`window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true })); setTimeout(() => window.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', code: 'Space', bubbles: true })), HOLD); 0`.replace('HOLD', String(HOLD_MS)));
    await sleep(3600);
  }
  await sleep(600);
};
const ACTS = {
  wurf: play(`{ mode: 'x01', start: 301, out: 'double', legsToWin: 1 }`, 'heinz', 2),
  kneipe: walk('kneipe'),
  karriere: go('career'),
  halle: walk('halle'),
  edart: async (page) => {
    await play(`{ mode: 'x01', start: 501, out: 'double', board: 'soft', legsToWin: 1 }`, 'lotte', 2)(page);
    await sleep(800);
  },
  spielhalle: walk('spielhalle'),
  werkbank: go('workshop', 2500),
  figur: go('avatar', 2500)
};

try {
  if (lang === 'titel') {
    mkdirSync(OUT, { recursive: true });
    await compose(512, 512, `<div style="width:512px;height:512px;background:url(${inline('public/icons/maskable-512.png', 'png')}) center/134%"></div>`, 'symbol.png');
    // Nur die Kneipe mit Gästen, ohne Knöpfe und Schilder.
    const page = await browser.page({ width: 1024, height: 500, scale: 1 });
    await page.goto(`http://localhost:${port}/?debug&lang=en`, 3500);
    await known(page);
    await walk('kneipe')(page);
    await sleep(3000);
    await page.eval(`(() => { const big = [...document.querySelectorAll('canvas')].sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0]; big.dataset.scene = '1'; document.head.insertAdjacentHTML('beforeend', '<style>body *{visibility:hidden!important}canvas[data-scene]{visibility:visible!important}</style>'); })()`);
    await sleep(700);
    const { data } = await page.call('Page.captureScreenshot', { format: 'png' });
    await page.close();
    await compose(1024, 500, `<div style="position:relative;width:1024px;height:500px;overflow:hidden;background:url(data:image/png;base64,${data})"><div style="position:absolute;inset:0;background:linear-gradient(90deg,#120a05f6 0%,#120a05d8 34%,#120a0500 60%)"></div><img src="${inline('public/assets/ui/logo.webp', 'webp')}" style="position:absolute;left:40px;top:50%;translate:0 -50%;height:470px;filter:drop-shadow(0 8px 18px #000b)"></div>`, 'titelbild.png');
    console.log('symbol.png, titelbild.png');
  } else {
    for (const [device, { size, ids }] of Object.entries(DEVICES)) {
      if (only && only !== device) continue;
      mkdirSync(new URL(`${lang}/${device}/`, OUT), { recursive: true });
      mkdirSync(new URL('klein/', OUT), { recursive: true });
      for (const [i, id] of ids.entries()) {
        if (wanted.length && !wanted.includes(id)) continue;
        const page = await browser.page(size);
        await page.goto(`http://localhost:${port}/?debug&lang=${lang}`, 3500);
        await known(page);
        await ACTS[id](page);
        await sleep(700);
        const { data } = await page.call('Page.captureScreenshot', { format: 'png' });
        const errors = page.errors;
        await page.close();
        const file = `${lang}/${device}/${i + 1}-${id}.png`;
        if (device === 'handy') {
          const title = texts[lang].find(([name]) => name === id)[1];
          // Der Titel bleibt unter einem Fünftel des Bildes, mehr erlaubt Google nicht.
          const html = `<div style="position:relative;width:1080px;height:1920px;overflow:hidden;background:#123424 radial-gradient(circle at 50% 0,#2a6a4d,#0d2618 75%)"><div style="display:grid;place-items:center;height:318px;padding:0 60px;box-sizing:border-box;font:700 82px/1.04 Bahnschrift,'Arial Narrow',sans-serif;color:#ffe6ac;text-align:center;text-wrap:balance;text-shadow:0 4px 10px #0009">${title}</div><img src="data:image/png;base64,${data}" style="position:absolute;left:87px;top:318px;width:878px;border:14px solid #4a2a16;border-bottom:0;border-radius:46px 46px 0 0;box-shadow:0 0 0 4px #d49a3c,0 20px 60px #000c"></div>`;
          await compose(1080, 1920, html, file);
          if (lang === 'de') {
            const small = await browser.page({ width: 270, height: 480 });
            const src = `data:image/png;base64,${readFileSync(new URL(file, OUT)).toString('base64')}`;
            await small.eval(`(async () => { document.body.style.margin = 0; document.body.innerHTML = '<img src="${src}" width="270">'; await document.images[0].decode(); })()`);
            const shot = await small.call('Page.captureScreenshot', { format: 'webp', quality: 80 });
            writeFileSync(new URL(`klein/${i + 1}-${id}.webp`, OUT), Buffer.from(shot.data, 'base64'));
            await small.close();
          }
        } else writeFileSync(new URL(file, OUT), Buffer.from(data, 'base64'));
        console.log(file, errors.length ? errors : '');
      }
    }
  }
} finally {
  await browser.close();
}
process.exit(0);
