// Does Sarvam Translate keep Indian digit grouping intact? Spends credits.
// SARVAM_API_KEY=... node check/lakh_control.mjs
import { writeFile } from 'node:fs/promises';
import { createClient } from './sarvam.js';
import { numbersIn, sameNumbers } from './numbers.js';
import { LANGUAGES } from './pipeline.js';

const AMOUNTS = ['1,50,000', '2,50,000', '12,00,000', '75,000'];
const key = process.env.SARVAM_API_KEY;
if (!key) {
  console.error('Set SARVAM_API_KEY. Nothing was sent.');
  process.exit(2);
}
const client = createClient({ key });

let rows = [];
for (const code of Object.keys(LANGUAGES)) {
  for (const amount of AMOUNTS) {
    const output = await client.translate(`The first prize is ${amount} rupees.`, code);
    const digits = numbersIn(output);
    const intact = digits.length === 0 || sameNumbers(digits, numbersIn(amount));
    rows = [...rows, { code, amount, output, intact }];
    if (!intact) console.log(code, amount, 'BROKEN', JSON.stringify(digits), output);
  }
}
console.log('broken', rows.filter(row => !row.intact).length, 'of', rows.length);
await writeFile(new URL('translate-lakh.json', import.meta.url), `${JSON.stringify(rows, null, 1)}\n`);
