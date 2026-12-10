'use strict';
// The transcript route end to end for a Codex agent: the real server.js with a fake herdr CLI and a
// throwaway HOME holding one invented rollout file. Checks the blocks, rev / same, since=, the
// ask mirrored from the screen while the agent is blocked, and the screen fallback when unsure.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

const ROOT = path.join(__dirname, '..');
const HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'operio-orca-route-'));
const FAKE = path.join(HOME, 'fake-herdr');
const PORT = 20000 + Math.floor(Math.random() * 20000);
const BASE = `127.0.0.1:${PORT}`;
const SESSION = '0bbb0000-0000-7000-8000-0000000000aa';
let child;

const get = p => new Promise((resolve, reject) => {
  http.get({ host: '127.0.0.1', port: PORT, path: p, headers: { Host: BASE } }, res => {
    let buf = '';
    res.on('data', c => { buf += c; });
    res.on('end', () => { let json = null; try { json = JSON.parse(buf); } catch { /* text */ } resolve({ status: res.statusCode, json }); });
  }).on('error', reject);
});
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v) return v; if (Date.now() > end) throw new Error('timed out'); await new Promise(r => setTimeout(r, 100)); } };
const setAgent = patch => {
  const f = path.join(FAKE, 'state.json');
  const st = JSON.parse(fs.readFileSync(f, 'utf8'));
  Object.assign(st.agents[0], patch);
  fs.writeFileSync(f, JSON.stringify(st));
};
const line = (type, payload, ordinal) => JSON.stringify({ timestamp: new Date().toISOString(), ordinal, type, payload }) + '\n';
const item = (it, ordinal) => line('event_msg', { type: 'item_completed', turn_id: 't1', item: it }, ordinal);

test.before(async () => {
  fs.mkdirSync(FAKE, { recursive: true });
  fs.writeFileSync(path.join(FAKE, 'state.json'), JSON.stringify({ n: 1, agents: [{
    pane_id: 'w1:p1', tab_id: 'w1:t1', terminal_id: 'term1', name: 'demo', agent: 'codex', agent_status: 'idle', cwd: '/work/demo', foreground_cwd: '/work/demo',
  }] }));
  const d = new Date();
  const dir = path.join(HOME, '.codex', 'sessions', String(d.getFullYear()), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0'));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `rollout-demo-${SESSION}.jsonl`),
    line('session_meta', { id: SESSION, session_id: SESSION, timestamp: d.toISOString(), cwd: '/work/demo', context_window: 100000 }, 0)
    + item({ type: 'UserMessage', id: 'u1', content: [{ type: 'text', text: 'Say hello' }] }, 1)
    + item({ type: 'AgentMessage', id: 'a1', phase: 'final_answer', content: [{ type: 'Text', text: 'Hello.' }] }, 2));
  fs.mkdirSync(path.join(HOME, '.config', 'operio-orca'), { recursive: true });
  child = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
    env: { PATH: process.env.PATH, HOME, OPERIO_ORCA_PORT: String(PORT), OPERIO_ORCA_HERDR_BIN: path.join(__dirname, 'fixtures', 'fake-herdr'), FAKE_HERDR_DIR: FAKE, OPERIO_ORCA_POLL_MS: '200' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  await new Promise((resolve, reject) => {
    let out = '';
    child.stdout.on('data', c => { out += c; if (out.includes('"event":"listen"')) resolve(); });
    child.on('exit', code => reject(new Error('server exited ' + code + ' ' + out)));
  });
});
test.after(() => { child?.kill(); });

test('route: a Codex agent returns blocks and rev, then {same} for the same rev', async () => {
  const first = await until(async () => { const r = await get('/api/agents/w1:p1/transcript'); return r.json?.blocks ? r : null; });
  assert.deepEqual(first.json.blocks, [{ t: 'you', text: 'Say hello', n: 0 }, { t: 'say', text: 'Hello.', n: 1 }]);
  assert.match(first.json.rev, new RegExp(`^${SESSION}:\\d+:\\d+$`));
  const same = await get(`/api/agents/w1:p1/transcript?rev=${encodeURIComponent(first.json.rev)}`);
  assert.deepEqual(same.json, { same: true, rev: first.json.rev });
});

test('route: appending a line gives a new rev, and since= returns only the newest blocks', async () => {
  const before = (await get('/api/agents/w1:p1/transcript')).json;
  const dirOf = d => path.join(HOME, '.codex', 'sessions', String(d.getFullYear()), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0'));
  const f = path.join(dirOf(new Date()), fs.readdirSync(dirOf(new Date())).find(n => n.includes(SESSION)));
  fs.appendFileSync(f, item({ type: 'UserMessage', id: 'u2', content: [{ type: 'text', text: 'And again' }] }, 3));
  const next = await get(`/api/agents/w1:p1/transcript?rev=${encodeURIComponent(before.rev)}&since=1`);
  assert.notEqual(next.json.rev, before.rev);
  assert.equal(next.json.since, 1);
  assert.deepEqual(next.json.blocks, [{ t: 'say', text: 'Hello.', n: 1 }, { t: 'you', text: 'And again', n: 2 }]);
  assert.equal(next.json.ctx, undefined); // no token record in this rollout
});

test('route: while the Codex agent is blocked the numbered menu on screen is mirrored as an ask', async () => {
  fs.writeFileSync(path.join(FAKE, 'out-w1-p1.txt'), 'Allow Codex to run this command?\n❯ 1. Yes, proceed\n  2. No, and tell Codex what to do\n');
  setAgent({ agent_status: 'blocked' });
  const r = await until(async () => { const x = await get('/api/agents/w1:p1/transcript'); return x.json?.blocks?.at(-1)?.t === 'ask' ? x : null; });
  assert.deepEqual(r.json.blocks.at(-1), { t: 'ask', questions: [{ permission: true, options: [{ label: 'Yes, proceed' }, { label: 'No, and tell Codex what to do' }] }] });
  assert.equal(r.json.blocks.at(-2).t, 'you'); // the log blocks are still there
  setAgent({ agent_status: 'idle' });
  const idle = await until(async () => { const x = await get('/api/agents/w1:p1/transcript'); return x.json?.blocks && x.json.blocks.at(-1).t !== 'ask' ? x : null; });
  assert.ok(idle.json.blocks.every(b => b.t !== 'ask'));
});

test('route: an agent with no log Reader gets blocks: null (screen fallback)', async () => {
  setAgent({ agent: 'agy' });
  const r = await until(async () => { const x = await get('/api/agents/w1:p1/transcript'); return x.json && x.json.blocks === null ? x : null; });
  assert.deepEqual(r.json, { blocks: null });
});
