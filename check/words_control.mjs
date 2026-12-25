// Digits against the same amount written in Kannada words. Spends credits.
// SARVAM_API_KEY=... node check/words_control.mjs
import { writeFile } from 'node:fs/promises';
import { createClient } from './sarvam.js';
import { numbersIn } from './numbers.js';

const TAKES = 3;
const key = process.env.SARVAM_API_KEY;
if (!key) {
  console.error('Set SARVAM_API_KEY. Nothing was sent.');
  process.exit(2);
}
const client = createClient({ key });
const sentence = price => `ಪ್ರವೇಶ ಟಿಕೆಟ್ ದರವು ${price} ಆಗಿದೆ.`;
const CASES = [
  { amount: 150, form: 'digits', price: '150 ರೂಪಾಯಿ' },
  { amount: 150, form: 'words', price: 'ನೂರೈವತ್ತು ರೂಪಾಯಿ' },
  { amount: 250, form: 'digits', price: '250 ರೂಪಾಯಿ' },
  { amount: 250, form: 'words', price: 'ಇನ್ನೂರೈವತ್ತು ರೂಪಾಯಿ' },
];

let rows = [];
for (const { amount, form, price } of CASES) {
  for (let take = 1; take <= TAKES; take += 1) {
    const audio = await client.speak(sentence(price), 'kn-IN');
    const heard = await client.transcribe(audio, 'kn-IN');
    const digits = numbersIn(heard);
    const numbers = digits.length ? digits : await client.readNumbers(heard);
    const correct = numbers?.join() === String(amount);
    rows = [...rows, { amount, form, take, script: sentence(price), heard, numbers, correct }];
    console.log(amount, form, take, correct ? 'OK' : 'WRONG', JSON.stringify(numbers), heard);
  }
}
await writeFile(new URL('kannada-words.json', import.meta.url), `${JSON.stringify(rows, null, 1)}\n`);
