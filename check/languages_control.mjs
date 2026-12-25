// The amounts that failed in Kannada, tried in every language. Spends credits.
// SARVAM_API_KEY=... node check/languages_control.mjs
import { writeFile } from 'node:fs/promises';
import { createClient } from './sarvam.js';
import { numbersIn } from './numbers.js';
import { LANGUAGES } from './pipeline.js';

const AMOUNTS = [120, 150, 250, 750];
const key = process.env.SARVAM_API_KEY;
if (!key) {
  console.error('Set SARVAM_API_KEY. Nothing was sent.');
  process.exit(2);
}
const client = createClient({ key });

let rows = [];
for (const code of Object.keys(LANGUAGES)) {
  for (const amount of AMOUNTS) {
    const script = await client.translate(`Entry ticket price is ${amount} rupees.`, code);
    const heard = await client.transcribe(await client.speak(script, code), code);
    const digits = numbersIn(heard);
    const numbers = digits.length ? digits : await client.readNumbers(heard);
    const correct = numbers?.join() === String(amount);
    rows = [...rows, { code, amount, script, heard, numbers, correct }];
    console.log(code, amount, correct ? 'OK' : 'WRONG', JSON.stringify(numbers));
  }
}
await writeFile(new URL('languages.json', import.meta.url), `${JSON.stringify(rows, null, 1)}\n`);
