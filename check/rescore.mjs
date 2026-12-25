// Re-check the saved audio of held stress clips with the current number reader. Spends credits.
// SARVAM_API_KEY=... node check/rescore.mjs
import { readFile, writeFile } from 'node:fs/promises';
import { createClient } from './sarvam.js';
import { score } from './score.js';

const key = process.env.SARVAM_API_KEY;
if (!key) {
  console.error('Set SARVAM_API_KEY. Nothing was sent.');
  process.exit(2);
}
const client = createClient({ key });
const rows = JSON.parse(await readFile(new URL('stress.json', import.meta.url), 'utf8'));
const held = rows.filter(row => !row.first.pass && !row.repair?.pass);

let results = [];
for (const row of held) {
  for (const [stage, attempt] of [['first', row.first], ['repair', row.repair]]) {
    if (!attempt) continue;
    const name = stage === 'first' ? row.id : `${row.id}-repair`;
    const wav = await readFile(new URL(`../private/stress/${name}.wav`, import.meta.url));
    const translation = row.first.script;
    const scored = await score({ client, retry: task => task(), job: row, translation, wav });
    results = [...results, { id: row.id, stage, pass: scored.pass, reasons: scored.reasons }];
    console.log(row.id, stage, scored.pass ? 'PASS' : `HOLD ${scored.reasons.join('; ')}`);
  }
}
await writeFile(new URL('rescore.json', import.meta.url), `${JSON.stringify(results, null, 1)}\n`);
