// Schreibt docs/playstore/datenschutz.html aus den Texten des Spiels, zum Einfügen in eine öffentliche Seite.
// node tools/playstore/datenschutz.mjs
import { writeFileSync } from 'node:fs';
import { privacyDe } from '../../src/ui/texts/privacy.de.ts';
import { privacyEn } from '../../src/ui/texts/privacy.en.ts';

const safe = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
const page = (t, lang, intro, who) =>
  `<section lang="${lang}"><h1>Dart Strike: ${t.title}</h1><p><strong>${safe(t.short)}</strong> ${intro}</p>${[...t.parts].map(([title, text]) => `<h2>${safe(title)}</h2><p>${safe(text)}</p>`).join('')}${who}<p>${t.asOf}</p></section>`;
const html = `<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Dart Strike: Datenschutz und Privacy</title>
<style>body{max-width:44rem;margin:0 auto;padding:1.5rem;font:17px/1.6 system-ui,sans-serif;color:#222}h1{font-size:1.7rem}h2{margin:1.4rem 0 .2rem;font-size:1.15rem}p{margin:0 0 .6rem}section+section{margin-top:3rem;padding-top:1rem;border-top:1px solid #ccc}</style></head><body>
${page(privacyDe, 'de', 'Diese Erklärung gilt für die Android-App „Dart Strike: Pub Legends“ (com.dartstrike.publegends).', '<h2>Verantwortlich</h2><p>[Dein Name]<br>E-Mail: [deine E-Mail-Adresse für das Spiel]</p>')}
${page(privacyEn, 'en', 'This policy covers the Android app ‘Dart Strike: Pub Legends’ (com.dartstrike.publegends).', '<h2>Contact</h2><p>[Your name]<br>Email: [your email address for the game]</p>')}
</body></html>
`;
writeFileSync(new URL('../../docs/playstore/datenschutz.html', import.meta.url), html);
console.log('docs/playstore/datenschutz.html');
