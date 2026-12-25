// Transcribe saved Kannada clips in several Saaras modes to locate where a number is lost.
// SARVAM_API_KEY=... node check/verbatim_control.mjs   (run voice_control.mjs first; spends credits)
import { readFile, writeFile } from 'node:fs/promises';

const MODES = ['transcribe', 'verbatim', 'translit', 'translate'];
const CLIPS = [
  'darshan_kn_customer-150-1', 'darshan_kn_customer-150-2', 'chaitra_kn_conversation-150-1',
  'prajwal_kn_narration-150-1', 'shubh-150-1', 'darshan_kn_customer-250-1', 'darshan_kn_customer-50-1',
];
const key = process.env.SARVAM_API_KEY;
if (!key) {
  console.error('Set SARVAM_API_KEY. Nothing was sent.');
  process.exit(2);
}

async function hear(wav, mode) {
  const form = new FormData();
  form.append('file', new Blob([wav], { type: 'audio/wav' }), 'clip.wav');
  Object.entries({ language_code: 'kn-IN', model: 'saaras:v4', mode }).forEach(([k, v]) => form.append(k, v));
  const response = await fetch('https://api.sarvam.ai/speech-to-text', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(60000),
    headers: { 'api-subscription-key': key }, body: form,
  });
  if (!response.ok) return `HTTP ${response.status}`;
  return (await response.json()).transcript;
}

let rows = [];
for (const clip of CLIPS) {
  const wav = await readFile(new URL(`../private/kn-voices/${clip}.wav`, import.meta.url));
  for (const mode of MODES) {
    const heard = await hear(wav, mode);
    rows = [...rows, { clip, mode, heard }];
    console.log(clip, mode, '|', heard);
  }
}
await writeFile(new URL('kannada-modes.json', import.meta.url), `${JSON.stringify(rows, null, 1)}\n`);
