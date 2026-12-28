// Packt die Aufnahmen der Ansager: jede Stimme eine Datei, darin Ruf an Ruf, dazu die Tabelle für das Spiel.
// Aufruf: node tools/audio/ansager.mjs <ordner>   Darin liegen auswahl.json ({ stimme: { ruf: [wav, …] } }) und die Aufnahmen.
// Die Aufnahmen entstehen außerhalb des Projekts mit VoxCPM2, siehe docs/entscheidungen.md.
import { execFile } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const FROM = resolve(process.argv[2] ?? '');
const [RATE, KBIT] = [24000, 40];
const run = promisify(execFile);

/** Kleine Würfe nimmt er gelassener, bei 180 bebt der Saal. Angaben in LUFS. */
const loudness = (id) => {
  if (id === '180' || id === 'match') return -13;
  if (id === 'leg') return -14;
  if (id === 'ruhe' || id === 'los') return -16;
  if (id[0] === 'r') return -18;
  const n = Number(id) || 0;
  return n >= 140 ? -14 : n >= 100 ? -15.5 : n >= 60 ? -17 : -18.5;
};

/** Klingt nach Saalanlage: Mumpf raus, Sprache nach vorn, sanft verdichtet. Den Hall gibt der Raum im Spiel dazu. */
const TONE = 'highpass=f=85,equalizer=f=280:t=q:w=1:g=-2,equalizer=f=2600:t=q:w=1.1:g=3,acompressor=threshold=0.12:ratio=2.4:attack=8:release=180';
const TRIM = 'silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.05,afade=t=in:d=0.04,areverse,afade=t=in:d=0.006';

const ffmpeg = (args) => run('ffmpeg', ['-hide_banner', '-nostats', ...args], { encoding: 'buffer', maxBuffer: 1 << 26 });
const pack = async (wav, id) => {
  const shape = `aformat=channel_layouts=mono,${TRIM},${TONE}`;
  // Zweimal: erst messen, dann genau so weit anheben. Einmaliges `loudnorm` pumpt bei so kurzen Sätzen.
  const { stderr } = await ffmpeg(['-i', wav, '-af', `${shape},apad=pad_dur=1,ebur128`, '-f', 'null', '-']);
  const heard = Number(/I:\s+(-?[\d.]+) LUFS/.exec(stderr.toString().split('Summary:').pop())[1]);
  const gain = Math.max(Math.min(loudness(id) - heard, 24), -24);
  const { stdout } = await ffmpeg(['-loglevel', 'error', '-i', wav, '-af', `${shape},volume=${gain.toFixed(2)}dB,alimiter=limit=0.89:level=0`, '-ar', String(RATE), '-ac', '1', '-c:a', 'libmp3lame', '-b:a', `${KBIT}k`, '-reservoir', '0', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', '-']);
  return stdout;
};

const wanted = JSON.parse(readFileSync(join(FROM, 'auswahl.json'), 'utf8'));
const out = join(ROOT, 'public/assets/ansager');
mkdirSync(out, { recursive: true });
const voices = {};
for (const [voice, calls] of Object.entries(wanted)) {
  const jobs = Object.entries(calls).flatMap(([id, takes]) => takes.map((wav) => ({ id, wav: join(FROM, wav) })));
  const files = new Array(jobs.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(8, cpus().length) }, async () => {
    while (next < jobs.length) {
      const i = next++;
      files[i] = await pack(jobs[i].wav, jobs[i].id);
    }
  }));
  let at = 0;
  voices[voice] = {};
  jobs.forEach(({ id }, i) => {
    (voices[voice][id] ??= []).push([at, files[i].length]);
    at += files[i].length;
  });
  writeFileSync(join(out, `${voice}.mp3`), Buffer.concat(files));
  console.log(`${voice}: ${jobs.length} Rufe, ${((at * 8) / KBIT / 1000).toFixed(0)} s, ${(at / 1024).toFixed(0)} KB`);
}
writeFileSync(join(ROOT, 'src/game/audio/ansager.json'), `${JSON.stringify({ rate: RATE, kbit: KBIT, voices })}\n`);
