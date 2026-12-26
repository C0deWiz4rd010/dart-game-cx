// Sterne je Übung für einen schwachen und einen guten Spieler. Aufruf: node tools/balance/drills.mjs [runden]
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

const load = async (file) => (await runnerImport(fileURLToPath(new URL(file, import.meta.url)), { configFile: false, logLevel: 'error' })).module;
const rounds = Number(process.argv[2] ?? 1000);
const { measureDrill } = await load('./measureDrills.ts');
const { PLAYERS } = await load('./measureSets.ts');
const { SKILL_IDS } = await load('../../src/game/rpg/state.ts');
const { dartSetById } = await load('../../src/game/darts/catalogue.ts');
for (const id of SKILL_IDS) {
  for (const assist of ['locker', 'normal', 'profi']) {
    const cells = PLAYERS.map((player) => {
      const { mean, stars } = measureDrill(id, player, dartSetById('stammgast').stats, assist, rounds);
      return `${player.id} ${mean.toFixed(1).padStart(5)}  ${stars.map((share) => `${Math.round(100 * share)}%`.padStart(4)).join(' ')}`;
    });
    console.log(id.padEnd(10), assist.padEnd(7), cells.join('   |   '));
  }
}
