import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPlan } from '../plan.js';
import { score } from '../score.js';

const codes = ['hi-IN', 'te-IN', 'ta-IN', 'kn-IN', 'ml-IN', 'bn-IN', 'mr-IN', 'gu-IN', 'pa-IN', 'od-IN'];

test('builds a paired matrix with unique ids and no model names', () => {
  const plan = buildPlan(codes);
  assert.equal(plan.length, 160 + 48 + 32);
  assert.equal(new Set(plan.map(job => job.id)).size, plan.length);
  assert.deepEqual([...new Set(plan.map(job => job.model))].sort(), ['flash', 'latest']);
  assert.ok(plan.filter(job => job.tag).every(job => job.model === 'latest'));
});

test('scores a clip on speech readings and notes a changed translation', async () => {
  const client = {
    transcribe: async () => '15',
    dictate: async () => ({ raw: '15', finished: '15', degraded: false }),
    readNumbers: async () => [15],
  };
  const job = { announcement: 'Only 15 left.', code: 'hi-IN' };
  const good = await score({ client, retry: task => task(), job, translation: 'पंद्रह', wav: Buffer.alloc(4) });
  assert.equal(good.pass, true);
  assert.equal(good.translationOk, true);
  const bad = await score({ client, retry: task => task(), job, translation: '50', wav: Buffer.alloc(4) });
  assert.equal(bad.translationOk, false);
  assert.equal(bad.pass, true);
});
