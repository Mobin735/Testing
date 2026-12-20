import { readFileSync, writeFileSync } from 'node:fs';
const buf = readFileSync('S:/Engines/DeepSeek/resources/app.asar');
const needle = Buffer.from('timeline_pull:`plan`');
const idx = buf.indexOf(needle);
if (idx === -1) { console.log('map not found'); process.exit(0); }
// Expand outward to the enclosing object literal.
let start = idx;
while (start > 0 && buf[start] !== 0x7b) start--; // '{'
let end = idx;
while (end < buf.length && buf[end] !== 0x7d) end++; // '}'
const text = buf.subarray(start, end + 1).toString('utf8');
const keys = [...text.matchAll(/([A-Za-z_][A-Za-z0-9_]*)\s*:\s*`/g)].map((m) => m[1]);
const uniq = [...new Set(keys)];
writeFileSync('S:/Projects/_tool_schema_dump/native-tool-map.json', JSON.stringify(uniq.sort(), null, 2));
console.log(JSON.stringify({ windowBytes: text.length, keysFound: keys.length, uniqueTools: uniq.length }));