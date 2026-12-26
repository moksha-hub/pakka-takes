import {criticalReasons} from './critical.js';
import {numbersIn} from './numbers.js';
import {readFileSync} from 'node:fs';
const rows=JSON.parse(readFileSync(new URL('review.json',import.meta.url),'utf8'));
for(const kind of new Set(rows.map(r=>r.kind))){
 const set=rows.filter(r=>r.kind===kind);
 console.log(kind,set.filter(r=>criticalReasons(r.source,[{text:r.script},{text:r.heard}]).length||numbersIn(r.heard).join()!==numbersIn(r.source.replace('fifteenth of','15')).join()).map(r=>r.code));
}
