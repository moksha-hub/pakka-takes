// Paired stress test: the public TTS model against Sarvam's latest one. Spends credits.
// SARVAM_API_KEY=... TTS_MODEL=... node check/stress.mjs
// Re-running skips finished clips. Audio and the working log stay in private/.
import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createClient } from './sarvam.js';
import { LANGUAGES } from './pipeline.js';
import { buildPlan } from './plan.js';
import { score } from './score.js';
import { speechSeconds } from './wav.js';

const VOICE = 'shubh_hi_ads';
const WORKERS = 4;
const RETRIES = 4;
const FOLDER = new URL('../private/stress/', import.meta.url);
const LOG = new URL('rows.jsonl', FOLDER);

const key = process.env.SARVAM_API_KEY;
const MODELS = { flash: 'bulbul:v4-flash', latest: process.env.TTS_MODEL };
if (!key || !MODELS.latest) {
  console.error('Set SARVAM_API_KEY and TTS_MODEL. Nothing was sent.');
  process.exit(2);
}
const client = createClient({ key });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function retry(task) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await task();
    } catch (error) {
      const transient = /Too many|Could not reach|HTTP (429|500|502|503|504)/.test(error.message);
      if (!transient || attempt >= RETRIES) throw error;
      await sleep(5000 * attempt);
    }
  }
}

async function speak(text, { code, model, pace = 1, rate = 16000 }) {
  const response = await fetch('https://api.sarvam.ai/text-to-speech', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(120000),
    headers: { 'api-subscription-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text, language_code: code, model: MODELS[model], speaker: VOICE, pace,
      speech_sample_rate: rate, output_audio_codec: 'wav',
    }),
  });
  if (!response.ok) throw new Error(`text-to-speech HTTP ${response.status}`);
  return Buffer.from((await response.json()).audios[0], 'base64');
}

const translations = new Map();
function translate(announcement, code) {
  const id = `${code}|${announcement}`;
  if (!translations.has(id)) translations.set(id, retry(() => client.translate(announcement, code)));
  return translations.get(id);
}

async function attempt(job, script, translation, name) {
  const wav = await retry(() => speak(`${job.tag}${script}`, job));
  await writeFile(new URL(`${name}.wav`, FOLDER), wav);
  const scored = await score({ client, retry, job, translation, wav });
  return { ...scored, script, seconds: Number(speechSeconds(wav).toFixed(2)) };
}

async function run(job) {
  const translation = await translate(job.announcement, job.code);
  const first = await attempt(job, translation, translation, job.id);
  if (first.pass) return { ...job, first };
  const words = await retry(() => client.spellNumbers(translation));
  const repair = words ? await attempt(job, words, translation, `${job.id}-repair`) : null;
  return { ...job, first, repair };
}

async function finished() {
  try {
    const lines = (await readFile(LOG, 'utf8')).split('\n').filter(Boolean);
    return lines.map(line => JSON.parse(line)).filter(row => !row.error);
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

await mkdir(FOLDER, { recursive: true });
const done = new Set((await finished()).map(row => row.id));
const queue = buildPlan(Object.keys(LANGUAGES)).filter(job => !done.has(job.id));
console.log('clips to run', queue.length, 'already done', done.size);

let next = 0;
async function worker() {
  while (next < queue.length) {
    const job = queue[next];
    next += 1;
    let row;
    try {
      row = await run(job);
    } catch (error) {
      if (error.fatal) throw error;
      row = { ...job, error: error.message };
    }
    await appendFile(LOG, `${JSON.stringify(row)}\n`);
    console.log(row.id, row.error ?? (row.first.pass ? 'PASS' : row.repair?.pass ? 'REPAIRED' : 'HOLD'));
  }
}
await Promise.all(Array.from({ length: WORKERS }, worker));

const rows = (await finished()).sort((a, b) => a.id.localeCompare(b.id));
await writeFile(new URL('stress.json', import.meta.url), `${JSON.stringify(rows, null, 1)}\n`);
console.log('finished', rows.length);
