import { invoiceReasons, isInvoice } from './safeguards.js';
import { criticalReasons } from './critical.js';
import { numbersIn, sameNumbers, hasScaleWord, plantWrongNumber, judge } from './numbers.js';
import { createReader } from './reader.js';
import {amountScript, currencyReasons} from './amount.js';

const MAX_CHARS = 200;

export const LANGUAGES = Object.freeze({
  'hi-IN': 'Hindi', 'te-IN': 'Telugu', 'ta-IN': 'Tamil', 'kn-IN': 'Kannada', 'ml-IN': 'Malayalam',
  'bn-IN': 'Bengali', 'mr-IN': 'Marathi', 'gu-IN': 'Gujarati', 'pa-IN': 'Punjabi', 'od-IN': 'Odia',
});

function validate(announcement, code) {
  if (!Object.hasOwn(LANGUAGES, code)) throw new Error('Choose a supported language.');
  const text = announcement.trim().replace(/\b(?:the )?fifteenth of (June|July)\b/gi, '15 $1');
  if (text.length > MAX_CHARS) throw new Error(`Keep the announcement under ${MAX_CHARS} characters.`);
  const expected = numbersIn(text);
  if (!expected.length) throw new Error('Include at least one number, written in digits.');
  if (hasScaleWord(text)) throw new Error('Write large numbers in full, such as 100000 instead of 1 lakh.');
  return { text, expected };
}

async function readAll(read, entries) {
  return Promise.all(entries.map(async ([label, text]) => ({ label, text, numbers: await read(text) })));
}

async function synthesize({ client, text, code, plant, onStep }) {
  onStep('Translating');
  const translation = await client.translate(text, code);
  const spoken = plant ? await client.translate(plantWrongNumber(text), code) : amountScript(text,translation,code);
  onStep('Generating speech with Bulbul');
  return { translation, audio: await client.speak(spoken, code), preventive: !plant && spoken!==translation ? spoken : null };
}

// Every clip, first attempt or repair, goes through the same independent check.
async function listen({ client, text, expected, code, translation, audio, onStep }) {
  onStep('Listening with Saaras and Dictate');
  const [saaras, dictated] = await Promise.all([client.transcribe(audio, code), client.dictate(audio, code)]);
  onStep('Comparing numbers and meaning');
  const [readings, meaning] = await Promise.all([
    readAll(createReader(client, expected.length), [
      ...(translation === null ? [] : [['Translation', translation]]),
      ['Saaras', saaras], ['Dictate raw', dictated.raw], ['Dictate finished', dictated.finished],
    ]),
    client.sameMeaning(text, saaras),
  ]);
  const scripted = readings.find(reading => reading.label === 'Translation')?.numbers;
  // Uploaded invoices lack a translation. Only use spoken order if every label was verified.
  const invoiceIssues = invoiceReasons(text, code, readings);
  const reference = translation === null && isInvoice(text) && !invoiceIssues.length
    ? readings[0].numbers : scripted;
  const order = reference && sameNumbers(reference, expected) ? reference : expected;
  const verdict = judge({ expected, order, readings, degraded: dictated.degraded, meaning });
  verdict.reasons.push(...currencyReasons(text,code,readings), ...criticalReasons(text,readings), ...invoiceIssues);
  verdict.pass = !verdict.reasons.length;
  return { expected, order, readings, meaning, verdict, audio };
}

// Speech models can misread digits. Say them as words, then require the same evidence again.
async function repair(context, held) {
  const { client, code, translation, onStep } = context;
  onStep('Held. Rewriting numbers as words');
  const script = await client.spellNumbers(translation);
  if (!script) return held;
  // If the translation itself garbled a number, check the script that is actually spoken instead.
  const written = held.readings.find(reading => reading.label === 'Translation')?.numbers;
  const sound = written && sameNumbers(written, context.expected);
  const result = await listen({
    ...context, translation: sound ? translation : script, audio: await client.speak(script, code),
  });
  return result.verdict.pass ? { ...result, script, firstReasons: held.verdict.reasons } : held;
}

export async function runCheck({ client, announcement, code, plant = false, audio = null, onStep = () => {} }) {
  const { text, expected } = validate(announcement, code);
  const made = audio ? { translation: null, audio } : await synthesize({ client, text, code, plant, onStep });
  const context = { client, text, expected, code, onStep, translation: made.translation };
  const result = await listen({ ...context, audio: made.audio });
  if (made.preventive) return {...result, preventive:made.preventive};
  // A planted fault must stay visible, and an uploaded recording cannot be spoken again.
  return result.verdict.pass || plant || audio || /\b(code|otp|pin)\b/i.test(text) ? result : repair(context, result);
}

// Replays stored measurements. A swap keeps the intended translation and uses the other clip's speech.
const STORED = [['Translation', 'translation'], ['Saaras', 'saaras'], ['Dictate raw', 'raw'], ['Dictate finished', 'finished']];

// Replays stored measurements. A swap keeps the intended translation and uses the other clip's speech.
export function replayCheck(rows, code, swap, target = 15) {
  const sameLanguage = rows.filter(row => `${row.code}-IN` === code);
  const intended = sameLanguage.find(row => row.target === target);
  const heard = swap ? sameLanguage.find(row => row.target !== target) : intended;
  if (!intended || !heard) throw new Error('No recorded run for that language.');
  const readings = STORED.map(([label, id]) => {
    const row = id === 'translation' ? intended : heard;
    return { label, text: row.texts[id], numbers: row.values[id] === null ? null : [row.values[id]] };
  });
  const expected = [intended.target];
  const verdict = judge({ expected, readings, degraded: heard.degraded });
  return { expected, readings, verdict, audio: null, source: intended.source };
}
