import test from 'node:test';
import assert from 'node:assert/strict';
import { createReader } from '../reader.js';
import { createClient } from '../sarvam.js';

function reader(count, answer = [2, 1]) {
  const asked = [];
  const client = { readNumbers: async text => { asked.push(text); return answer; } };
  return { read: createReader(client, count), asked };
}

test('uses digits when they account for every expected number', async () => {
  const { read, asked } = reader(2);
  assert.deepEqual(await read('2 और 1'), [2, 1]);
  assert.equal(asked.length, 0);
});

test('asks 105B when a number may be written as a word beside a digit', async () => {
  const { read, asked } = reader(2);
  assert.deepEqual(await read('2 वाली दो, एक मुफ़्त'), [2, 1]);
  assert.equal(asked.length, 1);
});

test('asks once per distinct text and returns null for empty text', async () => {
  const { read, asked } = reader(1, [15]);
  await Promise.all([read('पंद्रह'), read('पंद्रह')]);
  assert.equal(asked.length, 1);
  assert.equal(await read('  '), null);
});

test('tells 105B that a compound amount is one number', async () => {
  let prompt = '';
  const fetch = async (url, options) => {
    prompt = JSON.parse(options.body).messages[0].content;
    return { ok: true, json: async () => ({ choices: [{ message: { content: '[150000]' } }] }) };
  };
  assert.deepEqual(await createClient({ key: 'k', fetch }).readNumbers('x'), [150000]);
  assert.match(prompt, /one lakh fifty thousand/);
});

test('speaks with a chosen model, voice and delivery tag', async () => {
  let body;
  const fetch = async (url, options) => {
    body = JSON.parse(options.body);
    return { ok: true, json: async () => ({ audios: [btoa('RIFF')] }) };
  };
  await createClient({ key: 'k', fetch }).speak('15', 'te-IN');
  assert.equal(body.model, 'bulbul:v4-flash');
  assert.equal(body.text, '15');
  await createClient({ key: 'k', fetch, model: 'some-model', delivery: 'whisper' }).speak('15', 'te-IN');
  assert.deepEqual([body.model, body.speaker, body.text], ['some-model', 'shubh_hi_ads', '<whisper>15']);
  await createClient({ key: 'k', fetch, delivery: 'whisper' }).speak('15', 'te-IN');
  assert.equal(body.text, '15');
});
