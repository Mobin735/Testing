// Spawn an MCP stdio server, complete the handshake, and dump tools/list verbatim.
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const [, , cmd, argsJson, outFile] = process.argv;
const args = JSON.parse(argsJson);

const child = spawn(cmd, args, { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });

let buf = Buffer.alloc(0);
const pending = new Map();
let nextId = 1;
const stderrChunks = [];

child.stderr.on('data', (c) => stderrChunks.push(c));

function parseFrames(chunk) {
  buf = Buffer.concat([buf, chunk]);
  // Try line-delimited JSON first.
  for (;;) {
    const nl = buf.indexOf(0x0a);
    if (nl === -1) break;
    const line = buf.subarray(0, nl).toString('utf8').trim();
    buf = buf.subarray(nl + 1);
    if (!line) continue;
    let msg;
    try { msg = JSON.parse(line); } catch { continue; }
    if (msg.id !== undefined && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    }
  }
}

child.stdout.on('data', parseFrames);

function request(method, params) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, resolve);
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    setTimeout(() => {
      if (pending.has(id)) { pending.delete(id); reject(new Error('timeout: ' + method)); }
    }, 120000);
  });
}

function notify(method, params) {
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n');
}

const init = await request('initialize', {
  protocolVersion: '2024-11-05',
  capabilities: {},
  clientInfo: { name: 'schema-dump', version: '1.0.0' },
});
notify('notifications/initialized', {});

const listed = await request('tools/list', {});
writeFileSync(outFile, JSON.stringify(listed.result ?? listed, null, 2));
const tools = (listed.result?.tools) ?? [];
console.log(JSON.stringify({
  server: args[0],
  protocolVersion: init.result?.protocolVersion,
  serverInfo: init.result?.serverInfo,
  toolCount: tools.length,
  bytes: JSON.stringify(listed.result ?? listed).length,
}));
child.kill();
process.exit(0);