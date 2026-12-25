// Summarise stress.json. No network access: node check/stress_report.mjs
import { readFileSync } from 'node:fs';

const rows = JSON.parse(readFileSync(new URL('stress.json', import.meta.url), 'utf8'));
const tally = list => {
  const first = list.filter(row => row.first.pass).length;
  const repaired = list.filter(row => !row.first.pass && row.repair?.pass).length;
  return `${first}/${list.length} first pass, ${repaired} repaired, ${list.length - first - repaired} held`;
};
const table = (title, list, ...keys) => {
  console.log(`\n== ${title}`);
  const label = row => keys.map(key => row[key]).join(' ');
  for (const value of [...new Set(list.map(label))].sort()) {
    console.log(value.padEnd(26), tally(list.filter(row => label(row) === value)));
  }
};

const numbers = rows.filter(row => row.group === 'numbers');
table('numbers by model', numbers, 'model');
table('numbers by category and model', numbers, 'variant', 'model');
table('numbers by language and model', numbers, 'code', 'model');
table('emotion tags (latest)', rows.filter(row => row.group === 'delivery'), 'variant');
table('conditions', rows.filter(row => row.group === 'conditions'), 'variant', 'model');
console.log('\ntranslation changed the numbers:', rows.filter(row => !row.first.translationOk).map(row => row.id).join(' ') || 'none');

console.log('\n== held after repair');
for (const row of rows.filter(item => !item.first.pass && !item.repair?.pass)) {
  console.log(row.id, '| expected', row.announcement);
  console.log('   first :', row.first.readings[0].text, JSON.stringify(row.first.readings.map(r => r.numbers)));
  if (row.repair) {
    console.log('   repair:', row.repair.script, '->', row.repair.readings[0].text, JSON.stringify(row.repair.readings.map(r => r.numbers)));
  }
}
