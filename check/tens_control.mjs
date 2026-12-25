// Does Kannada speech drop the tens from numbers that end in a round ten? Spends credits.
// SARVAM_API_KEY=... TTS_MODEL=... node check/tens_control.mjs
import { writeFile } from 'node:fs/promises';
import { createClient } from './sarvam.js';
import { numbersIn } from './numbers.js';
import { speechSeconds } from './wav.js';

// Ends in a round ten with a non-zero hundreds digit, against numbers that do not.
const ROUND_TENS = [110, 120, 130, 140, 150, 160, 170, 180, 190, 310, 620, 840, 1250, 2340];
const CONTROLS = [10, 50, 90, 101, 105, 111, 125, 155, 199, 300, 1005, 1500];
const key = process.env.SARVAM_API_KEY;
const MODELS = { flash: 'bulbul:v4-flash', latest: process.env.TTS_MODEL };
if (!key || !MODELS.latest) {
  console.error('Set SARVAM_API_KEY and TTS_MODEL. Nothing was sent.');
  process.exit(2);
}
const client = createClient({ key });

async function speak(text, model) {
  const response = await fetch('https://api.sarvam.ai/text-to-speech', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(120000),
    headers: { 'api-subscription-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text, language_code: 'kn-IN', model, speaker: 'shubh_hi_ads',
      speech_sample_rate: 16000, output_audio_codec: 'wav',
    }),
  });
  if (!response.ok) throw new Error(`text-to-speech HTTP ${response.status}`);
  return Buffer.from((await response.json()).audios[0], 'base64');
}

let rows = [];
for (const [label, model] of Object.entries(MODELS)) {
  for (const [group, amounts] of [['round ten', ROUND_TENS], ['control', CONTROLS]]) {
    for (const amount of amounts) {
      const wav = await speak(`ಪ್ರವೇಶ ಟಿಕೆಟ್ ದರವು ${amount} ರೂಪಾಯಿ ಆಗಿದೆ.`, model);
      const heard = await client.transcribe(new Blob([wav], { type: 'audio/wav' }), 'kn-IN');
      const correct = numbersIn(heard).join() === String(amount);
      const seconds = Number(speechSeconds(wav).toFixed(2));
      rows = [...rows, { model: label, group, amount, correct, seconds, heard }];
      console.log(label, group, amount, correct ? 'OK' : 'WRONG', numbersIn(heard).join() || '-', seconds);
    }
  }
}
await writeFile(new URL('kannada-tens.json', import.meta.url), `${JSON.stringify(rows, null, 1)}\n`);
