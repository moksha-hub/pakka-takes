import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '../sarvam.js';

function fakeFetch(body, status = 200) {
  const calls = [];
  const fetch = async (url, options) => {
    calls.push({ url, ...options });
    return { ok: status === 200, status, json: async () => body };
  };
  return { fetch, calls };
}

const clientFor = fake => createClient({ key: 'test-key', fetch: fake.fetch });

test('sends the key only as a header to api.sarvam.ai and refuses redirects', async () => {
  const fake = fakeFetch({ translated_text: 'केवल 15' });
  assert.equal(await clientFor(fake).translate('Only 15', 'hi-IN'), 'केवल 15');
  const [call] = fake.calls;
  assert.equal(call.url, 'https://api.sarvam.ai/translate');
  assert.equal(call.headers['api-subscription-key'], 'test-key');
  assert.equal(call.redirect, 'error');
  assert.equal(JSON.parse(call.body).target_language_code, 'hi-IN');
});

test('decodes speech into a WAV blob', async () => {
  const fake = fakeFetch({ audios: [btoa('RIFFdata')] });
  const blob = await clientFor(fake).speak('केवल 15', 'hi-IN');
  assert.equal(blob.type, 'audio/wav');
  assert.equal(await blob.text(), 'RIFFdata');
  assert.equal(JSON.parse(fake.calls[0].body).model, 'bulbul:v4-flash');
});

test('uses or-IN for Odia on Dictate and od-IN on Saaras', async () => {
  const dictate = fakeFetch({ transcript: 'a', text: 'b', degraded: null });
  const result = await clientFor(dictate).dictate(new Blob(['x']), 'od-IN');
  assert.deepEqual(result, { raw: 'a', finished: 'b', degraded: false });
  assert.equal(dictate.calls[0].body.get('language_code'), 'or-IN');
  const saaras = fakeFetch({ transcript: 'a' });
  await clientFor(saaras).transcribe(new Blob(['x']), 'od-IN');
  assert.equal(saaras.calls[0].body.get('language_code'), 'od-IN');
});

test('accepts only a clean JSON number list from 105B', async () => {
  const reply = content => fakeFetch({ choices: [{ message: { content } }] });
  assert.deepEqual(await clientFor(reply('[15, 2]')).readNumbers('fifteen'), [15, 2]);
  assert.equal(await clientFor(reply('about 15')).readNumbers('x'), null);
  assert.equal(await clientFor(reply('["15"]')).readNumbers('x'), null);
  assert.equal(await clientFor(reply(null)).readNumbers('x'), null);
});

test('turns API failures into plain messages without leaking the key', async () => {
  for (const [status, pattern] of [[403, /key was rejected/], [402, /no credits/], [429, /Too many/], [500, /HTTP 500/]]) {
    const client = clientFor(fakeFetch({}, status));
    await assert.rejects(client.translate('1', 'hi-IN'), error => pattern.test(error.message) && !error.message.includes('test-key'));
  }
});

test('reports a network failure and a malformed response', async () => {
  const offline = createClient({ key: 'k', fetch: async () => { throw new TypeError('offline'); } });
  await assert.rejects(offline.translate('1', 'hi-IN'), /Could not reach Sarvam/);
  await assert.rejects(clientFor(fakeFetch({})).translate('1', 'hi-IN'), /unexpected response/);
});

test('asks Sarvam Prism on the Decisions API whether the meaning survived', async () => {
  const fake = fakeFetch({ answers: { same: { type: 'noul', noul: 0.93 } } });
  assert.equal(await clientFor(fake).sameMeaning('Only 15 left', 'केवल 15'), 0.93);
  const [call] = fake.calls;
  assert.equal(call.url, 'https://api.sarvam.ai/v2/systemone');
  const body = JSON.parse(call.body);
  assert.equal(body.model, 'sarvam-prism');
  assert.equal(body.questions.same.type, 'noul');
  assert.deepEqual(body.state, { announcement: 'Only 15 left', heard: 'केवल 15' });
  await assert.rejects(clientFor(fakeFetch({ answers: {} })).sameMeaning('a', 'b'), /unexpected response/);
});
test('marks key and credit failures as fatal', async () => {
  await assert.rejects(clientFor(fakeFetch({}, 403)).translate('1', 'hi-IN'), { fatal: true });
  await assert.rejects(clientFor(fakeFetch({}, 429)).translate('1', 'hi-IN'), { fatal: false });
});

test('asks 105B to write numbers as words and rejects a reply that keeps digits', async () => {
  const reply = content => fakeFetch({ choices: [{ message: { content } }] });
  assert.equal(await clientFor(reply(' fifteen seats ')).spellNumbers('15 seats'), 'fifteen seats');
  assert.equal(await clientFor(reply('15 seats')).spellNumbers('15 seats'), null);
  assert.equal(await clientFor(reply('')).spellNumbers('15 seats'), null);
  assert.equal(await clientFor(reply('x'.repeat(500))).spellNumbers('15 seats'), null);
});