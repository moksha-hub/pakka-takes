// Speech length of a 16-bit mono WAV, with leading and trailing silence trimmed.
const FRAME_SECONDS = 0.01;
const SILENCE_RATIO = 0.03;

function findData(buffer) {
  let offset = 12;
  while (offset + 8 <= buffer.length) {
    const id = buffer.toString('ascii', offset, offset + 4);
    const size = buffer.readUInt32LE(offset + 4);
    if (id === 'data') return buffer.subarray(offset + 8, Math.min(offset + 8 + size, buffer.length));
    offset += 8 + size + (size % 2);
  }
  throw new Error('No audio data in WAV');
}

export function speechSeconds(buffer) {
  if (buffer.toString('ascii', 0, 4) !== 'RIFF') throw new Error('Not a WAV file');
  if (buffer.readUInt16LE(22) !== 1 || buffer.readUInt16LE(34) !== 16) throw new Error('Expected 16-bit mono WAV');
  const rate = buffer.readUInt32LE(24);
  const data = findData(buffer);
  const frame = Math.round(rate * FRAME_SECONDS);
  const count = Math.floor(data.length / 2 / frame);
  const energy = Array.from({ length: count }, (_, index) => {
    let sum = 0;
    for (let i = 0; i < frame; i += 1) sum += data.readInt16LE((index * frame + i) * 2) ** 2;
    return Math.sqrt(sum / frame);
  });
  const threshold = energy.reduce((max, value) => Math.max(max, value), 0) * SILENCE_RATIO;
  const first = energy.findIndex(value => value > threshold);
  const last = energy.findLastIndex(value => value > threshold);
  return first < 0 ? 0 : (last - first + 1) * FRAME_SECONDS;
}
