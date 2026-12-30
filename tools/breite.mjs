// Sucht auf jeder Seite und in jedem Reiter nach Inhalt, der seitlich herausragt.
// Dev-Server starten, dann: node tools/breite.mjs [Port] [Sprache]
import { openBrowser, sleep } from './browser.mjs';

const [port = '4184', lang = 'de'] = process.argv.slice(2);
const SCREENS = ['home', 'opponents', 'modes', 'workshop', 'avatar', 'career', 'stats', 'settings', 'help', 'credits', 'league', 'profile', 'training', 'album', 'shop'];
const SIZES = [[320, 568], [360, 740], [390, 844], [844, 390], [768, 1024], [1024, 768], [800, 1280]];

/** Alles Sichtbare, das über die Seite ragt, ohne in einem rollbaren Streifen zu liegen. */
const FIND = `(() => {
  const root = [...document.querySelectorAll('.screen')].find((el) => el.offsetParent !== null || el.getClientRects().length);
  if (!root) return ['keine Seite'];
  const edge = document.documentElement.clientWidth;
  const rolls = (el) => { for (let at = el.parentElement; at && at !== root.parentElement; at = at.parentElement) { const { overflowX } = getComputedStyle(at); if (/auto|scroll|hidden|clip/.test(overflowX) && at.getBoundingClientRect().right <= edge + 1 && !at.matches('.screen__body, .screen')) return true; } return false; };
  const out = [];
  const body = root.querySelector('.screen__body');
  if (body && body.scrollWidth > body.clientWidth + 1) out.push('Seite rollt seitlich ' + body.scrollWidth + '>' + body.clientWidth);
  for (const el of root.querySelectorAll('button, h1, h2, h3, p, table, svg, canvas, li, .step, [role=tablist], input, select')) {
    if (el.matches('input') && getComputedStyle(el).opacity === '0') continue;
    const box = el.getBoundingClientRect();
    if (!box.width || !box.height || getComputedStyle(el).visibility === 'hidden') continue;
    if ((box.right > edge + 1 || box.left < -1) && !rolls(el)) out.push(el.tagName + '.' + (el.getAttribute('class') ?? '') + ' ' + Math.round(box.left) + '–' + Math.round(box.right) + ' ' + el.textContent.slice(0, 24));
    if (el.tagName === 'BUTTON' && el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow === 'visible') out.push('Text zu lang: ' + el.textContent.slice(0, 40) + ' ' + el.scrollWidth + '>' + el.clientWidth);
  }
  return [...new Set(out)].slice(0, 6);
})()`;

let bad = 0;
const check = async ([width, height]) => {
  const browser = await openBrowser();
  const page = await browser.page({ width, height, mobile: true });
  await page.goto(`http://localhost:${port}/?debug&lang=${lang}`, 3000);
  await page.eval(`dartStrike.store.update((save) => { save.tutorialVersion = 2; save.wallet.coins = 1234; save.owner.name = 'Maximiliane'; save.career = { ...save.career, tier: 'stadt', cupsWon: 1, beaten: { heinz: 2, mia: 1, kalle: 1, bruno: 1, selma: 1, rex: 1 } }; }); dartStrike.applySave()`);
  for (const id of SCREENS) {
    await page.eval(`dartStrike.ui.router.go('${id}')`);
    await sleep(350);
    const tabs = await page.eval(`document.querySelectorAll('.screen--${id} [role=tab]').length`);
    for (let tab = 0; tab < Math.max(1, tabs); tab += 1) {
      if (tabs) await page.eval(`document.querySelectorAll('.screen--${id} [role=tab]')[${tab}]?.click()`);
      await sleep(180);
      const found = await page.eval(FIND);
      if (found.length) { bad += 1; console.log(`${width}×${height} ${id}${tabs ? ` Reiter ${tab + 1}` : ''}:`, found.join(' | ')); }
    }
  }
  if (page.errors.length) { bad += 1; console.log(`${width}×${height}`, page.errors); }
  await browser.close();
};
await Promise.all(SIZES.map(check));
console.log(bad ? `${bad} Stellen` : 'Nichts ragt heraus.');
process.exit(bad ? 1 : 0);
