// Real API evaluation: every language, each announcement clean and with a planted wrong number.
// SARVAM_API_KEY=... node check/evaluate.js <announcement index 0-3>   (spends credits)
import { readFile, writeFile } from 'node:fs/promises';
import { createClient } from './sarvam.js';
import { runCheck, LANGUAGES } from './pipeline.js';

const ANNOUNCEMENTS = [
  'Only 15 tickets are left.',
  'Entry ticket price is Rs 150.',
  'Gates close at 9 PM.',
  'The train leaves platform 4 at 5:30 PM.',
];
const OUTPUT = new URL('live.json', import.meta.url);

async function previousRows() {
  try {
    return JSON.parse(await readFile(OUTPUT, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

async function evaluate(client, announcement, code, planted) {
  const base = { announcement, code, planted };
  try {
    const result = await runCheck({ client, announcement, code, plant: planted });
    const { verdict, meaning, readings } = result;
    return { ...base, pass: verdict.pass, reasons: verdict.reasons, meaning, readings };
  } catch (error) {
    if (error.fatal) throw error;
    return { ...base, error: error.message };
  }
}

const announcement = ANNOUNCEMENTS[Number(process.argv[2])];
const key = process.env.SARVAM_API_KEY;
if (!announcement || !key) {
  console.error('Set SARVAM_API_KEY and pass an announcement index from 0 to 3. Nothing was sent.');
  process.exit(2);
}

const client = createClient({ key });
let rows = [];
for (const code of Object.keys(LANGUAGES)) {
  for (const planted of [false, true]) {
    const row = await evaluate(client, announcement, code, planted);
    rows = [...rows, row];
    console.log(code, planted ? 'planted' : 'clean', row.error ?? (row.pass ? 'PASS' : `HOLD ${row.reasons.join('; ')}`));
  }
}
const kept = (await previousRows()).filter(row => row.announcement !== announcement);
await writeFile(OUTPUT, `${JSON.stringify([...kept, ...rows], null, 1)}\n`);
