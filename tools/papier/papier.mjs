// Macht aus docs/playstore/quelle/<name>.html eine Datei zum Weitergeben (alles eingebettet) und ein PDF in A4.
// {{de.name}} holt einen Text aus docs/playstore/texte.json, {{bilder}} und {{alt.de}} die Bilder und ihre Beschreibungen.
// node tools/papier/papier.mjs werbung [anleitung …]
import { readFileSync, writeFileSync } from 'node:fs';
import { openBrowser, sleep } from '../browser.mjs';

const BASE = new URL('../../docs/playstore/', import.meta.url);
const TYPES = { webp: 'webp', png: 'png', jpg: 'jpeg', svg: 'svg+xml' };
const texts = JSON.parse(readFileSync(new URL('texte.json', BASE), 'utf8'));
const safe = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
const list = (lang) => `<ol class="small">${texts.bilder[lang].map(([, , alt]) => `<li>${safe(alt)}</li>`).join('')}</ol>`;
const fill = (key) => {
  if (key === 'bilder') return texts.bilder.de.map(([id, title], i) => `<img src="../bilder/klein/${i + 1}-${id}.webp" alt="${safe(title)}">`).join('');
  const [first, second] = key.split('.');
  if (first === 'alt') return list(second);
  const text = texts[first]?.[second];
  if (!text) throw new Error(`Kein Text für {{${key}}}`);
  return safe(text);
};
const style = readFileSync(new URL('stil.css', import.meta.url), 'utf8');

for (const name of process.argv.slice(2)) {
  const source = new URL(`quelle/${name}.html`, BASE);
  const html = readFileSync(source, 'utf8')
    .replace(/\{\{([\w.]+)\}\}/g, (_, key) => fill(key))
    .replace('<!--stil-->', () => `<style>\n${style}</style>`)
    .replace(/src="([^":]+\.(webp|png|jpg|svg))"/g, (_, path, type) => `src="data:image/${TYPES[type]};base64,${readFileSync(new URL(path, source)).toString('base64')}"`);
  const out = new URL(`${name}.html`, BASE);
  writeFileSync(out, html);
  const browser = await openBrowser();
  try {
    const page = await browser.page({ width: 900, height: 1200 });
    await page.goto(out.href, 800);
    await sleep(500);
    const { data } = await page.call('Page.printToPDF', { printBackground: true, preferCSSPageSize: true, displayHeaderFooter: false });
    writeFileSync(new URL(`${name}.pdf`, BASE), Buffer.from(data, 'base64'));
    console.log(name, Math.round(html.length / 1024), 'KB HTML,', Math.round(data.length * 0.75 / 1024), 'KB PDF', page.errors);
  } finally {
    await browser.close();
  }
}
process.exit(0);
