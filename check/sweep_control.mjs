// Which amounts survive Kannada speech as digits, with number preprocessing off and on?
// SARVAM_API_KEY=... node check/sweep_control.mjs   (spends credits)
import { writeFile } from 'node:fs/promises';
import { createClient, SPEAKERS } from './sarvam.js';
import { numbersIn } from './numbers.js';

const AMOUNTS = [100, 105, 120, 125, 150, 199, 250, 350, 450, 750, 999, 2500];
const TAKES = 2;
const key = process.env.SARVAM_API_KEY;
if (!key) {
  console.error('Set SARVAM_API_KEY. Nothing was sent.');
  process.exit(2);
}
const client = createClient({ key });

async function speak(text, preprocessing) {
  const response = await fetch('https://api.sarvam.ai/text-to-speech', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(60000),
    headers: { 'api-subscription-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text, language_code: 'kn-IN', model: 'bulbul:v4-flash', speaker: SPEAKERS['kn-IN'],
      speech_sample_rate: 16000, output_audio_codec: 'wav', enable_preprocessing: preprocessing,
    }),
  });
  if (!response.ok) throw new Error(`text-to-speech HTTP ${response.status}`);
  return new Blob([Buffer.from((await response.json()).audios[0], 'base64')], { type: 'audio/wav' });
}

let rows = [];
for (const amount of AMOUNTS) {
  for (const preprocessing of [false, true]) {
    for (let take = 1; take <= TAKES; take += 1) {
      const script = `ಪ್ರವೇಶ ಟಿಕೆಟ್ ದರವು ${amount} ರೂಪಾಯಿ ಆಗಿದೆ.`;
      const heard = await client.transcribe(await speak(script, preprocessing), 'kn-IN');
      const correct = numbersIn(heard).join() === String(amount);
      rows = [...rows, { amount, preprocessing, take, script, heard, correct }];
      console.log(amount, preprocessing ? 'on ' : 'off', take, correct ? 'OK' : 'WRONG', numbersIn(heard).join() || '-');
    }
  }
}
await writeFile(new URL('kannada-sweep.json', import.meta.url), `${JSON.stringify(rows, null, 1)}\n`);
