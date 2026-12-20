import { readFileSync } from 'node:fs';
const buf = readFileSync('S:/Engines/DeepSeek/resources/app.asar');
const needle = Buffer.from('timeline_pull');
let idx = -1, n = 0;
while (n < 3 && (idx = buf.indexOf(needle, idx + 1)) !== -1) {
  n++;
  const s = Math.max(0, idx - 400);
  console.log('--- offset ' + idx + ' ---');
  console.log(buf.subarray(s, idx + 500).toString('utf8').replace(/[^\x20-\x7e\n]/g, '.'));
}