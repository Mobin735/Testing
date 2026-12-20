import { readFileSync, writeFileSync } from 'node:fs';

const D = 'S:/Projects/_tool_schema_dump/';
const rd = (p) => readFileSync(p, 'utf8').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);

// 1. Native category map vs the names present in this session.
const mapNames = JSON.parse(readFileSync(D + 'native-tool-map.json', 'utf8'));
const exposedNative = rd('S:/Projects/_tool_schema_dump/exposed-native-names.txt');
const M = new Set(mapNames), E = new Set(exposedNative);

// 2. Index generator for verbatim MCP dumps.
function schemaLine(schema) {
  if (!schema || typeof schema !== 'object') return '(no schema)';
  const req = new Set(Array.isArray(schema.required) ? schema.required : []);
  const props = schema.properties && typeof schema.properties === 'object' ? schema.properties : {};
  const parts = Object.entries(props).map(([k, v]) => {
    const t = v && typeof v === 'object' ? (v.type ?? (v.anyOf || v.oneOf ? 'anyOf' : '?')) : '?';
    return `${req.has(k) ? '' : '['}${k}: ${Array.isArray(t) ? t.join('|') : t}${req.has(k) ? '' : ']'}`;
  });
  return parts.length ? parts.join(', ') : '(no properties)';
}

function buildIndex(file, prefix) {
  const tools = JSON.parse(readFileSync(D + file, 'utf8')).tools;
  const out = [`# ${prefix} — ${tools.length} tools (verbatim from live server tools/list)`, ''];
  for (const t of tools) {
    const desc = String(t.description ?? '').split('\n')[0].slice(0, 300);
    out.push(`## ${prefix === 'rea' ? 'mcp__rea__' : 'mcp__fastsh__'}${t.name}`);
    out.push('');
    if (desc) out.push(desc, '');
    out.push('```json', JSON.stringify(t.inputSchema ?? {}, null, 2), '```', '');
    out.push(`Args: ${schemaLine(t.inputSchema)}`, '');
  }
  return out.join('\n');
}

writeFileSync(D + 'rea-tools-index.md', buildIndex('rea-tools.json', 'rea'));
writeFileSync(D + 'fastsh-tools-index.md', buildIndex('fastsh-tools.json', 'fastsh'));

const manifest = {
  generatedAt: new Date().toISOString(),
  sources: {
    rea: { server: 'rea-agents/scripts/rea.mjs mcp', serverInfo: 'rea 7.1.0', tools: 285, verbatim: true },
    fastsh: { server: 'fastsh.exe mcp', serverInfo: 'rmcp 3.12.1', tools: 3, verbatim: true },
    native: { source: 'session tool definitions (in-context)', tools: exposedNative.length, verbatim: false },
  },
  reaServedNotInSession: rd(D + 'rea-served-names.txt').filter((n) => !new Set(rd(D + 'rea-exposed-names.txt')).has(n)),
  nativeCategoryMapNames: mapNames.length,
  nativeCategoryMapNotInSession: mapNames.filter((n) => !E.has(n)),
  nativeInSessionNotInMap: exposedNative.filter((n) => !M.has(n)),
};
writeFileSync(D + 'manifest.json', JSON.stringify(manifest, null, 2));
console.log(JSON.stringify({
  nativeCategoryMapNames: mapNames.length,
  nativeCategoryMapNotInSession: mapNames.filter((n) => !E.has(n)),
  indexBytes: { rea: readFileSync(D + 'rea-tools-index.md').length, fastsh: readFileSync(D + 'fastsh-tools-index.md').length },
}, null, 2));