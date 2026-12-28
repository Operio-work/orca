'use strict';
// End to end against the real server.js, with a fake herdr CLI and a throwaway HOME:
// the Host/Origin guard over HTTP, the shell confirmation, and a draft routine from
// "run now" to approval.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

const ROOT = path.join(__dirname, '..');
const HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'operio-orca-home-'));
const CFG = path.join(HOME, '.config', 'operio-orca');
const FAKE = path.join(HOME, 'fake-herdr');
const PORT = 20000 + Math.floor(Math.random() * 20000);
const BASE = `127.0.0.1:${PORT}`;
let child;
let serverLog = ''; // everything the server printed (its JSON log): secrets must never be in it

function req(method, p, { host = BASE, origin, body, extra } = {}) {
  return new Promise((resolve, reject) => {
    const data = body === undefined ? null : JSON.stringify(body);
    const headers = { Host: host, 'Content-Type': 'application/json' };
    if (origin) headers.Origin = origin;
    if (extra) Object.assign(headers, extra);
    if (data) headers['Content-Length'] = Buffer.byteLength(data);
    const r = http.request({ host: '127.0.0.1', port: PORT, method, path: p, headers }, res => {
      let buf = '';
      res.on('data', c => { buf += c; });
      res.on('end', () => { let json = null; try { json = JSON.parse(buf); } catch { /* text */ } resolve({ status: res.statusCode, json, text: buf, headers: res.headers }); });
    });
    r.on('error', reject);
    if (data) r.write(data);
    r.end();
  });
}
const post = (p, body, origin = `http://${BASE}`) => req('POST', p, { origin, body });
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v) return v; if (Date.now() > end) throw new Error('timed out'); await new Promise(r => setTimeout(r, 100)); } };

test.before(async () => {
  fs.mkdirSync(FAKE, { recursive: true });
  fs.mkdirSync(path.join(CFG, 'routines'), { recursive: true });
  fs.cpSync(path.join(ROOT, 'routines', 'review-reply-desk'), path.join(CFG, 'routines', 'review-reply-desk'), { recursive: true });
  child = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
    env: { PATH: process.env.PATH, HOME, OPERIO_ORCA_PORT: String(PORT), OPERIO_ORCA_HERDR_BIN: path.join(__dirname, 'fixtures', 'fake-herdr'), FAKE_HERDR_DIR: FAKE, OPERIO_ORCA_POLL_MS: '200' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  await new Promise((resolve, reject) => {
    let out = '';
    child.stdout.on('data', c => { out += c; serverLog += c; if (out.includes('"event":"listen"')) resolve(); });
    child.on('exit', code => reject(new Error('server exited ' + code + ' ' + out)));
  });
});
test.after(() => { child?.kill(); });

test('serves the page on localhost names only', async () => {
  assert.equal((await req('GET', '/')).status, 200);
  assert.equal((await req('GET', '/', { host: `localhost:${PORT}` })).status, 200);
  assert.equal((await req('GET', '/', { host: 'evil.example' })).status, 421);
  assert.equal((await req('GET', '/api/routines', { host: `rebound.evil.example:${PORT}` })).status, 421);
  const page = (await req('GET', '/')).text;
  assert.match(page, /ORCA/);
  assert.match(page, /https:\/\/make\.operio\.work/);
});

test('writes need a same-origin Origin', async () => {
  assert.equal((await req('POST', '/api/shell/unlock', { body: { confirm: true } })).status, 403);
  assert.equal((await post('/api/shell/unlock', { confirm: true }, 'http://evil.example')).status, 403);
  assert.equal((await post('/api/shell/unlock', { confirm: true }, `http://localhost:${PORT}`)).status, 403); // Host was 127.0.0.1
});

test('shells need a confirmation first', async () => {
  assert.equal((await req('GET', '/api/term/w1:p1')).status, 423);
  assert.equal((await post('/api/agents/new', { kind: 'shell', name: 'sh', folder: '~' })).status, 423);
  assert.equal((await post('/api/shell/unlock', {})).status, 400);
  const ok = await post('/api/shell/unlock', { confirm: true });
  assert.equal(ok.status, 200);
  assert.equal(ok.json.confirmed, true);
  assert.equal((await post('/api/shell/lock', {})).status, 200);
  assert.equal((await req('GET', '/api/shell/state')).json.confirmed, false);
});

test('a draft routine runs, reaches the agent, and waits for approval', async () => {
  const list = (await req('GET', '/api/routines')).json;
  assert.deepEqual(list.routines.map(r => [r.id, r.enabled]), [['review-reply-desk', false]]);
  assert.equal((await post('/api/routines/review-reply-desk/enable', { enabled: true })).json.enabled, true);
  assert.ok((await req('GET', '/api/routines')).json.routines[0].nextAt > Date.now());
  assert.equal((await post('/api/routines/review-reply-desk/schedule', { schedule: 'tomorrow' })).status, 400);
  assert.equal((await post('/api/routines/review-reply-desk/schedule', { schedule: '15 8 * * *' })).json.schedule, '15 8 * * *');

  const run = await post('/api/routines/review-reply-desk/run', {});
  assert.equal(run.status, 200, run.text);
  const out = run.json.output;
  assert.ok(out.startsWith(path.join(CFG, 'drafts', 'review-reply-desk')));

  // The prompt is delivered to the new agent once it is idle.
  const prompts = path.join(FAKE, 'prompts.jsonl');
  const sent = await until(() => fs.existsSync(prompts) && fs.readFileSync(prompts, 'utf8').trim().split('\n').map(JSON.parse));
  assert.equal(sent.length, 1);
  assert.equal(sent[0].pane, run.json.pane);
  assert.ok(sent[0].text.includes(out) && sent[0].text.includes('Review Reply Desk'));

  // Not approvable before the agent writes the draft.
  assert.equal((await post(`/api/routines/runs/${run.json.run}/decide`, { action: 'approve' })).status, 409);
  fs.writeFileSync(out, '# Draft replies\n');
  const ready = (await req('GET', '/api/routines')).json.runs.find(r => r.run === run.json.run);
  assert.equal(ready.state, 'ready');
  assert.equal((await req('GET', `/api/routines/runs/${run.json.run}`)).json.text, '# Draft replies\n');
  assert.equal((await post(`/api/routines/runs/${run.json.run}/decide`, { action: 'approve' })).json.state, 'approved');
  assert.equal((await post(`/api/routines/runs/${run.json.run}/decide`, { action: 'reject' })).status, 409);

  const states = fs.readFileSync(path.join(CFG, 'logs', 'routines.jsonl'), 'utf8').trim().split('\n').map(JSON.parse)
    .filter(l => l.run === run.json.run).map(l => l.state);
  assert.deepEqual(states, ['started', 'prompt_queued', 'draft_ready', 'approved']);
});

test('an on-demand routine has no schedule, cannot be given one, and runs when asked', async () => {
  fs.cpSync(path.join(ROOT, 'routines', 'showing-day-pack'), path.join(CFG, 'routines', 'showing-day-pack'), { recursive: true });
  const r = (await req('GET', '/api/routines')).json.routines.find(x => x.id === 'showing-day-pack');
  assert.equal(r.schedule, null);
  assert.equal(r.packSchedule, null);
  assert.equal(r.nextAt, null);
  assert.equal((await post('/api/routines/showing-day-pack/enable', { enabled: true })).status, 200);
  assert.equal((await req('GET', '/api/routines')).json.routines.find(x => x.id === 'showing-day-pack').nextAt, null);
  const bad = await post('/api/routines/showing-day-pack/schedule', { schedule: '0 9 * * *' });
  assert.equal(bad.status, 409);
  assert.equal(bad.json.error, 'on_demand');
  const run = await post('/api/routines/showing-day-pack/run', {});
  assert.equal(run.status, 200, run.text);
  assert.ok(run.json.output.startsWith(path.join(CFG, 'reports', 'showing-day-pack')));
});

test('VAPID keys are generated on first run, owner-only', () => {
  const f = path.join(CFG, 'vapid.json');
  assert.ok(JSON.parse(fs.readFileSync(f, 'utf8')).publicKey);
  assert.equal((fs.statSync(f).mode & 0o777).toString(8), '600');
});

test('the first agent on a fresh herdr opens a workspace for itself', async () => {
  const f = path.join(FAKE, 'state.json');
  const st = JSON.parse(fs.readFileSync(f, 'utf8'));
  fs.writeFileSync(f, JSON.stringify({ ...st, noWorkspace: true }));
  const r = await post('/api/agents/new', { kind: 'claude', name: 'first', folder: '~' });
  assert.equal(r.status, 200, r.text);
  assert.ok(r.json.pane);
  const ws = fs.readFileSync(path.join(FAKE, 'workspaces.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l));
  assert.equal(ws.length, 1);
  assert.equal(ws[0].cwd, HOME);
  assert.equal(JSON.parse(fs.readFileSync(f, 'utf8')).noWorkspace, undefined);
});

test("an agent's history is read once per state; after that only its screen", async () => {
  const f = path.join(FAKE, 'state.json');
  const st = JSON.parse(fs.readFileSync(f, 'utf8'));
  const pane = 'w1:p90';
  st.agents.push({ pane_id: pane, tab_id: 'w1:t90', terminal_id: 'term90', name: 'deep', agent: 'claude', agent_status: 'idle', state_change_seq: 5, cwd: HOME });
  fs.writeFileSync(f, JSON.stringify(st));
  await until(async () => (await req('GET', '/api/agents')).json?.agents?.some(a => a.pane === pane));
  const log = path.join(FAKE, 'reads.jsonl');
  const sources = () => fs.readFileSync(log, 'utf8').trim().split('\n').map(l => JSON.parse(l)).filter(r => r.pane === pane).map(r => r.source);
  const read = have => req('GET', `/api/agents/${encodeURIComponent(pane)}/read?lines=40${have ? '&have=1' : ''}`);
  assert.equal((await read(false)).status, 200);
  assert.equal((await read(true)).status, 200);
  assert.deepEqual(sources(), ['recent', 'visible'], 'same state + have=1 reads only the screen');
  assert.equal((await read(false)).status, 200);
  assert.equal(sources().at(-1), 'recent', 'without have=1 the history is read again');
  const st2 = JSON.parse(fs.readFileSync(f, 'utf8'));
  st2.agents.find(a => a.pane_id === pane).state_change_seq = 6;
  fs.writeFileSync(f, JSON.stringify(st2));
  await until(async () => (await req('GET', '/api/agents')).json?.agents?.find(a => a.pane === pane)?.seq === 6);
  assert.equal((await read(true)).status, 200);
  assert.equal(sources().at(-1), 'recent', 'a new state reads the history again');
});

test('/api/meta reports the panel version', async () => {
  const r = await req('GET', '/api/meta');
  assert.deepEqual(r.json.view, { mode: 'operator', canSwitch: true }); // free panel: operator view, client view on request
  assert.equal(r.status, 200);
  assert.equal(r.json.version, require('../package.json').version);
});

test("a Claude agent's model is switched from its card, only while it is free", async () => {
  const f = path.join(FAKE, 'state.json');
  const st = JSON.parse(fs.readFileSync(f, 'utf8'));
  st.agents.push(
    { pane_id: 'w1:p91', tab_id: 'w1:t91', terminal_id: 'term91', name: 'free', agent: 'claude', agent_status: 'idle', cwd: HOME },
    { pane_id: 'w1:p92', tab_id: 'w1:t92', terminal_id: 'term92', name: 'busy', agent: 'claude', agent_status: 'working', cwd: HOME },
    { pane_id: 'w1:p93', tab_id: 'w1:t93', terminal_id: 'term93', name: 'other', agent: 'codex', agent_status: 'idle', cwd: HOME },
  );
  fs.writeFileSync(f, JSON.stringify(st));
  await until(async () => (await req('GET', '/api/agents')).json?.agents?.some(a => a.pane === 'w1:p93'));
  const model = (pane, m) => post(`/api/agents/${encodeURIComponent(pane)}/model`, { model: m });
  assert.deepEqual((await req('GET', '/api/meta')).json.models.claude.includes('sonnet'), true);
  assert.equal((await model('w1:p91', 'not-a-model')).status, 400);
  assert.equal((await model('w1:p92', 'sonnet')).json.error, 'busy');
  assert.equal((await model('w1:p93', 'sonnet')).json.error, 'no_models');
  const ok = await model('w1:p91', 'sonnet');
  assert.equal(ok.status, 200);
  const sent = fs.readFileSync(path.join(FAKE, 'prompts.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l)).filter(p => p.pane === 'w1:p91');
  assert.deepEqual(sent.map(p => p.text), ['/model sonnet']);
  const agents = (await req('GET', '/api/agents')).json.agents;
  assert.equal(agents.find(a => a.pane === 'w1:p91').model, 'sonnet');
  assert.equal(agents.find(a => a.pane === 'w1:p92').model, null);
});

test('/api/agents: an unchanged list answers 304 to its ETag, a changed one 200 with a new tag', async () => {
  let first, again;
  await until(async () => {
    first = await req('GET', '/api/agents');
    again = await req('GET', '/api/agents', { extra: { 'If-None-Match': first.headers.etag } });
    return again.status === 304;
  });
  assert.equal(first.status, 200);
  assert.match(first.headers.etag, /^"[\w-]{22}"$/);
  assert.equal(typeof first.json.now, 'number');
  assert.equal(again.text, '');
  assert.equal(again.headers.etag, first.headers.etag);
  const stale = await req('GET', '/api/agents', { extra: { 'If-None-Match': '"not-this-one"' } });
  assert.equal(stale.status, 200);
  assert.ok(Array.isArray(stale.json.agents));
});

test('LLM keys: set writes llm.env 0600, the API and log never carry the value, unset, apply refuses while an agent works', async () => {
  const KEY = 'sk-test-abcdefghijklmnop1234'; // the shape of a key, not one
  const f = path.join(CFG, 'llm.env');
  let r = await req('GET', '/api/llm');
  assert.equal(r.status, 200);
  assert.deepEqual(r.json.keys, []);
  assert.equal(r.json.demo, false);
  assert.equal(r.json.file, '~/.config/operio-orca/llm.env');
  // Writes need a same-origin Origin, like every other write.
  assert.equal((await req('POST', '/api/llm/set', { body: { name: 'ANTHROPIC_API_KEY', value: KEY } })).status, 403);
  assert.ok(!fs.existsSync(f));

  r = await post('/api/llm/set', { name: 'ANTHROPIC_API_KEY', value: KEY + '\n' });
  assert.equal(r.status, 200, r.text);
  assert.deepEqual(r.json.keys, [{ name: 'ANTHROPIC_API_KEY', hint: '****1234' }]);
  assert.equal((fs.statSync(f).mode & 0o777).toString(8), '600');
  assert.match(fs.readFileSync(f, 'utf8'), new RegExp(`^ANTHROPIC_API_KEY=${KEY}$`, 'm'), 'one trailing newline dropped');
  assert.equal((await post('/api/llm/set', { name: 'bad name', value: KEY })).json.error, 'llm_bad_name');
  assert.equal((await post('/api/llm/set', { name: 'OPENAI_API_KEY', value: '' })).json.error, 'llm_empty');
  assert.equal((await post('/api/llm/set', { name: 'OPENAI_API_KEY', value: 'two words' })).json.error, 'llm_bad_value');
  assert.equal((await post('/api/llm/set', { name: 'OPENAI_BASE_URL', value: 'http://127.0.0.1:11434/v1' })).status, 200);
  r = await req('GET', '/api/llm');
  assert.deepEqual(r.json.keys, [{ name: 'ANTHROPIC_API_KEY', hint: '****1234' }, { name: 'OPENAI_BASE_URL', hint: '****4/v1' }]);
  assert.doesNotMatch(r.text, new RegExp(KEY), 'values never come back');
  await until(() => serverLog.includes('"event":"llm.set"'));
  assert.doesNotMatch(serverLog, new RegExp(KEY), 'the value is not in the server log');

  // Apply: an agent is still working (from the model test), so nothing is restarted.
  r = await post('/api/llm/apply', {});
  assert.equal(r.status, 409, r.text);
  assert.equal(r.json.error, 'busy');
  assert.ok(r.json.agents.includes('busy'), `names the agent: ${r.text}`);
  // All idle: the CLI runs; this herdr is the fake and was not started by ORCA (no pid), so it says so.
  const stf = path.join(FAKE, 'state.json');
  const st = JSON.parse(fs.readFileSync(stf, 'utf8'));
  st.agents.forEach(a => { a.agent_status = 'idle'; });
  fs.writeFileSync(stf, JSON.stringify(st));
  await until(async () => !(await req('GET', '/api/agents')).json.agents.some(a => a.status === 'working' || a.status === 'blocked'));
  r = await post('/api/llm/apply', {});
  assert.equal(r.status, 200, r.text);
  assert.equal(r.json.result, 'not_managed');
  assert.match(r.json.detail, /no pid on record/);

  r = await post('/api/llm/unset', { name: 'ANTHROPIC_API_KEY' });
  assert.equal(r.status, 200, r.text);
  assert.deepEqual(r.json.keys, [{ name: 'OPENAI_BASE_URL', hint: '****4/v1' }]);
  assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /ANTHROPIC_API_KEY/);
  assert.equal((await post('/api/llm/unset', { name: 'ANTHROPIC_API_KEY' })).status, 200, 'unset is idempotent');
  assert.equal((await post('/api/llm/unset', { name: 'nope' })).json.error, 'llm_bad_name');
  assert.equal((fs.statSync(f).mode & 0o777).toString(8), '600');
});

test('the map order is saved and comes back with the agents', async () => {
  assert.equal((await post('/api/map/order', { order: ['w1:t2', 'w1:t1', 'w1:t2'] })).status, 200);
  const r = await req('GET', '/api/agents');
  assert.deepEqual(r.json.mapOrder, ['w1:t2', 'w1:t1']); // duplicates dropped, order kept
  assert.equal((await post('/api/map/order', { order: ['not a tab'] })).status, 400);
  assert.equal((await post('/api/map/order', { order: 'w1:t1' })).status, 400);
});

test('renaming a workspace or tab checks the id and the name before calling herdr', async () => {
  assert.equal((await post('/api/workspaces/w1/rename', { label: 'bad/name' })).json.error, 'bad_name');
  assert.equal((await post('/api/workspaces/nope/rename', { label: 'Office' })).json.error, 'bad_request');
  assert.equal((await post('/api/tabs/w1/rename', { label: 'Office' })).json.error, 'bad_request'); // a workspace id is not a tab id
});

test('a new agent can start on a model; a model its kind does not take is refused', async () => {
  const bad = await post('/api/agents/new', { name: 'm-bad', kind: 'claude', folder: '~', tab: 'new', model: 'gpt' });
  assert.equal(bad.status, 400);
  const other = await post('/api/agents/new', { name: 'm-other', kind: 'codex', folder: '~', tab: 'new', model: 'opus' });
  assert.equal(other.status, 400);
});

test('the free panel has no team chat: no API, nothing in the agents list', async () => {
  assert.equal((await req('GET', '/api/chat/room')).status, 404);
  assert.equal((await post('/api/chat/room', { text: 'hi' })).status, 404);
  const r = await req('GET', '/api/agents');
  assert.equal(r.status, 200);
  assert.equal(r.json.chat, null);
});

test('skills (free panel): the bundled gallery, install and remove a skill, journal entries', async () => {
  let r = await req('GET', '/api/skills');
  assert.equal(r.status, 200);
  assert.equal(r.json.mode, 'local');
  assert.equal(r.json.canRequest, false);
  assert.ok(r.json.items.some(i => i.key === 'review-reply-drafts' && i.installed === null && i.source === 'bundled'));
  assert.equal((await req('POST', '/api/skills/install', { body: { key: 'review-reply-drafts' } })).status, 403, 'writes need the Origin');
  r = await post('/api/skills/install', { key: 'review-reply-drafts' });
  assert.equal(r.status, 200, r.text);
  assert.equal(r.json.version, 1);
  const link = path.join(HOME, '.claude', 'skills', 'review-reply-drafts');
  assert.equal(fs.readlinkSync(link), path.join(CFG, 'skills', 'review-reply-drafts'));
  r = await req('GET', '/api/skills?lang=es');
  const it = r.json.items.find(i => i.key === 'review-reply-drafts');
  assert.deepEqual(it.installed, { version: 1 });
  assert.match(it.name, /reseñas/);
  assert.equal((await post('/api/skills/install', { key: 'nope' })).status, 404);
  assert.equal((await post('/api/skills/install', { key: '../x' })).status, 404);
  assert.equal((await post('/api/skills/request', { key: 'review-reply-drafts' })).status, 404, 'only ORCA Host answers requests');
  r = await post('/api/skills/remove', { key: 'review-reply-drafts' });
  assert.deepEqual(r.json, { ok: true, removed: true });
  assert.ok(!fs.existsSync(link));
  const day = fs.readdirSync(path.join(CFG, 'journal')).filter(f => f.endsWith('.jsonl')).sort().pop();
  const events = fs.readFileSync(path.join(CFG, 'journal', day), 'utf8').trim().split('\n').map(l => JSON.parse(l).event);
  assert.ok(events.includes('skill.install') && events.includes('skill.remove'));
});

test('knowledge (free panel): upload text and base64, list, test search, remove; journal has path + bytes, never content', async () => {
  let r = await req('GET', '/api/kb');
  assert.equal(r.status, 200);
  assert.deepEqual([r.json.mode, r.json.canWrite, r.json.files, r.json.status.semantic], ['local', true, [], { on: false, why: 'free' }]);
  assert.equal((await req('POST', '/api/kb/upload', { body: { path: 'a.md', text: 'x' } })).status, 403, 'writes need the Origin');
  r = await post('/api/kb/upload', { path: 'prices/menu.md', text: '# Menu\n\nTacos al pastor 25 MXN — the secret salsa recipe.\n' });
  assert.equal(r.status, 200, r.text);
  assert.deepEqual([r.json.ok, r.json.status, r.json.chunks, r.json.collection], [true, 'indexed', 1, 'prices']);
  r = await post('/api/kb/upload', { path: 'hours.txt', base64: Buffer.from('Open 9 to 21, closed Sunday.\n').toString('base64') });
  assert.equal(r.json.status, 'indexed');
  // A big upload (over the usual 16 KB body limit) goes through.
  r = await post('/api/kb/upload', { path: 'faq.md', text: 'Question about parking. '.repeat(3000) });
  assert.equal(r.status, 200, r.text);
  assert.equal((await post('/api/kb/upload', { path: '../x.md', text: 'x' })).json.error, 'bad_path');
  assert.equal((await post('/api/kb/upload', { path: 'x.exe', text: 'x' })).json.error, 'bad_type');
  assert.equal((await post('/api/kb/upload', { path: 'x.md' })).status, 400);

  r = await req('GET', '/api/kb');
  assert.deepEqual(r.json.files.map(f => f.path), ['faq.md', 'hours.txt', 'prices/menu.md']);
  assert.deepEqual(r.json.status.collections, ['prices']);
  r = await req('GET', '/api/kb/search?q=' + encodeURIComponent('price of tacos') + '&n=2');
  assert.equal(r.status, 200);
  assert.equal(r.json.results[0].source, 'prices/menu.md');
  assert.equal(r.json.results[0].lines, '1-3');
  assert.equal((await req('GET', '/api/kb/search?q=')).json.error, 'empty_query');
  assert.ok(fs.lstatSync(path.join(HOME, '.claude', 'skills', 'business-knowledge')).isSymbolicLink(), 'the first document installs business-knowledge');

  r = await post('/api/kb/remove', { path: 'prices/menu.md' });
  assert.deepEqual(r.json, { ok: true, removed: true });
  assert.deepEqual((await post('/api/kb/remove', { path: 'prices/menu.md' })).json, { ok: true, removed: false });
  const day = fs.readdirSync(path.join(CFG, 'journal')).filter(f => f.endsWith('.jsonl')).sort().pop();
  const lines = fs.readFileSync(path.join(CFG, 'journal', day), 'utf8').trim().split('\n').map(l => JSON.parse(l));
  const adds = lines.filter(e => e.event === 'kb.add');
  assert.deepEqual(adds.map(e => [e.path, e.bytes]), [['prices/menu.md', 60], ['hours.txt', 29], ['faq.md', 72000]]);
  assert.ok(lines.some(e => e.event === 'kb.remove' && e.path === 'prices/menu.md'));
  assert.ok(!JSON.stringify(lines).includes('secret salsa'), 'document content never goes to the journal');
  assert.ok(!serverLog.includes('secret salsa'), '… nor to the log');
});

test('knowledge access: admins limit a collection to tags or names; the test search previews an agent; kb search inside an agent is scoped', async () => {
  const { spawnSync } = require('child_process');
  assert.equal((await post('/api/kb/upload', { path: 'team/staff.md', text: '# Staff\n\nThe staff rota: Ana opens on Monday.\n' })).status, 200);
  assert.equal((await post('/api/kb/upload', { path: 'prices/list.md', text: '# Prices\n\nStaff discount 10 percent on tacos.\n' })).status, 200);
  // Two agents; sable's pane shell is this test process, so a command it runs is "inside sable".
  const f = path.join(FAKE, 'state.json');
  const st = JSON.parse(fs.readFileSync(f, 'utf8'));
  st.agents.push({ pane_id: 'w1:p77', tab_id: 'w1:t77', terminal_id: 'term77', name: 'sable', agent: 'claude', agent_status: 'idle', cwd: HOME, shell_pid: process.pid, agent_session: { value: 'session-sable' } });
  st.agents.push({ pane_id: 'w1:p78', tab_id: 'w1:t78', terminal_id: 'term78', name: 'otto', agent: 'claude', agent_status: 'idle', cwd: HOME });
  fs.writeFileSync(f, JSON.stringify(st));
  await until(async () => (await req('GET', '/api/agents')).json?.agents?.some(a => a.pane === 'w1:p78'));
  assert.equal((await post('/api/agents/w1%3Ap77/tags', { tags: ['front'] })).status, 200);

  let r = await req('GET', '/api/kb/access');
  assert.equal(r.status, 200);
  assert.equal(r.json.canWrite, true);
  assert.deepEqual(r.json.access, { collections: {} });
  assert.deepEqual(r.json.collections, ['prices', 'team']);
  assert.deepEqual(r.json.agents.find(a => a.pane === 'w1:p77'), { name: 'sable', pane: 'w1:p77', tags: ['front'] });
  assert.ok(r.json.tags.includes('front'));

  assert.equal((await req('POST', '/api/kb/access', { body: { collection: 'team', tags: ['front'] } })).status, 403, 'writes need the Origin');
  assert.equal((await post('/api/kb/access', { collection: '../x', tags: ['front'] })).json.error, 'bad_collection');
  assert.equal((await post('/api/kb/access', { collection: 'team', tags: ['two words'] })).json.error, 'bad_access');
  r = await post('/api/kb/access', { collection: 'team', tags: ['front'] });
  assert.equal(r.status, 200, r.text);
  assert.deepEqual(r.json.rule, { agents: [], tags: ['front'] });
  assert.equal((fs.statSync(path.join(CFG, 'kb-access.json')).mode & 0o777).toString(8), '600');

  const q = (as, extra = '') => req('GET', `/api/kb/search?n=5&q=staff${as ? '&as=' + encodeURIComponent(as) : ''}${extra}`);
  r = await q('w1:p77');
  assert.deepEqual(r.json.scope, { agent: { name: 'sable', pane: 'w1:p77' }, collections: 'all', denied: [] });
  assert.ok(r.json.results.some(x => x.source === 'team/staff.md'));
  r = await q('otto');
  assert.deepEqual(r.json.scope.denied, ['team']);
  assert.ok(r.json.results.length && r.json.results.every(x => !x.source.startsWith('team/')), r.text);
  assert.ok((await q(null)).json.results.some(x => x.source === 'team/staff.md'), 'without as: everything');
  assert.equal((await q('w1:p78', '&collection=team')).status, 403);
  assert.equal((await q('nobody')).status, 404);

  // `operio-orca kb search` run inside sable asks the agent socket (pid → pane) and is scoped.
  const kbSearch = (...args) => spawnSync(process.execPath, [path.join(ROOT, 'lib', 'kb-cli.js'), 'search', CFG, ROOT, ...args], { env: { PATH: process.env.PATH, HOME }, encoding: 'utf8', timeout: 20000 });
  let c = kbSearch('staff', '--json');
  assert.equal(c.status, 0, c.stderr);
  let j = JSON.parse(c.stdout);
  assert.deepEqual(j.scope, { agent: { name: 'sable', pane: 'w1:p77' }, collections: 'all', denied: [], checked: true });
  assert.ok(j.results.some(x => x.source === 'team/staff.md'));
  await post('/api/kb/access', { collection: 'team', agents: ['otto'], tags: [] });
  c = kbSearch('staff');
  assert.equal(c.status, 0, c.stderr);
  assert.ok(!c.stdout.includes('team/staff.md'), c.stdout);
  assert.match(c.stdout, /searched only the folders this agent may use/);
  c = kbSearch('staff', '--collection', 'team');
  assert.notEqual(c.status, 0);
  assert.match(c.stderr, /may not search the folder "team"/);

  r = await post('/api/kb/access', { collection: 'team', agents: [], tags: [] });
  assert.equal(r.json.rule, null);
  assert.deepEqual(r.json.access, { collections: {} });
  const rule = await req('GET', '/api/context-rule');
  assert.equal(rule.status, 200);
  assert.deepEqual(rule.json.triggers, { commit: false, todos: false, tests: false, phase: false });
  const savedRule = await post('/api/context-rule', { triggers: { commit: true, todos: true, tests: true, phase: true }, minTokens: 900000, debounceMin: 90, focus: 'editable?' });
  assert.equal(savedRule.json.minTokens, 80000);
  assert.equal(savedRule.json.debounceMin, 10);
  assert.equal(savedRule.json.focus, require('../lib/context').DEFAULT_FOCUS);
  assert.deepEqual(savedRule.json.triggers, { commit: true, todos: true, tests: true, phase: true });
  const agentSock = require('../lib/config').load({ ...process.env, HOME, OPERIO_ORCA_CONFIG_DIR: CFG }).AGENT_SOCK;
  const phase = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'operio-orca-send'), 'phase', 'review'], { encoding: 'utf8', env: { ...process.env, HOME, OPERIO_ORCA_CONFIG_DIR: CFG, OPERIO_ORCA_AGENT_SOCK: agentSock } });
  assert.equal(phase.status, 0, phase.stderr);
  assert.match(phase.stdout, /ORCA phase marked: review/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(CFG, 'state.json'), 'utf8')).contextPhases['session-sable'].name, 'review');
  const compact = await post('/api/agents/w1%3Ap77/compact', {});
  assert.equal(compact.status, 200, compact.text);
  const prompts = fs.readFileSync(path.join(FAKE, 'prompts.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
  assert.ok(prompts.some(x => x.pane === 'w1:p77' && x.text === '/compact ' + require('../lib/context').DEFAULT_FOCUS));
  const day = fs.readdirSync(path.join(CFG, 'journal')).filter(x => x.endsWith('.jsonl')).sort().pop();
  const acc = fs.readFileSync(path.join(CFG, 'journal', day), 'utf8').trim().split('\n').map(l => JSON.parse(l)).filter(e => e.event === 'kb.access');
  assert.deepEqual(acc.map(e => [e.collection, e.agents, e.tags]), [['team', 0, 1], ['team', 1, 0], ['team', 0, 0]]);
  assert.ok(!JSON.stringify(acc).includes('otto'), 'counts only, not the names');
});

test('saved agents start with their own arguments: instructions, tool limits, MCP servers', async () => {
  const id = 'arg-check';
  assert.equal((await post('/api/profiles', { id, create: true, kind: 'claude', folder: '~', instructions: 'Check the args.', tools: { builtin: 'readonly' } })).status, 200);
  const r = await post('/api/profiles/start', { id });
  assert.equal(r.status, 200, r.text);
  await until(async () => JSON.parse(fs.readFileSync(path.join(FAKE, 'state.json'), 'utf8')).agents.some(a => a.pane_id === r.json.pane && a.start_args));
  const ag = JSON.parse(fs.readFileSync(path.join(FAKE, 'state.json'), 'utf8')).agents.find(a => a.pane_id === r.json.pane);
  assert.ok(ag.start_args.includes('--append-system-prompt-file'), JSON.stringify(ag.start_args));
  assert.ok(ag.start_args.includes('--tools'), 'read-only limit reaches Claude');
});

test('starter agents: listed per language, one tap installs their skills and saves them, then they leave the list', async () => {
  const get = async lang => (await req('GET', '/api/profiles?lang=' + lang)).json;
  const es = (await get('es')).starters.find(s => s.id === 'writer');
  assert.equal(es.label, 'Redactor');
  assert.equal(es.added, false);
  assert.equal((await post('/api/profiles/starter', { id: 'nope' })).status, 404);
  assert.equal((await req('POST', '/api/profiles/starter', { origin: 'http://evil.example', body: { id: 'writer' } })).status, 403);
  const r = await post('/api/profiles/starter', { id: 'writer', lang: 'es' });
  assert.equal(r.status, 200);
  const p = r.json.profile;
  assert.deepEqual([p.id, p.label, p.kind, p.skills], ['writer', 'Redactor', 'claude', ['template-fill', 'business-knowledge']]);
  assert.ok(fs.existsSync(path.join(CFG, 'skills', 'template-fill', 'SKILL.md')), 'its skill is installed');
  assert.equal((await get('en')).starters.find(s => s.id === 'writer').added, true);
  assert.equal((await post('/api/profiles/starter', { id: 'writer' })).status, 409, 'never overwrites a saved agent');
  assert.equal((await post('/api/profiles/delete', { id: 'writer' })).status, 200);
});

test('industry packs: the CLI adds one (with its skill), the panel lists it, Install saves agents, files and routines (off) once', async () => {
  const { execFileSync } = require('child_process');
  const out = execFileSync(process.execPath, [path.join(ROOT, 'lib', 'packs-cli.js'), 'add', CFG], { env: { ...process.env, HOME }, input: fs.readFileSync(path.join(__dirname, 'fixtures', 'demo-pack.json')) }).toString();
  assert.match(out, /added demo-bakery v1 \(2 files, skills: test-cakes\)/);
  const list = async () => (await req('GET', '/api/profiles?lang=es')).json.packs;
  const [pk] = await list();
  assert.deepEqual([pk.id, pk.name, pk.installed, pk.agents.length, pk.routines.length, pk.templates], ['demo-bakery', 'Panaderías (paquete de prueba)', false, 2, 1, 1]);
  assert.equal((await req('POST', '/api/profiles/pack', { origin: 'http://evil.example', body: { id: 'demo-bakery' } })).status, 403);
  assert.equal((await post('/api/profiles/pack', { id: 'nope' })).status, 404);
  const r = await post('/api/profiles/pack', { id: 'demo-bakery', lang: 'es' });
  assert.equal(r.status, 200);
  assert.deepEqual([r.json.agents, r.json.routines, r.json.files], [['bk-communicator', 'bk-quotes'], ['bk-orders-due'], 2]);
  const prof = (await req('GET', '/api/profiles')).json.profiles.find(p => p.id === 'bk-quotes');
  assert.equal(prof.label, 'Cotizaciones');
  assert.ok(prof.skills.includes('test-cakes'), 'the skill the pack brought is on the agent');
  const have = new Set((await req('GET', '/api/profiles')).json.skills.map(s => s.key));
  assert.ok(prof.skills.every(k => have.has(k)), 'only skills this panel has');
  assert.ok(fs.existsSync(path.join(HOME, 'orca-desk', 'demo-bakery', 'templates', 'cake-quote.md')));
  assert.ok(fs.existsSync(path.join(CFG, 'routines', 'bk-orders-due', 'routine.json')));
  const rt = (await req('GET', '/api/routines')).json.routines.find(x => x.id === 'bk-orders-due');
  assert.equal(rt.enabled, false);
  const again = await post('/api/profiles/pack', { id: 'demo-bakery' });
  assert.deepEqual([again.json.agents, again.json.kept.length, again.json.files, again.json.routines], [[], 2, 0, []]);
  assert.equal((await list())[0].installed, true);
  for (const id of ['bk-communicator', 'bk-quotes']) await post('/api/profiles/delete', { id });
});

test('web browser: status in the Tools API, off by default; the panel endpoint checks its input', async () => {
  const origin = `http://${BASE}`;
  const v = await req('GET', '/api/tools');
  assert.equal(v.status, 200);
  assert.equal(v.json.browser.enabled, false);
  assert.equal((await req('POST', '/api/browser', { origin, body: { action: 'test', url: 'file:///etc/passwd' } })).status, 400);
  assert.equal((await req('POST', '/api/browser', { origin, body: { action: 'fly' } })).status, 400);
  assert.equal((await req('POST', '/api/browser', { body: { action: 'on' } })).status, 403, 'cross-origin write refused');
  const off = await req('POST', '/api/browser', { origin, body: { action: 'off' } });
  assert.equal(off.status, 200);
  assert.match(off.json.output, /already off/);
  // The built-in tool cannot be written or removed through the generic Tools API.
  assert.equal((await req('POST', '/api/tools', { origin, body: { id: 'web-browser', type: 'stdio', command: '/bin/sh' } })).status, 409);
  assert.equal((await req('POST', '/api/tools/delete', { origin, body: { id: 'web-browser' } })).status, 409);
});

test('web browser approvals: an agent asks over its socket, the panel shows it, a person answers', async () => {
  // Runs after the knowledge test: sable's pane shell is this test process.
  const sock = require('../lib/config').load({ ...process.env, HOME, OPERIO_ORCA_CONFIG_DIR: CFG }).AGENT_SOCK;
  const sockReq = (method, p, body) => new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const r = http.request({ socketPath: sock, method, path: p, headers: data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {} }, res => {
      let buf = ''; res.on('data', c => { buf += c; }); res.on('end', () => resolve({ status: res.statusCode, json: JSON.parse(buf || '{}') }));
    });
    r.on('error', reject); if (data) r.write(data); r.end();
  });
  const ask = { pid: process.pid, tool: 'browser_click', element: 'Submit', real: 'button "Send"', url: 'https://shop.example.com/contact', title: 'Contact',
    fields: [{ label: 'Name', value: 'Ana' }, { label: 'Password', value: 'leaked?', hidden: true }] };
  // Read-only level: agents cannot ask at all.
  const bfile = path.join(CFG, 'browser', 'browser.json');
  fs.mkdirSync(path.dirname(bfile), { recursive: true });
  fs.writeFileSync(bfile, JSON.stringify({ enabled: true, level: 'read', executable: process.execPath, engine: '0' }));
  assert.equal((await sockReq('POST', '/browser/ask', ask)).status, 403);
  assert.equal((await post('/api/browser', { action: 'forms', on: true })).status, 200);
  assert.equal(JSON.parse(fs.readFileSync(bfile, 'utf8')).level, 'forms');

  const shot = path.join(CFG, 'runs', 'sable', 'shots', 'approval-1.png');
  fs.mkdirSync(path.dirname(shot), { recursive: true });
  fs.writeFileSync(shot, Buffer.from('89504e470d0a1a0a', 'hex'));
  const made = await sockReq('POST', '/browser/ask', { ...ask, shot });
  assert.equal(made.status, 200);
  const outside = await sockReq('POST', '/browser/ask', { ...ask, shot: '/etc/hostname' });
  const third = await sockReq('POST', '/browser/ask', ask);
  assert.equal(third.status, 200);
  assert.equal((await sockReq('POST', '/browser/ask', ask)).status, 429, 'three pending at most');
  assert.equal((await sockReq('POST', '/browser/ask', { ...ask, pid: 1 })).status, 403, 'only agents ask');

  const list = (await req('GET', '/api/agents')).json.browserAsks;
  const card = list.find(x => x.id === made.json.id);
  assert.equal(card.name, 'sable');
  assert.equal(card.tool, 'click');
  assert.equal(card.hasShot, true);
  assert.equal(card.shot, undefined, 'the file path never reaches the page');
  assert.equal(card.fields[1].value, '••••••');
  assert.equal(list.find(x => x.id === outside.json.id).hasShot, false, 'a screenshot outside ORCA is ignored');
  const img = await req('GET', '/api/browser/shot?id=' + made.json.id);
  assert.equal(img.status, 200);

  assert.equal((await sockReq('GET', `/browser/ask?id=${made.json.id}&pid=${process.pid}`)).json.state, 'pending');
  assert.equal((await req('POST', '/api/browser/approve', { body: { id: made.json.id } })).status, 403, 'writes need the Origin');
  assert.equal((await post('/api/browser/approve', { id: made.json.id })).status, 200);
  assert.equal((await sockReq('GET', `/browser/ask?id=${made.json.id}&pid=${process.pid}`)).json.state, 'approved');
  assert.equal((await post('/api/browser/approve', { id: made.json.id })).status, 404, 'answered once');
  assert.equal((await post('/api/browser/decline', { id: outside.json.id })).status, 200);
  assert.equal((await sockReq('GET', `/browser/ask?id=${outside.json.id}&pid=${process.pid}`)).json.state, 'declined');
  assert.ok(!(await req('GET', '/api/agents')).json.browserAsks.some(x => x.id === made.json.id || x.id === outside.json.id));
  await post('/api/browser/decline', { id: third.json.id });
  await post('/api/browser', { action: 'forms', on: false });
  fs.rmSync(path.join(CFG, 'browser'), { recursive: true, force: true });
});

test('a routine that asks for the web browser starts Claude with it, its read and form tools pre-allowed', async () => {
  fs.cpSync(path.join(ROOT, 'routines', 'website-profile-check'), path.join(CFG, 'routines', 'website-profile-check'), { recursive: true });
  const { createTools } = require('../lib/tools');
  const { createBrowser } = require('../lib/browser');
  createTools({ configDir: CFG }).put(createBrowser({ configDir: CFG, appDir: ROOT }).toolEntry(), { builtin: true });
  const r = await post('/api/routines/website-profile-check/run', {});
  assert.equal(r.status, 200, r.text);
  const pane = r.json.pane;
  await until(async () => JSON.parse(fs.readFileSync(path.join(FAKE, 'state.json'), 'utf8')).agents.some(a => a.pane_id === pane && a.start_args));
  const args = JSON.parse(fs.readFileSync(path.join(FAKE, 'state.json'), 'utf8')).agents.find(a => a.pane_id === pane).start_args;
  const mcp = args[args.indexOf('--mcp-config') + 1];
  assert.ok(mcp && JSON.parse(fs.readFileSync(mcp, 'utf8')).mcpServers['web-browser'], JSON.stringify(args));
  const allow = args[args.indexOf('--allowedTools') + 1].split(',');
  assert.ok(allow.includes('mcp__web-browser__browser_navigate') && allow.includes('mcp__web-browser__browser_click'));
  assert.ok(!allow.some(x => /evaluate|run_code|file_upload/.test(x)));
});

test('automations: an n8n instance set up in Admin shows its tagged workflows as cards', async () => {
  const { startFakeN8n } = require('./fixtures/fake-n8n');
  const n8n = await startFakeN8n({ key: 'n8n-secret-key-9876' });
  try {
    assert.equal((await post('/api/automations', { name: 'Ops', url: n8n.url, key: 'x' })).status, 400);
    const r = await post('/api/automations', { name: 'Ops', url: n8n.url, key: n8n.key });
    assert.equal(r.status, 200);
    assert.equal(r.json.instance.ok, true);
    assert.equal(r.json.instance.hint, '****9876');
    const list = await req('GET', '/api/automations');
    assert.equal(list.json.instances.length, 1);
    const ag = await req('GET', '/api/agents');
    const cards = ag.json.automations.cards.filter(c => c.kind !== 'routine');
    assert.equal(cards.length, 3);
    // Routines show in the same box, one card each.
    const rts = ag.json.automations.cards.filter(c => c.kind === 'routine');
    assert.ok(rts.length >= 1 && rts.every(c => c.id.startsWith('rt:') && c.instance === 'routines'));
    assert.equal((await req('GET', '/api/automations/runs?card=' + encodeURIComponent(rts[0].id))).status, 200);
    assert.equal((await post('/api/automations/seen', { card: rts[0].id, run: '20260101-000000-abcd' })).status, 404);
    assert.equal(cards.filter(c => c.status === 'blocked').length, 2);
    const failed = cards.find(c => c.reason === 'failed');
    const runs = await req('GET', '/api/automations/runs?card=' + encodeURIComponent(failed.id));
    assert.equal(runs.status, 200);
    assert.match(runs.json.error.message, /mail server/);
    assert.equal((await req('GET', '/api/automations/runs?card=n8n:zzzzzz:x')).status, 404);
    assert.equal((await post('/api/automations/seen', { card: failed.id })).status, 200);
    const after = await req('GET', '/api/agents');
    assert.equal(after.json.automations.cards.find(c => c.id === failed.id).reason, 'failedSeen');
    assert.equal((await post('/api/automations/delete', { id: r.json.instance.id })).status, 200);
    assert.equal((await req('GET', '/api/agents')).json.automations.cards.filter(c => c.kind !== 'routine').length, 0);
    const file = fs.readFileSync(path.join(CFG, 'automations.json'), 'utf8');
    assert.ok(!file.includes(n8n.key), 'a removed instance takes its key with it');
    assert.ok(!serverLog.includes(n8n.key), 'the key is never logged');
    assert.ok(!fs.readFileSync(path.join(CFG, 'journal', fs.readdirSync(path.join(CFG, 'journal')).find(f => f.endsWith('.jsonl')) || ''), 'utf8').includes(n8n.key));
  } finally { await n8n.close(); }
});
