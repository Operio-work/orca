'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
let DatabaseSync = null;
try { ({ DatabaseSync } = require('node:sqlite')); } catch { /* Node 20: OpenCode Reader uses the screen */ }
const { createReaders } = require('../lib/readers');
const codex = require('../lib/readers/codex');

const FX = path.join(__dirname, 'fixtures', 'readers');
const CODEX_FILE = path.join(FX, 'codex', 'rollout-2026-12-10T09-00-00-0aaa0000-0000-7000-8000-000000000001.jsonl');
const json = f => JSON.parse(fs.readFileSync(path.join(FX, f), 'utf8'));
const tmp = p => fs.mkdtempSync(path.join(os.tmpdir(), p));
const line = (o, ordinal) => JSON.stringify({ timestamp: '2026-12-10T14:05:00.000Z', ordinal, ...o }) + '\n';
const item = (it, ordinal) => line({ type: 'event_msg', payload: { type: 'item_completed', turn_id: 't9', item: it } }, ordinal);

function env(extra = {}) {
  return createReaders({
    claudeProjects: path.join(FX, 'none'), opencodeDb: path.join(FX, 'none.db'),
    state: { codexSessions: {} }, saveState() {}, expandHome: p => p, codexHomes: () => [], born: () => null, ...extra,
  });
}

// ── Codex ────────────────────────────────────────────────────────────────────
test('codex: golden blocks and context from a rollout', () => {
  const r = codex.createReader().read({ session: 's1' }, { file: CODEX_FILE });
  const want = json('codex/expected.json');
  assert.deepEqual(r.blocks, want.blocks);
  assert.deepEqual(r.ctx, want.ctx);
  assert.match(r.rev, /^s1:\d+:\d+$/);
});

test('codex: never forwards tool output, reasoning, injected context or the compaction body', () => {
  const r = codex.createReader().read({ session: 's1' }, { file: CODEX_FILE });
  const all = JSON.stringify(r.blocks);
  for (const secret of ['SECRET-OUTPUT', 'hidden', 'injected context', 'old text that must not show', 'unified_diff']) assert.ok(!all.includes(secret), secret);
});

test('codex: appending one line changes only the new block (n, rev) and keeps earlier blocks', () => {
  const dir = tmp('reader-codex-');
  const file = path.join(dir, 'rollout.jsonl');
  fs.copyFileSync(CODEX_FILE, file);
  const reader = codex.createReader();
  const a = reader.read({ session: 's1' }, { file });
  fs.appendFileSync(file, item({ type: 'UserMessage', id: 'u9', content: [{ type: 'text', text: 'And the changelog?' }] }, 18));
  const b = reader.read({ session: 's1' }, { file });
  assert.notEqual(a.rev, b.rev);
  assert.equal(b.blocks.length, a.blocks.length + 1);
  assert.deepEqual(b.blocks.slice(0, a.blocks.length), a.blocks);
  assert.deepEqual(b.blocks.at(-1), { t: 'you', text: 'And the changelog?', n: a.blocks.at(-1).n + 1 });
  // nothing new: same rev, same blocks
  const c = reader.read({ session: 's1' }, { file });
  assert.equal(c.rev, b.rev);
  assert.deepEqual(c.blocks, b.blocks);
});

test('codex: a half-written last line waits for its newline', () => {
  const dir = tmp('reader-codex-');
  const file = path.join(dir, 'rollout.jsonl');
  fs.copyFileSync(CODEX_FILE, file);
  const reader = codex.createReader();
  const a = reader.read({ session: 's1' }, { file });
  const full = item({ type: 'AgentMessage', id: 'a9', phase: 'final_answer', content: [{ type: 'Text', text: 'Héllo ✓' }] }, 19);
  const buf = Buffer.from(full);
  fs.appendFileSync(file, buf.subarray(0, 120));
  const half = reader.read({ session: 's1' }, { file });
  assert.deepEqual(half.blocks, a.blocks);
  fs.appendFileSync(file, buf.subarray(120));
  const done = reader.read({ session: 's1' }, { file });
  assert.equal(done.blocks.length, a.blocks.length + 1);
  assert.deepEqual(done.blocks.at(-1), { t: 'say', text: 'Héllo ✓', n: a.blocks.at(-1).n + 1 });
});

test('codex: a replaced (shorter) file is read again from the start', () => {
  const dir = tmp('reader-codex-');
  const file = path.join(dir, 'rollout.jsonl');
  fs.copyFileSync(CODEX_FILE, file);
  const reader = codex.createReader();
  reader.read({ session: 's1' }, { file });
  fs.writeFileSync(file, item({ type: 'UserMessage', id: 'u1', content: [{ type: 'text', text: 'Fresh start' }] }, 0));
  assert.deepEqual(reader.read({ session: 's1' }, { file }).blocks, [{ t: 'you', text: 'Fresh start', n: 0 }]);
});

test('codex: an open question becomes an ask until the next message; unknown items are one short line', () => {
  const dir = tmp('reader-codex-');
  const file = path.join(dir, 'rollout.jsonl');
  fs.writeFileSync(file,
    item({ type: 'UserMessage', id: 'u1', content: [{ type: 'text', text: 'Pick one' }] }, 0)
    + item({ type: 'McpToolCall', id: 'm1', name: 'lookup', status: 'failed', result: { big: 'PAYLOAD' } }, 1)
    + item({ type: 'AgentMessage', id: 'a1', phase: 'final_answer', delivery: 'async', content: [{ type: 'Text', text: 'Which?' }], questions: [{ title: 'Which branch?', options: ['main', 'feature'] }] }, 2));
  const reader = codex.createReader();
  const r = reader.read({ session: 's1' }, { file });
  assert.deepEqual(r.blocks.map(b => b.t), ['you', 'tools', 'say', 'ask']);
  assert.deepEqual(r.blocks[1].items, [{ name: 'McpToolCall', what: 'lookup', err: true }]);
  assert.deepEqual(r.blocks[3].questions, [{ question: 'Which branch?', options: [{ label: 'main' }, { label: 'feature' }] }]);
  fs.appendFileSync(file, item({ type: 'UserMessage', id: 'u2', content: [{ type: 'text', text: 'main' }] }, 3));
  assert.equal(reader.read({ session: 's1' }, { file }).blocks.some(b => b.t === 'ask'), false);
});

// ── Codex: pane -> rollout ───────────────────────────────────────────────────
function home(files) {
  const h = tmp('codex-home-');
  for (const f of files) {
    const dir = path.join(h, 'sessions', '2026', '12', '10');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `rollout-2026-12-10T09-00-00-${f.id}.jsonl`),
      line({ type: 'session_meta', payload: { id: f.id, session_id: f.id, timestamp: f.at, cwd: f.cwd } }, 0));
  }
  return h;
}
const NOW = Date.parse('2026-12-10T15:00:00.000Z');
const finder = () => codex.createReader({ now: () => NOW, procRoot: tmp('no-proc-') });

test('codex findSession: matches cwd and start time, skips sessions other terminals own, stays unsure when it cannot tell', () => {
  const h = home([
    { id: 'aaaa1111-0000-7000-8000-000000000001', at: '2026-12-10T10:00:00.000Z', cwd: '/work/demo' },
    { id: 'bbbb2222-0000-7000-8000-000000000002', at: '2026-12-10T12:00:00.000Z', cwd: '/work/demo' },
    { id: 'cccc3333-0000-7000-8000-000000000003', at: '2026-12-10T12:00:00.000Z', cwd: '/work/other' },
  ]);
  const f = finder();
  const born = Date.parse('2026-12-10T11:59:00.000Z');
  assert.equal(f.findSession({ homes: [h], cwd: '/work/demo', since: born }).session, 'bbbb2222-0000-7000-8000-000000000002');
  // the earlier pane already owns the first file, the new pane gets the next one
  const early = Date.parse('2026-12-10T09:59:00.000Z');
  const taken = new Set(['aaaa1111-0000-7000-8000-000000000001']);
  assert.equal(f.findSession({ homes: [h], cwd: '/work/demo', since: early, taken }).session, 'bbbb2222-0000-7000-8000-000000000002');
  assert.equal(f.findSession({ homes: [h], cwd: '/work/nowhere', since: born }), null);
  // birth unknown: two recent files fit -> unsure; one fits -> found
  fs.utimesSync(path.join(h, 'sessions/2026/12/10', fs.readdirSync(path.join(h, 'sessions/2026/12/10')).find(n => n.includes('aaaa1111'))), NOW / 1000 - 60, NOW / 1000 - 60);
  fs.utimesSync(path.join(h, 'sessions/2026/12/10', fs.readdirSync(path.join(h, 'sessions/2026/12/10')).find(n => n.includes('bbbb2222'))), NOW / 1000 - 60, NOW / 1000 - 60);
  assert.equal(f.findSession({ homes: [h], cwd: '/work/demo' }), null);
  assert.equal(f.findSession({ homes: [h], cwd: '/work/demo', taken: new Set(['aaaa1111-0000-7000-8000-000000000001']) }).session, 'bbbb2222-0000-7000-8000-000000000002');
});

test('codex findSession: the remembered file wins while it exists', () => {
  const h = home([{ id: 'dddd4444-0000-7000-8000-000000000004', at: '2026-12-10T12:00:00.000Z', cwd: '/work/demo' }]);
  const f = finder();
  const first = f.findSession({ homes: [h], cwd: '/work/demo', since: Date.parse('2026-12-10T11:59:00.000Z') });
  assert.deepEqual(f.findSession({ homes: [], cwd: '/elsewhere', known: first }), first);
});

test('readers: codexSession remembers the match per terminal and the Reader reads that file', () => {
  const h = home([{ id: 'eeee5555-0000-7000-8000-000000000005', at: '2026-12-10T12:00:00.000Z', cwd: '/work/demo' }]);
  const file = path.join(h, 'sessions/2026/12/10', fs.readdirSync(path.join(h, 'sessions/2026/12/10'))[0]);
  fs.appendFileSync(file, item({ type: 'UserMessage', id: 'u1', content: [{ type: 'text', text: 'Hi there' }] }, 1));
  const state = { codexSessions: {} };
  let saves = 0;
  const r = env({ state, saveState: () => { saves++; }, codexHomes: () => [h], born: () => Date.parse('2026-12-10T11:59:00.000Z') });
  const raw = { agent: 'codex', terminal_id: 'term_1', foreground_cwd: '/work/demo' };
  const session = r.codexSession(raw);
  assert.equal(session, 'eeee5555-0000-7000-8000-000000000005');
  assert.equal(state.codexSessions.term_1.file, file);
  assert.equal(saves, 1);
  assert.equal(r.codexSession(raw), session);
  assert.equal(saves, 1); // unchanged -> not saved again
  const out = r.read({ agent: 'codex', terminal: 'term_1', session });
  assert.deepEqual(out.blocks, [{ t: 'you', text: 'Hi there', n: 0 }]);
  assert.ok(out.rev.startsWith(session + ':'));
  assert.equal(r.read({ agent: 'codex', terminal: 'term_2', session }), null); // another pane: no file known
});

// ── Dispatch ─────────────────────────────────────────────────────────────────
test('readers: kinds without a log Reader return null (screen fallback)', () => {
  const r = env();
  for (const agent of ['gemini', 'hermes', 'agy', 'shell']) assert.equal(r.read({ agent, session: 'x1234567' }), null);
  assert.equal(r.read({ agent: 'claude' }), null);
});

// ── Claude: output unchanged ─────────────────────────────────────────────────
test('claude: golden blocks through the shared interface, since/rev contract intact', () => {
  const root = tmp('reader-claude-');
  const dir = path.join(root, '-work-demo');
  fs.mkdirSync(dir);
  const file = path.join(dir, 'sess-claude-0001.jsonl');
  fs.copyFileSync(path.join(FX, 'claude', 'session.jsonl'), file);
  const r = env({ claudeProjects: root });
  const a = r.read({ agent: 'claude', session: 'sess-claude-0001' });
  assert.deepEqual(a.blocks, json('claude/expected.json'));
  assert.match(a.rev, /^sess-claude-0001:\d+:\d+$/);
  fs.appendFileSync(file, JSON.stringify({ type: 'user', message: { role: 'user', content: 'Thanks' } }) + '\n');
  const b = r.read({ agent: 'claude', session: 'sess-claude-0001' });
  assert.notEqual(a.rev, b.rev);
  assert.deepEqual(b.blocks.slice(0, a.blocks.length), a.blocks);
  assert.deepEqual(b.blocks.at(-1), { t: 'you', text: 'Thanks', n: a.blocks.at(-1).n + 1 });
});

// ── OpenCode: output unchanged ───────────────────────────────────────────────
test('opencode and ollama: golden blocks and usage through the shared interface', { skip: !DatabaseSync }, () => {
  const dir = tmp('reader-opencode-');
  const file = path.join(dir, 'opencode.db');
  const db = new DatabaseSync(file);
  db.exec(`CREATE TABLE session (id TEXT PRIMARY KEY, directory TEXT, time_created INTEGER, time_updated INTEGER, model TEXT,
    tokens_input INTEGER, tokens_output INTEGER, tokens_reasoning INTEGER, tokens_cache_read INTEGER, tokens_cache_write INTEGER);
    CREATE TABLE message (id TEXT PRIMARY KEY, session_id TEXT, time_created INTEGER, data TEXT);
    CREATE TABLE part (id TEXT PRIMARY KEY, message_id TEXT, session_id TEXT, time_created INTEGER, time_updated INTEGER, data TEXT);`);
  db.prepare('INSERT INTO session VALUES (?,?,?,?,?,?,?,?,?,?)').run('ses_demo1', '/work/demo', 1000, 2000, JSON.stringify({ providerID: 'opencode' }), 40, 8, 0, 0, 0);
  const msg = db.prepare('INSERT INTO message VALUES (?,?,?,?)');
  const part = db.prepare('INSERT INTO part VALUES (?,?,?,?,?,?)');
  const add = (id, role, ts, parts) => { msg.run(id, 'ses_demo1', ts, JSON.stringify({ role })); parts.forEach((d, i) => part.run(`${id}-${i}`, id, 'ses_demo1', ts + i, ts + i, JSON.stringify(d))); };
  add('m1', 'user', 1100, [{ type: 'text', text: 'Run the checks' }]);
  add('m2', 'assistant', 1200, [
    { type: 'reasoning', text: 'hidden' },
    { type: 'text', text: 'Running them.' },
    { type: 'tool', tool: 'bash', state: { status: 'error', input: { command: 'npm test' }, error: 'failed' } },
  ]);
  db.close();
  const r = env({ opencodeDb: file });
  for (const agent of ['opencode', 'ollama']) {
    const out = r.read({ agent, session: 'ses_demo1' });
    assert.deepEqual(out.blocks, [
      { t: 'you', text: 'Run the checks', n: 0 },
      { t: 'say', text: 'Running them.', n: 1 },
      { t: 'tools', items: [{ name: 'Bash', what: 'npm test', err: true }], n: 2 },
    ]);
    assert.deepEqual(out.usage, { input: 40, output: 8, total: 48 });
    assert.ok(out.rev.startsWith('ses_demo1:'));
  }
  r.read({ agent: 'opencode', session: 'ses_demo1' }); // cached
  require('../lib/opencode-transcript').close(file);
});
