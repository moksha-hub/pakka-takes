import test from 'node:test';
import assert from 'node:assert/strict';
import { numbersIn, sameNumbers, plantWrongNumber, judge, hasScaleWord } from '../numbers.js';

test('reads ASCII digits, grouping commas and decimals', () => {
  assert.deepEqual(numbersIn('Pay ₹1,50,000 for 2 seats at 2.5 percent'), [150000, 2, 2.5]);
  assert.deepEqual(numbersIn('No tickets are left.'), []);
});

test('reads digits written in Indic scripts', () => {
  for (const text of ['१५', '১৫', '੧੫', '૧૫', '୧୫', '௧௫', '౧౫', '೧೫', '൧൫']) {
    assert.deepEqual(numbersIn(text), [15], text);
  }
});

test('compares numbers regardless of order but counting repeats', () => {
  assert.equal(sameNumbers([2, 50], [50, 2]), true);
  assert.equal(sameNumbers([2, 2], [2]), false);
  assert.equal(sameNumbers([15], [50]), false);
});

test('plants a different first number without touching the rest', () => {
  assert.equal(plantWrongNumber('Only 15 tickets for ₹20.'), 'Only 50 tickets for ₹20.');
});

const reading = numbers => ({ label: 'Saaras', numbers });

test('passes only when every reading matches', () => {
  const result = judge({ expected: [15], readings: [reading([15]), reading([15])], degraded: false });
  assert.deepEqual(result, { pass: true, reasons: [] });
});

test('holds on mismatch, unreadable numbers, degraded output and no evidence', () => {
  const wrong = judge({ expected: [15], readings: [reading([50])], degraded: false });
  assert.equal(wrong.pass, false);
  assert.match(wrong.reasons[0], /Saaras read 50, expected 15/);
  assert.match(judge({ expected: [15], readings: [reading(null)], degraded: false }).reasons[0], /could not be read/);
  assert.equal(judge({ expected: [15], readings: [reading([15])], degraded: true }).pass, false);
  assert.equal(judge({ expected: [15], readings: [], degraded: false }).pass, false);
  assert.equal(judge({ expected: [], readings: [reading([])], degraded: false }).pass, false);
});

test('does not merge a plain list into one grouped number', () => {
  assert.deepEqual(numbersIn('Rows 15,50 and 12,14'), [15, 50, 12, 14]);
  assert.deepEqual(numbersIn('1,500 or 12,50,000'), [1500, 1250000]);
});

test('spots a scale word after a digit', () => {
  for (const text of ['1 lakh', '5 हज़ार', '2 करोड़', '3 ஆயிரம்', '4 లక్షల', '6 ಸಾವಿರ', '7 ലക്ഷം', '8 হাজার', '9 ਲੱਖ', '2 હજાર', '3 ହଜାର', '1.5 million']) {
    assert.equal(hasScaleWord(text), true, text);
  }
  assert.equal(hasScaleWord('15 tickets cost a lakh'), false);
});

test('holds when spoken numbers change places', () => {
  const swapped = judge({ expected: [5, 500], readings: [reading([500, 5])], degraded: false });
  assert.equal(swapped.pass, false);
  const reordered = judge({ expected: [5, 500], order: [500, 5], readings: [reading([500, 5])], degraded: false });
  assert.equal(reordered.pass, true);
});
test('reads a whole hour written as a clock time as one number', () => {
  assert.deepEqual(numbersIn('Gates close at 9:00'), [9]);
  assert.deepEqual(numbersIn('5:30 and 12:05, ratio 3:001'), [5, 30, 12, 5, 3, 1]);
});
