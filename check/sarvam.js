// Minimal browser client for the Sarvam APIs used by the checker.
import { numbersIn } from './numbers.js';
const BASE = 'https://api.sarvam.ai/';
const TIMEOUT_MS = 120000;
const PUBLIC_TTS_MODEL = 'bulbul:v4-flash';
// A voice that other TTS models accept too.
const SHARED_VOICE = 'shubh_hi_ads';
const SAMPLE_RATE = 16000;
const READER_PROMPT = 'List every number stated in this sentence, in any Indian language or English. '
  + 'Convert number words to digits. Reply with only a JSON array of numbers, such as [15]. '
  + 'A compound amount such as one lakh fifty thousand is one number, [150000]. '
  + 'Reply [] if no number is stated. Never infer a number.';

const SPELL_PROMPT = 'Rewrite the sentence with every number written out in words, in the same language and script. '
  + 'Change nothing else. Reply with only the sentence.';
const MAX_SPOKEN_CHARS = 400;

const STATUS_MESSAGES = {
  401: 'Your Sarvam key was rejected.',
  403: 'Your Sarvam key was rejected.',
  402: 'This Sarvam account has no credits left.',
  429: 'Too many requests. Wait a minute and try again.',
};

export const SPEAKERS = Object.freeze({
  'hi-IN': 'shubh_hi_ecomm', 'te-IN': 'kavitha_te_conversation', 'ta-IN': 'nila_ta_customer',
  'kn-IN': 'darshan_kn_customer', 'ml-IN': 'sreejith_ml_customer', 'bn-IN': 'roopa_bn_conversational',
  'mr-IN': 'ishita_mr_conversational', 'gu-IN': 'pooja_gu_customer', 'pa-IN': 'anand_pa_customer',
  'od-IN': 'manas_or_customer',
});

const MEANING_QUESTION = 'Does "heard", possibly in an Indian language, state the same fact as "announcement", '
  + 'about the same things?';

function field(value, type, endpoint) {
  if (typeof value !== type) throw new Error(`Sarvam returned an unexpected response from ${endpoint}.`);
  return value;
}

function parseNumberList(content) {
  try {
    const list = JSON.parse(String(content).trim());
    return Array.isArray(list) && list.every(Number.isFinite) ? list : null;
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
}

function audioForm(blob, fields) {
  const form = new FormData();
  form.append('file', blob, blob.name ?? 'clip.wav');
  Object.entries(fields).forEach(([name, value]) => form.append(name, value));
  return form;
}

export function createClient({ key, model = '', delivery = '', fetch = globalThis.fetch.bind(globalThis) }) {
  async function post(endpoint, body) {
    const isForm = body instanceof FormData;
    const headers = { 'api-subscription-key': key, ...(isForm ? {} : { 'Content-Type': 'application/json' }) };
    let response;
    try {
      response = await fetch(BASE + endpoint, {
        method: 'POST', headers, body: isForm ? body : JSON.stringify(body),
        redirect: 'error', signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (error) {
      console.error(endpoint, error.name, error.message);
      throw new Error('Could not reach Sarvam. Check your connection and try again.', { cause: error });
    }
    if (!response.ok) {
      console.error(endpoint, 'HTTP', response.status);
      const failure = new Error(STATUS_MESSAGES[response.status] ?? `Sarvam ${endpoint} failed (HTTP ${response.status}).`);
      // A rejected key or empty balance will fail every later request too.
      throw Object.assign(failure, { fatal: [401, 402, 403].includes(response.status) });
    }
    return response.json();
  }

  return Object.freeze({
    async translate(text, language) {
      const data = await post('translate', {
        input: text, source_language_code: 'en-IN', target_language_code: language, model: 'sarvam-translate:v1',
      });
      return field(data.translated_text, 'string', 'translate');
    },
    async speak(text, language) {
      const data = await post('text-to-speech', {
        // Delivery tags only work on a model chosen by the user.
        text: model && delivery ? `<${delivery}>${text}` : text,
        language_code: language, model: model || PUBLIC_TTS_MODEL,
        speaker: model ? SHARED_VOICE : SPEAKERS[language],
        speech_sample_rate: SAMPLE_RATE, output_audio_codec: 'wav',
      });
      const binary = atob(field(data.audios?.[0], 'string', 'text-to-speech'));
      return new Blob([Uint8Array.from(binary, char => char.charCodeAt(0))], { type: 'audio/wav' });
    },
    async transcribe(blob, language) {
      const data = await post('speech-to-text',
        audioForm(blob, { language_code: language, model: 'saaras:v4', mode: 'transcribe' }));
      return field(data.transcript, 'string', 'speech-to-text');
    },
    async dictate(blob, language) {
      // Dictate spells Odia or-IN; the other endpoints use od-IN.
      const code = language === 'od-IN' ? 'or-IN' : language;
      const data = await post('v2/dictate', audioForm(blob, { language_code: code }));
      return {
        raw: field(data.transcript, 'string', 'dictate'),
        finished: field(data.text, 'string', 'dictate'),
        degraded: Boolean(data.degraded),
      };
    },
    async sameMeaning(announcement, heard) {
      const data = await post('v2/systemone', {
        model: 'sarvam-prism', state: { announcement, heard },
        questions: { same: { type: 'noul', instructions: MEANING_QUESTION } },
      });
      return field(data.answers?.same?.noul, 'number', 'systemone');
    },
    async spellNumbers(text) {
      const data = await post('v1/chat/completions', {
        model: 'sarvam-105b', temperature: 0, reasoning_effort: null, max_tokens: 300,
        messages: [{ role: 'system', content: SPELL_PROMPT }, { role: 'user', content: text }],
      });
      const words = String(data.choices?.[0]?.message?.content ?? '').trim();
      return words && words.length <= MAX_SPOKEN_CHARS && !numbersIn(words).length ? words : null;
    },
    async readNumbers(text) {
      const data = await post('v1/chat/completions', {
        model: 'sarvam-105b', temperature: 0, reasoning_effort: null, max_tokens: 64,
        messages: [{ role: 'system', content: READER_PROMPT }, { role: 'user', content: text }],
      });
      return parseNumberList(data.choices?.[0]?.message?.content);
    },
  });
}
