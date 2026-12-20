import { readFileSync } from 'node:fs';
const rd = (p) => readFileSync(p, 'utf8').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
const served = rd('S:/Projects/_tool_schema_dump/rea-served-names.txt');
const exposed = rd('S:/Projects/_tool_schema_dump/rea-exposed-names.txt');
const S = new Set(served), E = new Set(exposed);
console.log(JSON.stringify({
  servedCount: served.length, servedUnique: S.size,
  exposedCount: exposed.length, exposedUnique: E.size,
  servedNotExposed: served.filter((n) => !E.has(n)),
  exposedNotServed: exposed.filter((n) => !S.has(n)),
}, null, 2));