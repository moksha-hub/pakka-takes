// Same Kannada sentence across voices, models and numbers. Spends credits.
// SARVAM_API_KEY=... node check/voice_control.mjs
import { mkdir, writeFile } from 'node:fs/promises';
import { createClient } from './sarvam.js';
import { numbersIn } from './numbers.js';

const TAKES = 3;
const key = process.env.SARVAM_API_KEY;
if (!key) {
  console.error('Set SARVAM_API_KEY. Nothing was sent.');
  process.exit(2);
}
const client = createClient({ key });
const script = amount => `ಪ್ರವೇಶ ಟಿಕೆಟ್ ದರವು ರೂ. ${amount} ಆಗಿದೆ.`;
const CASES = [
  ...['darshan_kn_customer', 'chaitra_kn_conversation', 'prajwal_kn_narration', 'sahana_kn_customer', 'manjunath_kn_ivr']
    .map(speaker => ({ model: 'bulbul:v4-flash', speaker, amount: 150 })),
  { model: 'bulbul:v3', speaker: 'shubh', amount: 150 },
  ...[15, 50, 250, 1500].map(amount => ({ model: 'bulbul:v4-flash', speaker: 'darshan_kn_customer', amount })),
];

async function speak({ model, speaker, amount }) {
  const response = await fetch('https://api.sarvam.ai/text-to-speech', {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(60000),
    headers: { 'api-subscription-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: script(amount), language_code: 'kn-IN', model, speaker,
      speech_sample_rate: 16000, output_audio_codec: 'wav',
    }),
  });
  if (!response.ok) throw new Error(`text-to-speech HTTP ${response.status}`);
  return Buffer.from((await response.json()).audios[0], 'base64');
}

const folder = new URL('../private/kn-voices/', import.meta.url);
await mkdir(folder, { recursive: true });
let rows = [];
for (const test of CASES) {
  for (let take = 1; take <= TAKES; take += 1) {
    const wav = await speak(test);
    await writeFile(new URL(`${test.speaker}-${test.amount}-${take}.wav`, folder), wav);
    const heard = await client.transcribe(new Blob([wav], { type: 'audio/wav' }), 'kn-IN');
    const correct = numbersIn(heard).join() === String(test.amount);
    rows = [...rows, { ...test, take, script: script(test.amount), heard, correct }];
    console.log(test.model, test.speaker, test.amount, take, correct ? 'OK' : 'WRONG', heard);
  }
}
await writeFile(new URL('kannada.json', import.meta.url), `${JSON.stringify(rows, null, 1)}\n`);
