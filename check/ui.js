// Form handling. Checking lives in pipeline.js and rendering in view.js.
import { LANGUAGES, runCheck, replayCheck } from './pipeline.js';
import { createClient } from './sarvam.js';
import { runAll } from './batch.js';
import { status, clearResult, showResult, showAll } from './view.js';

const DEMO_ANNOUNCEMENT = 'Only 15 tickets are left.';
const MAX_UPLOAD_BYTES = 10_000_000;
const el = id => document.getElementById(id);

async function recordedRows() {
  const response = await fetch('../relay.json');
  if (!response.ok) throw new Error('Could not load the recorded run. Reload and try again.');
  return response.json();
}

function readForm() {
  const key = el('key').value.trim();
  const recording = el('recording').files[0] ?? null;
  const announcement = el('announcement').value;
  if (recording && !key) throw new Error('Add an API key to check your own recording.');
  if (recording && recording.size > MAX_UPLOAD_BYTES) throw new Error('Choose a recording under 10 MB.');
  if (!key && announcement.trim() !== DEMO_ANNOUNCEMENT) {
    throw new Error(`Add an API key to check your own text. Without one, only "${DEMO_ANNOUNCEMENT}" is recorded.`);
  }
  const voice = { model: el('model').value.trim(), delivery: el('delivery').value };
  return { key, recording, announcement, voice, code: el('lang').value, plant: el('plant').checked && !recording };
}

// Returns a function that checks one language, live with a key or from the recorded run without.
async function checker({ key, recording, announcement, plant, voice }) {
  if (!key) {
    const rows = await recordedRows();
    return async code => replayCheck(rows, code, plant);
  }
  const client = createClient({ key, ...voice });
  return code => runCheck({
    client, announcement, code, plant, audio: recording, onStep: step => status(`${LANGUAGES[code]}: ${step}…`),
  });
}

function heading({ key, plant }) {
  if (!key) return plant ? 'Recorded run · wrong clip swapped in on purpose' : 'Recorded run · no API calls made';
  return plant ? 'Live run · wrong number planted on purpose' : 'Live run';
}

async function checkOne(form) {
  const check = await checker(form);
  showResult(await check(form.code), form.code, heading(form));
}

async function checkAll(form) {
  if (form.recording) throw new Error('A recording is in one language. Remove it to check all languages.');
  const rows = await runAll({ codes: Object.keys(LANGUAGES), check: await checker(form) });
  showAll(rows, form.announcement.trim(), heading(form));
  const stopped = rows.find(row => row.error);
  if (stopped) throw new Error(`Some languages were not checked: ${stopped.error}`);
}

// Inputs are locked while running so a verdict always belongs to what is on screen.
function setBusy(busy) {
  Array.from(el('form').elements).forEach(control => { control.disabled = busy; });
}

async function run(action) {
  clearResult();
  try {
    const form = readForm();
    status('Checking…');
    setBusy(true);
    await action(form);
    status('');
  } catch (error) {
    console.error(error);
    status(error.message, true);
  } finally {
    setBusy(false);
  }
}

el('lang').append(...Object.entries(LANGUAGES).map(([code, name]) => new Option(name, code)));
const prefill = new URLSearchParams(location.search).get('text');
if (prefill) el('announcement').value = prefill.slice(0, el('announcement').maxLength);
el('form').addEventListener('submit', event => { event.preventDefault(); run(checkOne); });
el('form').addEventListener('input', () => { clearResult(); status(''); });
el('runall').addEventListener('click', () => run(checkAll));
setBusy(false);
