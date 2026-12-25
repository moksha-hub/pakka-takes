import test from 'node:test';
import assert from 'node:assert/strict';
import { runCheck, replayCheck, LANGUAGES } from '../pipeline.js';

function fakeClient(heard, extra = {}) {
  const spoken = [];
  return {
    spoken,
    translate: async text => text,
    speak: async text => { spoken.push(text); return new Blob([text]); },
    transcribe: async () => heard,
    dictate: async () => ({ raw: heard, finished: heard, degraded: false }),
    readNumbers: async () => null,
    spellNumbers: async () => null,
    sameMeaning: async () => 0.97,
    ...extra,
  };
}

const input = { announcement: 'Only 15 tickets are left.', code: 'hi-IN' };

test('offers ten Indian languages', () => assert.equal(Object.keys(LANGUAGES).length, 10));

test('passes a faithful clip and returns its audio', async () => {
  const result = await runCheck({ client: fakeClient('Only 15 left'), ...input });
  assert.equal(result.verdict.pass, true);
  assert.deepEqual(result.expected, [15]);
  assert.equal(result.readings.length, 4);
  assert.ok(result.audio instanceof Blob);
});

test('holds a planted wrong number while expecting the original', async () => {
  const client = fakeClient('Only 50 left');
  const result = await runCheck({ client, ...input, plant: true });
  assert.equal(client.spoken[0], 'Only 50 tickets are left.');
  assert.deepEqual(result.expected, [15]);
  assert.equal(result.verdict.pass, false);
});

test('checks an uploaded recording without translating or speaking', async () => {
  const client = fakeClient('15', { translate: () => assert.fail(), speak: () => assert.fail() });
  const result = await runCheck({ client, ...input, audio: new Blob(['x']) });
  assert.equal(result.readings.length, 3);
  assert.equal(result.verdict.pass, true);
});

test('asks 105B only when a text has no digits, once per distinct text', async () => {
  let asked = 0;
  const client = fakeClient('पंद्रह', { readNumbers: async () => { asked += 1; return [15]; } });
  const result = await runCheck({ client, ...input });
  assert.equal(asked, 1);
  assert.equal(result.verdict.pass, true);
});

test('rejects input it cannot check before calling any API', async () => {
  const client = fakeClient('', { translate: () => assert.fail() });
  await assert.rejects(runCheck({ client, announcement: 'No number here', code: 'hi-IN' }), /at least one number/);
  await assert.rejects(runCheck({ client, announcement: 'x'.repeat(201) + '1', code: 'hi-IN' }), /200 characters/);
  await assert.rejects(runCheck({ client, announcement: '1', code: 'xx-IN' }), /language/);
});

test('replays a stored run and a stored swap', () => {
  const row = (target, value) => ({
    code: 'te', target, source: `Only ${target} tickets are left.`, degraded: false,
    texts: { translation: `${value}`, saaras: `${value}`, raw: `${value}`, finished: `${value}` },
    values: { translation: value, saaras: value, raw: value, finished: value },
  });
  const rows = [row(15, 15), row(50, 50)];
  assert.equal(replayCheck(rows, 'te-IN', false).verdict.pass, true);
  const swapped = replayCheck(rows, 'te-IN', true);
  assert.equal(swapped.verdict.pass, false);
  assert.deepEqual(swapped.expected, [15]);
  assert.throws(() => replayCheck(rows, 'hi-IN', false), /No recorded run/);
});

test('asks 105B when a digit carries a scale word', async () => {
  const client = fakeClient('15 हज़ार', { translate: async () => '15', readNumbers: async () => [15000] });
  const result = await runCheck({ client, ...input });
  assert.equal(result.verdict.pass, false);
  assert.match(result.verdict.reasons[0], /read 15000, expected 15/);
});

test('requires large numbers in digits', async () => {
  await assert.rejects(runCheck({ client: fakeClient(''), announcement: 'Win 1 lakh', code: 'hi-IN' }), /in full/);
});

test('follows the translation when it reorders numbers', async () => {
  const client = fakeClient('500 में 5', { translate: async () => '500 में 5' });
  const result = await runCheck({ client, announcement: '5 seats for 500', code: 'hi-IN' });
  assert.equal(result.verdict.pass, true);
});
test('holds when numbers match but Prism says the meaning changed', async () => {
  const asked = [];
  const client = fakeClient('15 people are waiting', { sameMeaning: async (...args) => { asked.push(args); return 0.1; } });
  const result = await runCheck({ client, ...input });
  assert.deepEqual(asked, [[input.announcement, '15 people are waiting']]);
  assert.equal(result.meaning, 0.1);
  assert.equal(result.verdict.pass, false);
  assert.match(result.verdict.reasons[0], /meaning/);
});
const sequence = heard => {
  let clip = -1;
  const client = fakeClient('', { translate: async () => 'Only 15 left', spellNumbers: async () => 'Only fifteen left' });
  const speak = client.speak;
  return Object.assign(client, {
    speak: async text => { clip += 1; return speak(text); },
    transcribe: async () => heard[clip],
    dictate: async () => ({ raw: heard[clip], finished: heard[clip], degraded: false }),
  });
};

test('repairs a held clip by speaking the numbers as words', async () => {
  const client = sequence(['10', '15']);
  const result = await runCheck({ client, ...input });
  assert.deepEqual(client.spoken, ['Only 15 left', 'Only fifteen left']);
  assert.equal(result.verdict.pass, true);
  assert.equal(result.script, 'Only fifteen left');
  assert.match(result.firstReasons[0], /read 10, expected 15/);
});

test('keeps the original hold when the repair also fails', async () => {
  const result = await runCheck({ client: sequence(['10', '12']), ...input });
  assert.equal(result.verdict.pass, false);
  assert.equal(result.firstReasons, undefined);
  assert.match(result.verdict.reasons[0], /read 10/);
});

test('never repairs a planted fault', async () => {
  const client = sequence(['50', '15']);
  const result = await runCheck({ client, ...input, plant: true });
  assert.equal(client.spoken.length, 1);
  assert.equal(result.verdict.pass, false);
});
test('a repaired clip is not held for the digits the translation got wrong', async () => {
  const client = sequence(['10', '15']);
  client.translate = async () => 'Only 1, 5 left';
  client.readNumbers = async () => [15];
  const result = await runCheck({ client, ...input });
  assert.equal(result.verdict.pass, true);
  assert.equal(result.readings[0].text, 'Only fifteen left');
});
