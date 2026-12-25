// Is the number missing from the audio? Compare speech length with no recognizer involved.
// SARVAM_API_KEY=... node check/duration_control.mjs   (spends credits)
import { writeFile } from 'node:fs/promises';
import { createClient } from './sarvam.js';
import { speechSeconds } from './wav.js';

const TAKES = 5;
const key = process.env.SARVAM_API_KEY;
if (!key) {
  console.error('Set SARVAM_API_KEY. Nothing was sent.');
  process.exit(2);
}
const client = createClient({ key });
const sentence = amount => `ಪ್ರವೇಶ ಟಿಕೆಟ್ ದರವು ${amount} ರೂಪಾಯಿ ಆಗಿದೆ.`;
// `hundred` is the amount with its last two digits removed. 125 is a control that reads correctly.
const CASES = [
  { amount: 150, hundred: '100', words: 'ನೂರೈವತ್ತು' },
  { amount: 250, hundred: '200', words: 'ಇನ್ನೂರೈವತ್ತು' },
  { amount: 750, hundred: '700', words: 'ಏಳುನೂರೈವತ್ತು' },
  { amount: 125, hundred: '100', words: 'ನೂರಿಪ್ಪತ್ತೈದು' },
];

let rows = [];
for (const { amount, hundred, words } of CASES) {
  for (const [form, spoken] of [['hundred only', hundred], ['digits', String(amount)], ['words', words]]) {
    for (let take = 1; take <= TAKES; take += 1) {
      const audio = await client.speak(sentence(spoken), 'kn-IN');
      const seconds = speechSeconds(Buffer.from(await audio.arrayBuffer()));
      const heard = await client.transcribe(audio, 'kn-IN');
      rows = [...rows, { amount, form, take, script: sentence(spoken), seconds: Number(seconds.toFixed(2)), heard }];
    }
    const mean = rows.slice(-TAKES).reduce((sum, row) => sum + row.seconds, 0) / TAKES;
    console.log(amount, form, mean.toFixed(2), 's');
  }
}
await writeFile(new URL('kannada-duration.json', import.meta.url), `${JSON.stringify(rows, null, 1)}\n`);
