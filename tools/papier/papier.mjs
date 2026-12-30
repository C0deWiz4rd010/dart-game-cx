// Macht aus docs/playstore/quelle/<name>.html eine Datei zum Weitergeben (alles eingebettet) und ein PDF in A4.
// node tools/papier/papier.mjs werbung [anleitung …]
import { readFileSync, writeFileSync } from 'node:fs';
import { openBrowser, sleep } from '../browser.mjs';

const BASE = new URL('../../docs/playstore/', import.meta.url);
const TYPES = { webp: 'webp', png: 'png', jpg: 'jpeg', svg: 'svg+xml' };
const style = readFileSync(new URL('stil.css', import.meta.url), 'utf8');

for (const name of process.argv.slice(2)) {
  const source = new URL(`quelle/${name}.html`, BASE);
  const html = readFileSync(source, 'utf8')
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
