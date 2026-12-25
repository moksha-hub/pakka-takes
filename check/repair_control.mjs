// The held Kannada amounts run through the full check with automatic repair. Spends credits.
// SARVAM_API_KEY=... node check/repair_control.mjs
import { writeFile } from 'node:fs/promises';
import { createClient } from './sarvam.js';
import { runCheck } from './pipeline.js';

const AMOUNTS = [120, 150, 250, 350, 450, 750];
const key = process.env.SARVAM_API_KEY;
if (!key) {
  console.error('Set SARVAM_API_KEY. Nothing was sent.');
  process.exit(2);
}
const client = createClient({ key });

let rows = [];
for (const amount of AMOUNTS) {
  const announcement = `Entry ticket price is ${amount} rupees.`;
  const { verdict, firstReasons, script, readings } = await runCheck({ client, announcement, code: 'kn-IN' });
  const repaired = Boolean(firstReasons);
  rows = [...rows, { amount, pass: verdict.pass, repaired, firstReasons, script, reasons: verdict.reasons, readings }];
  console.log(amount, verdict.pass ? 'PASS' : 'HOLD', repaired ? 'after repair' : '', verdict.reasons.join('; '));
}
await writeFile(new URL('kannada-repair.json', import.meta.url), `${JSON.stringify(rows, null, 1)}\n`);
