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

// ── Codex: /new follows the new file ─────────────────────────────────────────
test('codex findSession: a remembered rollout that stopped growing gives way to the one new session after it', () => {
  const A = 'aaaa0001-0000-7000-8000-00000000000a', B = 'bbbb0002-0000-7000-8000-00000000000b', C = 'cccc0003-0000-7000-8000-00000000000c';
  const h = home([
    { id: A, at: '2026-12-10T12:00:00.000Z', cwd: '/work/demo' },
    { id: B, at: '2026-12-10T13:00:00.000Z', cwd: '/work/demo' },
  ]);
  const dir = path.join(h, 'sessions/2026/12/10');
  const pathOf = id => path.join(dir, fs.readdirSync(dir).find(n => n.includes(id)));
  const touch = (id, ago) => fs.utimesSync(pathOf(id), (NOW - ago) / 1000, (NOW - ago) / 1000);
  const f = finder();
  const known = { session: A, file: pathOf(A) };
  touch(A, 150 * 60e3); touch(B, 60e3); // A last written at 12:30, B started at 13:00
  assert.equal(f.findSession({ homes: [h], cwd: '/work/demo', known }).session, B);
  // B is owned by another pane: stay on A
  assert.equal(finder().findSession({ homes: [h], cwd: '/work/demo', known, taken: new Set([B]) }).session, A);
  // A is still being written: it is the live one
  touch(A, 1000);
  assert.equal(finder().findSession({ homes: [h], cwd: '/work/demo', known }).session, A);
  // another folder's new session never counts
  touch(A, 150 * 60e3);
  fs.writeFileSync(path.join(dir, `rollout-2026-12-10T10-00-00-${C}.jsonl`), line({ type: 'session_meta', payload: { id: C, session_id: C, timestamp: '2026-12-10T14:00:00.000Z', cwd: '/work/other' } }, 0));
  assert.equal(finder().findSession({ homes: [h], cwd: '/work/demo', known, taken: new Set([B]) }).session, A);
  // two new sessions after A: unsure, keep A
  const D2 = 'dddd0004-0000-7000-8000-00000000000d';
  fs.writeFileSync(path.join(dir, `rollout-2026-12-10T11-00-00-${D2}.jsonl`), line({ type: 'session_meta', payload: { id: D2, session_id: D2, timestamp: '2026-12-10T14:30:00.000Z', cwd: '/work/demo' } }, 0));
  fs.utimesSync(pathOf(D2), (NOW - 60e3) / 1000, (NOW - 60e3) / 1000);
  assert.equal(finder().findSession({ homes: [h], cwd: '/work/demo', known }).session, A);
});

test('readers: a pane that started /new moves to the new rollout and the move is remembered', () => {
  const A = 'aaaa0001-0000-7000-8000-00000000000a', B = 'bbbb0002-0000-7000-8000-00000000000b';
  const h = home([{ id: A, at: '2026-12-10T12:00:00.000Z', cwd: '/work/demo' }]);
  const dir = path.join(h, 'sessions/2026/12/10');
  const state = { codexSessions: {} };
  const realNow = Date.now;
  const r = env({ state, codexHomes: () => [h], born: () => Date.parse('2026-12-10T11:59:00.000Z') });
  const raw = { agent: 'codex', terminal_id: 'term_9', foreground_cwd: '/work/demo' };
  assert.equal(r.sessionFor(raw), A);
  // the old file goes quiet, a new rollout starts in the same folder (the reader's clock is real time: age the old file)
  const old = path.join(dir, fs.readdirSync(dir)[0]);
  const past = (realNow() - 3600e3) / 1000;
  fs.utimesSync(old, past, past);
  fs.writeFileSync(path.join(dir, `rollout-2026-12-10T12-40-00-${B}.jsonl`), line({ type: 'session_meta', payload: { id: B, session_id: B, timestamp: new Date(realNow() - 30e3).toISOString(), cwd: '/work/demo' } }, 0));
  assert.equal(r.sessionFor(raw), B);
  assert.equal(state.codexSessions.term_9.session, B);
});

// ── Gemini ───────────────────────────────────────────────────────────────────
const GEMINI_FILE = path.join(FX, 'gemini', 'session-2026-12-10T09-00-aaaa1111.jsonl');
const gemini = require('../lib/readers/gemini');
const ghead = (id, at) => JSON.stringify({ sessionId: id, projectHash: 'demo', startTime: at, lastUpdated: at, kind: 'main' }) + '\n';

test('gemini: golden blocks and context; the last write of a message wins; thoughts, results and hidden tools stay out', () => {
  const r = gemini.createReader().read({ session: 's1' }, { file: GEMINI_FILE });
  const want = json('gemini/expected.json');
  assert.deepEqual(r.blocks, want.blocks);
  assert.deepEqual(r.ctx, want.ctx);
  const all = JSON.stringify(r.blocks);
  for (const secret of ['HIDDEN-THOUGHT', 'SECRET-RESULT', 'SECRET-DISPLAY', 'update_topic', 'Demo', 'second line']) assert.ok(!all.includes(secret), secret);
});

test('gemini: a rewritten message updates its tool items in place; a new message changes only its own block', () => {
  const dir = tmp('reader-gemini-');
  const file = path.join(dir, 'session-x.jsonl');
  fs.writeFileSync(file, ghead('g-1', '2026-12-10T14:00:00.000Z')
    + JSON.stringify({ id: 'a', type: 'user', content: [{ text: 'Go' }] }) + '\n'
    + JSON.stringify({ id: 'b', type: 'gemini', content: '', toolCalls: [{ name: 'run_shell_command', args: { command: 'ls' }, status: 'executing' }] }) + '\n');
  const reader = gemini.createReader();
  const a = reader.read({ session: 'g-1' }, { file });
  assert.deepEqual(a.blocks[1].items, [{ name: 'Bash', what: 'ls' }]);
  fs.appendFileSync(file, JSON.stringify({ id: 'b', type: 'gemini', content: '', toolCalls: [{ name: 'run_shell_command', args: { command: 'ls' }, status: 'error' }] }) + '\n');
  const b = reader.read({ session: 'g-1' }, { file });
  assert.notEqual(a.rev, b.rev);
  assert.equal(b.blocks.length, a.blocks.length);
  assert.deepEqual(b.blocks[1], { t: 'tools', items: [{ name: 'Bash', what: 'ls', err: true }], n: 1 });
  fs.appendFileSync(file, JSON.stringify({ id: 'c', type: 'user', content: [{ text: 'Again' }] }) + '\n');
  const c = reader.read({ session: 'g-1' }, { file });
  assert.deepEqual(c.blocks.slice(0, 2), b.blocks);
  assert.deepEqual(c.blocks[2], { t: 'you', text: 'Again', n: 2 });
  // a $set of the whole list replaces everything
  fs.appendFileSync(file, JSON.stringify({ $set: { lastUpdated: 'x', messages: [{ id: 'z', type: 'user', content: [{ text: 'Rewound' }] }] } }) + '\n');
  assert.deepEqual(reader.read({ session: 'g-1' }, { file }).blocks, [{ t: 'you', text: 'Rewound', n: 0 }]);
});

function geminiTmp(sessions) {
  const tmpDir = tmp('gemini-tmp-');
  for (const s of sessions) {
    const proj = path.join(tmpDir, s.slug);
    fs.mkdirSync(path.join(proj, 'chats'), { recursive: true });
    if (s.root) fs.writeFileSync(path.join(proj, '.project_root'), s.root);
    s.file = path.join(proj, 'chats', `session-${s.id}.jsonl`);
    fs.writeFileSync(s.file, ghead(s.id, s.at));
    if (s.ago != null) fs.utimesSync(s.file, (NOW - s.ago) / 1000, (NOW - s.ago) / 1000);
  }
  return tmpDir;
}
const gfinder = () => gemini.createReader({ now: () => NOW });

test('gemini findSession: project by .project_root or by sha256 folder name, parent folders, taken, unsure, and /new', () => {
  const crypto = require('crypto');
  const hash = crypto.createHash('sha256').update('/work/hashed').digest('hex');
  const S = [
    { slug: 'demo', root: '/work/demo', id: 'g-old', at: '2026-12-10T07:00:00.000Z', ago: 7 * 3600e3 },
    { slug: 'demo', root: '/work/demo', id: 'g-new', at: '2026-12-10T12:00:00.000Z', ago: 60e3 },
    { slug: hash, id: 'g-hash', at: '2026-12-10T12:00:00.000Z', ago: 60e3 },
    { slug: 'other', root: '/work/other', id: 'g-other', at: '2026-12-10T12:00:00.000Z', ago: 60e3 },
  ];
  const t = geminiTmp(S);
  const f = gfinder();
  const born = Date.parse('2026-12-10T11:50:00.000Z');
  assert.equal(f.findSession({ homes: [t], cwd: '/work/demo', since: born }).session, 'g-new');
  assert.equal(f.findSession({ homes: [t], cwd: '/work/demo/sub/dir', since: born }).session, 'g-new'); // parent project root
  assert.equal(f.findSession({ homes: [t], cwd: '/work/hashed', since: born }).session, 'g-hash');
  assert.equal(f.findSession({ homes: [t], cwd: '/work/demo', since: born, taken: new Set(['g-new']) }), null);
  assert.equal(f.findSession({ homes: [t], cwd: '/work/nowhere', since: born }), null);
  assert.equal(f.findSession({ homes: [t], cwd: '/work/demo' }).session, 'g-new'); // birth unknown: one recent file fits
  // /new: the remembered g-old stopped growing, g-new started after its last write
  assert.equal(gfinder().findSession({ homes: [t], cwd: '/work/demo', known: { session: 'g-old', file: S[0].file } }).session, 'g-new');
  assert.equal(gfinder().findSession({ homes: [t], cwd: '/work/demo', known: { session: 'g-old', file: S[0].file }, taken: new Set(['g-new']) }).session, 'g-old');
});

test('readers: gemini and hermes panes are matched once, remembered per terminal, and read through the interface', { skip: !DatabaseSync }, () => {
  const t = geminiTmp([{ slug: 'demo', root: '/work/demo', id: 'g-live', at: '2026-12-10T12:00:00.000Z' }]);
  fs.appendFileSync(path.join(t, 'demo', 'chats', 'session-g-live.jsonl'), JSON.stringify({ id: 'u', type: 'user', content: [{ text: 'Hello gemini' }] }) + '\n');
  const state = {};
  let saves = 0;
  const r = env({ state, saveState: () => { saves++; }, geminiHomes: () => [t], born: () => Date.parse('2026-12-10T11:59:00.000Z') });
  const raw = { agent: 'gemini', terminal_id: 'term_g', foreground_cwd: '/work/demo' };
  assert.equal(r.sessionFor(raw), 'g-live');
  assert.equal(r.sessionFor(raw), 'g-live');
  assert.equal(saves, 1);
  const out = r.read({ agent: 'gemini', terminal: 'term_g', session: 'g-live' });
  assert.deepEqual(out.blocks, [{ t: 'you', text: 'Hello gemini', n: 0 }]);
  assert.ok(out.rev.startsWith('g-live:'));
  assert.equal(r.read({ agent: 'gemini', terminal: 'other', session: 'g-live' }), null);
});

// ── Hermes ───────────────────────────────────────────────────────────────────
const hermes = require('../lib/readers/hermes');
function hermesDb() {
  const file = path.join(tmp('reader-hermes-'), 'state.db');
  const db = new DatabaseSync(file);
  db.exec(`CREATE TABLE sessions (id TEXT PRIMARY KEY, cwd TEXT, started_at REAL, ended_at REAL, model TEXT, input_tokens INTEGER, output_tokens INTEGER);
    CREATE TABLE messages (id INTEGER PRIMARY KEY AUTOINCREMENT, session_id TEXT, role TEXT, content TEXT, tool_call_id TEXT, tool_calls TEXT,
      tool_name TEXT, timestamp REAL, reasoning TEXT, active INTEGER DEFAULT 1, _compressed_summary INTEGER DEFAULT 0);`);
  const s = db.prepare('INSERT INTO sessions VALUES (?,?,?,?,?,?,?)');
  const m = db.prepare('INSERT INTO messages (session_id, role, content, tool_call_id, tool_calls, tool_name, timestamp, reasoning, active, _compressed_summary) VALUES (?,?,?,?,?,?,?,?,?,?)');
  const call = (id, name, args) => JSON.stringify([{ id, call_id: id, type: 'function', function: { name, arguments: JSON.stringify(args) } }]);
  return { file, db, s, m, call };
}
const HNOW = Date.parse('2026-12-10T15:00:00.000Z');
const sec = iso => Date.parse(iso) / 1000;

test('hermes: golden blocks from active rows; failed tools marked; summary becomes a note; reasoning and output stay out', { skip: !DatabaseSync }, () => {
  const { file, db, s, m, call } = hermesDb();
  s.run('h1', '/work/demo', sec('2026-12-10T12:00:00Z'), null, 'demo-model', 5, 50);
  m.run('h1', 'user', 'Old question replaced by compaction', null, null, null, 1, null, 0, 0);
  m.run('h1', 'assistant', 'SUMMARY-BODY of earlier work', null, null, null, 2, null, 1, 1);
  m.run('h1', 'user', 'List the folder and run the tests', null, null, null, 3, null, 1, 0);
  m.run('h1', 'assistant', 'Looking.', null, call('c1', 'terminal', { command: 'ls\nmore' }), null, 4, 'HIDDEN-REASONING', 1, 0);
  m.run('h1', 'tool', JSON.stringify({ output: 'SECRET-OUT', exit_code: 0, error: null }), 'c1', null, 'terminal', 5, null, 1, 0);
  m.run('h1', 'assistant', '', null, call('c2', 'terminal', { command: 'npm test' }), null, 6, null, 1, 0);
  m.run('h1', 'tool', JSON.stringify({ output: 'SECRET-OUT-2', exit_code: 1, error: null }), 'c2', null, 'terminal', 7, null, 1, 0);
  m.run('h1', 'assistant', '', null, call('c3', 'patch', { path: '/work/demo/src/app.js', old_string: 'a', new_string: 'b' }), null, 8, null, 1, 0);
  m.run('h1', 'tool', JSON.stringify({ success: false, error: 'no match' }), 'c3', null, 'patch', 9, null, 1, 0);
  m.run('h1', 'assistant', 'Tests fail; the patch did not apply.', null, null, null, 10, null, 1, 0);
  db.close();
  const reader = hermes.createReader({ now: () => HNOW });
  const r = reader.read({ session: 'h1' }, { file });
  assert.deepEqual(r.blocks, [
    { t: 'note', text: 'compacted', n: 0 },
    { t: 'you', text: 'List the folder and run the tests', n: 1 },
    { t: 'say', text: 'Looking.', n: 2 },
    { t: 'tools', items: [{ name: 'Bash', what: 'ls' }, { name: 'Bash', what: 'npm test', err: true }, { name: 'Edit', what: 'app.js', err: true }], n: 3 },
    { t: 'say', text: 'Tests fail; the patch did not apply.', n: 4 },
  ]);
  const all = JSON.stringify(r.blocks);
  for (const secret of ['SECRET-OUT', 'HIDDEN-REASONING', 'SUMMARY-BODY', 'Old question']) assert.ok(!all.includes(secret), secret);
  assert.deepEqual(r.ctx, { tokens: null, window: null, model: 'demo-model' }); // window unknown for this model name
  reader.close(file);
});

test('hermes: a new row changes rev and only adds its own block', { skip: !DatabaseSync }, () => {
  const { file, db, s, m } = hermesDb();
  s.run('h1', '/work/demo', sec('2026-12-10T12:00:00Z'), null, 'demo-model', 0, 0);
  m.run('h1', 'user', 'First', null, null, null, 1, null, 1, 0);
  m.run('h1', 'assistant', 'Reply', null, null, null, 2, null, 1, 0);
  const reader = hermes.createReader({ now: () => HNOW });
  const a = reader.read({ session: 'h1' }, { file });
  assert.equal(reader.read({ session: 'h1' }, { file }).rev, a.rev);
  m.run('h1', 'user', 'Second', null, null, null, 3, null, 1, 0);
  const b = reader.read({ session: 'h1' }, { file });
  assert.notEqual(a.rev, b.rev);
  assert.ok(b.rev.startsWith('h1:'));
  assert.deepEqual(b.blocks.slice(0, a.blocks.length), a.blocks);
  assert.deepEqual(b.blocks.at(-1), { t: 'you', text: 'Second', n: a.blocks.at(-1).n + 1 });
  assert.equal(reader.read({ session: 'nope' }, { file }), null);
  db.close(); reader.close(file);
});

test('hermes findSession: open sessions of the folder only, birth time, taken, unsure, and /new', { skip: !DatabaseSync }, () => {
  const { file, db, s, m } = hermesDb();
  s.run('h-old', '/work/demo', sec('2026-12-10T07:00:00Z'), null, 'x', 0, 0);
  m.run('h-old', 'user', 'a', null, null, null, sec('2026-12-10T08:00:00Z'), null, 1, 0);
  s.run('h-done', '/work/demo', sec('2026-12-10T11:00:00Z'), sec('2026-12-10T11:30:00Z'), 'x', 0, 0);
  s.run('h-new', '/work/demo', sec('2026-12-10T14:00:00Z'), null, 'x', 0, 0);
  m.run('h-new', 'user', 'b', null, null, null, sec('2026-12-10T14:55:00Z'), null, 1, 0);
  s.run('h-other', '/work/other', sec('2026-12-10T14:00:00Z'), null, 'x', 0, 0);
  const f = hermes.createReader({ now: () => HNOW });
  const born = Date.parse('2026-12-10T13:50:00.000Z');
  assert.equal(f.findSession({ file, cwd: '/work/demo', since: born }).session, 'h-new');
  assert.equal(f.findSession({ file, cwd: '/work/demo', since: born, taken: new Set(['h-new']) }), null);
  assert.equal(f.findSession({ file, cwd: '/work/none', since: born }), null);
  assert.equal(f.findSession({ file, cwd: '/work/demo' }).session, 'h-new'); // birth unknown: only h-new is recent
  assert.equal(f.findSession({ file, cwd: '/work/demo', known: { session: 'h-old' } }).session, 'h-new'); // /new
  assert.equal(f.findSession({ file, cwd: '/work/demo', known: { session: 'h-old' }, taken: new Set(['h-new']) }).session, 'h-old');
  assert.equal(f.findSession({ file, cwd: '/work/demo', known: { session: 'h-new' } }).session, 'h-new'); // active: stays
  db.close(); f.close(file);
});

test('readers: a hermes pane is matched and read through the interface', { skip: !DatabaseSync }, () => {
  const { file, db, s, m } = hermesDb();
  const startS = Date.now() / 1000 - 30;
  s.run('h-live', '/work/demo', startS, null, 'demo-model', 0, 0);
  m.run('h-live', 'user', 'Hello hermes', null, null, null, startS + 1, null, 1, 0);
  db.close();
  const state = {};
  const r = env({ state, hermesDb: file, born: () => Date.now() - 60e3 });
  const raw = { agent: 'hermes', terminal_id: 'term_h', cwd: '/work/demo' };
  assert.equal(r.sessionFor(raw), 'h-live');
  assert.deepEqual(state.hermesSessions.term_h, { session: 'h-live', cwd: '/work/demo' });
  const out = r.read({ agent: 'hermes', terminal: 'term_h', session: 'h-live' });
  assert.deepEqual(out.blocks, [{ t: 'you', text: 'Hello hermes', n: 0 }]);
  require('../lib/readers/hermes').close(file);
});

// ── Context (model, tokens, window) ──────────────────────────────────────────
const { windowFor } = require('../lib/readers/models');

test('models: the context window comes from the model name; a bigger count means a bigger window', () => {
  assert.equal(windowFor('claude', 'claude-demo-4', 1000), 200000);
  assert.equal(windowFor('claude', 'claude-demo-4[1m]', 1000), 1000000);
  assert.equal(windowFor('claude', 'claude-demo-4', 350000), 1000000); // more than 200k used: a 1M variant
  assert.equal(windowFor('claude', null, 5), 200000);               // Claude with no model recorded
  assert.equal(windowFor('gemini', 'gemini-2.5-pro', 100), 1048576);
  assert.equal(windowFor('gemini', 'models/gemini-1.0-pro', 100), 32000);
  assert.equal(windowFor('hermes', 'claude-demo-4', 0), 200000);
  assert.equal(windowFor('opencode', 'qwen-demo', 100), null);       // unknown: no percentage
  assert.equal(windowFor('opencode', null, 100), null);
  assert.equal(windowFor('claude', 'claude-demo-4', 2e6), null);    // beyond any known window: don't guess
});

test('claude: ctx carries the newest prompt size, the model and its window; blocks stay unchanged', () => {
  const root = tmp('reader-claude-ctx-');
  fs.mkdirSync(path.join(root, '-work-demo'));
  const file = path.join(root, '-work-demo', 'sess-claude-0002.jsonl');
  const usage = { input_tokens: 10, cache_creation_input_tokens: 2000, cache_read_input_tokens: 38000, output_tokens: 500 };
  fs.writeFileSync(file,
    JSON.stringify({ type: 'user', message: { role: 'user', content: 'Hi' } }) + '\n'
    + JSON.stringify({ type: 'assistant', timestamp: '2026-12-10T14:00:00.000Z', message: { role: 'assistant', model: 'claude-demo-4', usage, content: [{ type: 'text', text: 'Hello' }] } }) + '\n');
  const out = env({ claudeProjects: root }).read({ agent: 'claude', session: 'sess-claude-0002' });
  assert.deepEqual(out.blocks, [{ t: 'you', text: 'Hi', n: 0 }, { t: 'say', text: 'Hello', n: 1 }]);
  assert.deepEqual(out.ctx, { tokens: 40010, window: 200000, model: 'claude-demo-4' });
});

test('opencode: ctx has the newest assistant prompt size and model (window unknown)', { skip: !DatabaseSync }, () => {
  const file = path.join(tmp('reader-opencode-ctx-'), 'opencode.db');
  const db = new DatabaseSync(file);
  db.exec(`CREATE TABLE session (id TEXT PRIMARY KEY, directory TEXT, time_created INTEGER, time_updated INTEGER, model TEXT,
    tokens_input INTEGER, tokens_output INTEGER, tokens_reasoning INTEGER, tokens_cache_read INTEGER, tokens_cache_write INTEGER);
    CREATE TABLE message (id TEXT PRIMARY KEY, session_id TEXT, time_created INTEGER, data TEXT);
    CREATE TABLE part (id TEXT PRIMARY KEY, message_id TEXT, session_id TEXT, time_created INTEGER, time_updated INTEGER, data TEXT);`);
  db.prepare('INSERT INTO session VALUES (?,?,?,?,?,?,?,?,?,?)').run('ses_c1', '/work/demo', 1, 2, '{}', 1, 1, 0, 0, 0);
  const msg = db.prepare('INSERT INTO message VALUES (?,?,?,?)');
  msg.run('m1', 'ses_c1', 1, JSON.stringify({ role: 'user' }));
  msg.run('m2', 'ses_c1', 2, JSON.stringify({ role: 'assistant', modelID: 'demo-local', tokens: { input: 900, output: 20, cache: { read: 100, write: 0 } } }));
  db.close();
  const out = env({ opencodeDb: file }).read({ agent: 'opencode', session: 'ses_c1' });
  assert.deepEqual(out.ctx, { tokens: 1000, window: null, model: 'demo-local' });
  require('../lib/opencode-transcript').close(file);
});
