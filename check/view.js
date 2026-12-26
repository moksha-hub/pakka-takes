// Rendering only. All text is set with textContent, never parsed as HTML.
import { LANGUAGES } from './pipeline.js';
import { matches } from './numbers.js';
import { toCsv } from './batch.js';

const el = id => document.getElementById(id);
let objectUrls = [];

function node(tag, text, className) {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

function urlFor(blob) {
  const url = URL.createObjectURL(blob);
  objectUrls = [...objectUrls, url];
  return url;
}

function downloadLink(label, blob, filename) {
  const link = node('a', label);
  link.href = urlFor(blob);
  link.download = filename;
  return link;
}

export function status(message, isError = false) {
  el('status').textContent = message;
  el('status').className = isError ? 'error' : '';
}

export function clearResult() {
  el('verdict').hidden = true;
  el('player').hidden = true;
  el('player').removeAttribute('src');
  el('readings').replaceChildren();
  el('all').hidden = true;
  objectUrls.forEach(url => URL.revokeObjectURL(url));
  objectUrls = [];
}

function verdictBox(result, heading) {
  const { verdict, expected, meaning } = result;
  const box = el('verdict');
  const reasons = node('ul', '');
  reasons.append(...verdict.reasons.map(reason => node('li', reason)));
  box.className = verdict.pass ? '' : 'hold';
  box.replaceChildren(
    node('small', heading),
    node('p', ''),
    node('strong', verdict.pass ? 'PASS · automated checks matched' : 'HOLD · do not play'),
    node('p', result.preventive ? 'Before synthesis, the Kannada amount was written in words. Script: '+result.preventive : ''),
    node('p', `Expected ${expected.join(', ')}.`),
    node('p', meaning === undefined ? '' : `Sarvam Prism: ${Math.round(meaning * 100)}% same meaning.`),
    node('p', result.firstReasons ? `First clip held: ${result.firstReasons.join('; ')}. This clip speaks the numbers as words.` : ''),
    reasons,
  );
  box.hidden = false;
}

function readingItem(reading, code, { expected, order }) {
  const { label, text, numbers } = reading;
  const ok = matches(reading, expected, order);
  const item = node('li', '', ok ? '' : 'miss');
  const body = node('p', text || 'Empty output');
  body.lang = code.startsWith('od') ? 'or' : code.slice(0, 2);
  item.append(node('small', `${label}: ${numbers?.join(', ') || 'no number'} ${ok ? '✓' : '✗'}`), body);
  return item;
}

export function showResult(result, code, heading) {
  verdictBox(result, heading);
  el('readings').replaceChildren(...result.readings.map(reading => readingItem(reading, code, result)));
  if (result.audio) {
    el('player').src = urlFor(result.audio);
    el('player').hidden = false;
  }
}

function tableRow({ code, result, error }) {
  const pass = result?.verdict.pass;
  const row = node('tr', '', pass ? 'ok' : 'miss');
  const audio = node('td', '');
  // Only approved clips can be downloaded.
  if (pass && result.audio) audio.append(downloadLink('Download', result.audio, `announcement-${code}.wav`));
  row.append(
    node('td', LANGUAGES[code]),
    node('td', error ? 'NOT CHECKED' : pass ? 'PASS' : 'HOLD'),
    node('td', error ?? (result.firstReasons ? 'Passed after numbers were written as words' : result.verdict.reasons.join('; '))),
    audio,
  );
  return row;
}

export function showAll(rows, announcement, heading) {
  const passed = rows.filter(row => row.result?.verdict.pass).length;
  const named = rows.map(row => ({ ...row, language: LANGUAGES[row.code] }));
  const report = new Blob(['\ufeff', toCsv(named, announcement)], { type: 'text/csv' });
  el('summary').textContent = `${heading}: ${passed} of ${rows.length} passed.`;
  el('report').replaceChildren(downloadLink('Download report (CSV)', report, 'announcement-check.csv'));
  el('rows').replaceChildren(...rows.map(tableRow));
  el('all').hidden = false;
}
