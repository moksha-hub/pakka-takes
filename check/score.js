// Score one clip with the checker's number rule, using Saaras and Dictate.
import { numbersIn, sameNumbers, judge } from './numbers.js';
import { createReader } from './reader.js';

export async function score({ client, retry, job, translation, wav }) {
  const expected = numbersIn(job.announcement);
  const read = createReader({ readNumbers: text => retry(() => client.readNumbers(text)) }, expected.length);
  const audio = new Blob([wav], { type: 'audio/wav' });
  const [saaras, dictated, scripted] = await Promise.all([
    retry(() => client.transcribe(audio, job.code)),
    retry(() => client.dictate(audio, job.code)),
    read(translation),
  ]);
  const translationOk = scripted !== null && sameNumbers(scripted, expected);
  const readings = await Promise.all(
    [['Saaras', saaras], ['Dictate raw', dictated.raw], ['Dictate finished', dictated.finished]]
      .map(async ([label, text]) => ({ label, text, numbers: await read(text) })));
  const verdict = judge({
    expected, order: translationOk ? scripted : expected, readings, degraded: dictated.degraded,
  });
  return { pass: verdict.pass, reasons: verdict.reasons, translationOk, readings };
}
