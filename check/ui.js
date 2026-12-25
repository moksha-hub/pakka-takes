// DOM wiring only. All checking logic lives in pipeline.js.
import { LANGUAGES, runCheck, replayCheck } from './pipeline.js';
import { createClient } from './sarvam.js';
import { matches } from './numbers.js';

const DEMO_ANNOUNCEMENT = 'Only 15 tickets are left.';
const MAX_UPLOAD_BYTES = 10_000_000;
const el = id => document.getElementById(id);
let audioUrl = null;

function node(tag, text, className) {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

function status(message, isError = false) {
  el('status').textContent = message;
  el('status').className = isError ? 'error' : '';
}

function clearResult() {
  el('verdict').hidden = true;
  el('player').hidden = true;
  el('readings').replaceChildren();
  if (audioUrl) URL.revokeObjectURL(audioUrl);
  audioUrl = null;
}

function show(result, code, heading) {
  const { verdict, expected, order, readings, meaning, audio } = result;
  const box = el('verdict');
  const reasons = node('ul', '');
  reasons.append(...verdict.reasons.map(reason => node('li', reason)));
  box.className = verdict.pass ? '' : 'hold';
  box.replaceChildren(
    node('small', heading),
    node('p', ''),
    node('strong', verdict.pass ? 'PASS · safe to play' : 'HOLD · do not play'),
    node('p', `Expected ${expected.join(', ')}.`),
    node('p', meaning === undefined ? '' : `Sarvam Prism: ${Math.round(meaning * 100)}% same meaning.`),
    reasons,
  );
  box.hidden = false;
  el('readings').replaceChildren(...readings.map(reading => {
    const { label, text, numbers } = reading;
    const ok = matches(reading, expected, order);
    const item = node('li', '', ok ? '' : 'miss');
    const body = node('p', text || 'Empty output');
    body.lang = code.startsWith('od') ? 'or' : code.slice(0, 2);
    item.append(node('small', `${label}: ${numbers?.join(', ') || 'no number'} ${ok ? '✓' : '✗'}`), body);
    return item;
  }));
  if (audio) {
    audioUrl = URL.createObjectURL(audio);
    el('player').src = audioUrl;
    el('player').hidden = false;
  }
}

async function replay(code, plant) {
  if (el('announcement').value.trim() !== DEMO_ANNOUNCEMENT) {
    throw new Error(`Add an API key to check your own text. Without one, only "${DEMO_ANNOUNCEMENT}" is recorded.`);
  }
  const response = await fetch('../relay.json');
  if (!response.ok) throw new Error('Could not load the recorded run. Reload and try again.');
  const result = replayCheck(await response.json(), code, plant);
  show(result, code, plant ? 'Recorded run · wrong clip swapped in on purpose' : 'Recorded run · no API calls made');
}

async function live(key, code, plant, recording) {
  if (recording && recording.size > MAX_UPLOAD_BYTES) throw new Error('Choose a recording under 10 MB.');
  const result = await runCheck({
    client: createClient({ key }), announcement: el('announcement').value, code,
    plant: plant && !recording, audio: recording, onStep: step => status(`${step}…`),
  });
  const planted = plant && !recording ? ' · wrong number planted on purpose' : '';
  show(result, code, `Live run${planted}`);
}

// Inputs are locked while running so a verdict always belongs to what is on screen.
function setBusy(busy) {
  Array.from(el('form').elements).forEach(control => { control.disabled = busy; });
}

async function submit(event) {
  event.preventDefault();
  const key = el('key').value.trim();
  const code = el('lang').value;
  const recording = el('recording').files[0] ?? null;
  clearResult();
  status('Checking…');
  setBusy(true);
  try {
    if (key) await live(key, code, el('plant').checked, recording);
    else if (recording) throw new Error('Add an API key to check your own recording.');
    else await replay(code, el('plant').checked);
    status('');
  } catch (error) {
    console.error(error);
    status(error.message, true);
  } finally {
    setBusy(false);
  }
}

el('lang').append(...Object.entries(LANGUAGES).map(([code, name]) => new Option(name, code)));
el('form').addEventListener('submit', submit);
el('form').addEventListener('input', () => { clearResult(); status(''); });
el('run').disabled = false;
