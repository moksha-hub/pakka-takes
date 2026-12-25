import test from 'node:test';
import assert from 'node:assert/strict';
import { speechSeconds } from '../wav.js';

function wav(samples, { rate = 16000, channels = 1 } = {}) {
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + samples.length * 2, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(samples.length * 2, 40);
  const body = Buffer.alloc(samples.length * 2);
  samples.forEach((sample, index) => body.writeInt16LE(sample, index * 2));
  return Buffer.concat([header, body]);
}

const silence = seconds => Array(Math.round(16000 * seconds)).fill(0);
const tone = seconds => Array.from({ length: Math.round(16000 * seconds) }, (_, i) => (i % 2 ? 8000 : -8000));

test('measures speech without the silence around it', () => {
  const seconds = speechSeconds(wav([...silence(0.5), ...tone(1.2), ...silence(0.3)]));
  assert.ok(Math.abs(seconds - 1.2) < 0.02, String(seconds));
});

test('returns zero for silence and rejects other formats', () => {
  assert.equal(speechSeconds(wav(silence(0.2))), 0);
  assert.throws(() => speechSeconds(Buffer.from('not audio at all, just text here')), /WAV/);
  assert.throws(() => speechSeconds(wav(silence(0.1), { channels: 2 })), /mono/);
});
