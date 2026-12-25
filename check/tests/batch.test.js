import test from 'node:test';
import assert from 'node:assert/strict';
import { runAll, toCsv } from '../batch.js';

const passing = { verdict: { pass: true, reasons: [] } };

test('checks languages one at a time and keeps going after a failure', async () => {
  const order = [];
  const progress = [];
  let running = 0;
  const check = async code => {
    running += 1;
    assert.equal(running, 1);
    await Promise.resolve();
    order.push(code);
    running -= 1;
    if (code === 'te-IN') throw new Error('Too many requests.');
    return passing;
  };
  const rows = await runAll({ codes: ['hi-IN', 'te-IN', 'ta-IN'], check, onProgress: (...args) => progress.push(args) });
  assert.deepEqual(order, ['hi-IN', 'te-IN', 'ta-IN']);
  assert.deepEqual(progress[1], ['te-IN', 2, 3]);
  assert.equal(rows[1].error, 'Too many requests.');
  assert.equal(rows[2].result, passing);
});

test('stops early when the key or credits are the problem', async () => {
  let calls = 0;
  const check = async () => {
    calls += 1;
    throw Object.assign(new Error('Your Sarvam key was rejected.'), { fatal: true });
  };
  const rows = await runAll({ codes: ['hi-IN', 'te-IN'], check });
  assert.equal(calls, 1);
  assert.equal(rows.length, 1);
});

test('writes a report that spreadsheets cannot execute', () => {
  const csv = toCsv([
    { language: 'Hindi', result: passing },
    { language: 'Telugu', result: { verdict: { pass: false, reasons: ['Saaras read 50, expected 15'] } } },
    { language: 'Tamil', error: '=HYPERLINK("x")' },
  ], 'Only 15 "gold" tickets');
  assert.deepEqual(csv.split('\r\n'), [
    '"language","verdict","details","announcement"',
    '"Hindi","PASS","","Only 15 ""gold"" tickets"',
    '"Telugu","HOLD","Saaras read 50, expected 15","Only 15 ""gold"" tickets"',
    '"Tamil","NOT CHECKED","\'=HYPERLINK(""x"")","Only 15 ""gold"" tickets"',
  ]);
});
