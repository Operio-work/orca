'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const context = require('../lib/context');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'orca-context-'));
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
function file(name, text) { const out = path.join(tmp, name); fs.writeFileSync(out, text); return out; }
const line = (type, usage, timestamp = '2026-11-21T12:34:56.000Z') => JSON.stringify({ type, timestamp, message: usage ? { usage } : { content: 'none' } });
const usage = { input_tokens: 100, cache_creation_input_tokens: 200, cache_read_input_tokens: 300, output_tokens: 999 };

test('lastContext uses the newest assistant usage and excludes output tokens', () => {
  assert.deepEqual(context.lastContext(file('usage.jsonl', line('assistant', usage) + '\n')), { tokens: 600, at: Date.parse('2026-11-21T12:34:56.000Z') });
});
test('lastContext searches backwards and ignores an incomplete final line', () => {
  const f = file('partial.jsonl', [line('assistant', usage), line('user', usage), '{"type":"assistant"'].join('\n'));
  assert.equal(context.lastContext(f).tokens, 600);
  assert.equal(context.lastContext(file('none.jsonl', line('assistant', null) + '\n')), null);
});
test('lastContext treats compact boundary postTokens as the current context size', () => {
  const boundary = JSON.stringify({ type: 'system', subtype: 'compact_boundary', timestamp: '2026-11-21T12:35:00Z', compactMetadata: { postTokens: 30619 } });
  assert.deepEqual(context.lastContext(file('boundary.jsonl', line('assistant', usage) + '\n' + boundary + '\n')), { tokens: 30619, at: Date.parse('2026-11-21T12:35:00Z'), compacted: true });
});
test('normalizeRule defaults off, clamps numbers and rejects invalid values', () => {
  assert.deepEqual(context.normalizeRule(), { ...context.DEFAULT_RULE, triggers: { commit: false, todos: false, tests: false, phase: false } });
  assert.deepEqual(context.normalizeRule({ on: true, threshold: 1, idleMin: 99, minTokens: 100000, debounceMin: 60, focus: 'custom', triggers: { commit: true } }), { ...context.DEFAULT_RULE, on: true, threshold: 50000, idleMin: 60, triggers: { commit: true, todos: false, tests: false, phase: false } });
  assert.throws(() => context.normalizeRule({ on: 'yes' }), TypeError);
  assert.throws(() => context.normalizeRule({ triggers: { extra: true } }), TypeError);
  assert.throws(() => context.normalizeRule({ triggers: { todos: 'yes' } }), TypeError);
});
test('transcript triggers detect completed todos, test recovery in one turn, and ORCA phase markers', () => {
  const tool = (name, id, input = {}) => ({ type: 'tool_use', name, id, input });
  const result = (id, is_error, content = '') => ({ type: 'tool_result', tool_use_id: id, is_error, content });
  const rows = [
    { type: 'assistant', message: { content: [tool('TodoWrite', 'todo', { todos: [{ status: 'completed' }, { status: 'done' }] }), tool('Bash', 'failed', { command: 'npm test' })] } },
    { type: 'user', message: { content: [result('failed', true, 'exit code 1')] } },
    { type: 'assistant', message: { content: [tool('Bash', 'passed', { command: 'npm test' }), tool('Bash', 'phase', { command: 'operio-orca-send phase review' })] } },
    { type: 'user', message: { content: [result('passed', false, 'tests passed')] } },
  ];
  assert.deepEqual(context.detectTranscriptTriggers(rows), ['tests', 'todos', 'phase']);
  assert.deepEqual(context.detectTranscriptTriggers([
    { type: 'assistant', message: { content: [tool('Bash', 'failed', { command: 'pytest' })] } },
    { type: 'user', message: { content: [result('failed', true)] } },
    { type: 'user', message: { content: 'new request' } },
    { type: 'assistant', message: { content: [tool('Bash', 'passed', { command: 'pytest' })] } },
    { type: 'user', message: { content: [result('passed', false)] } },
  ]), []);
});
test('commit trigger requires a prior hash and a change', () => {
  assert.equal(context.detectCommitTrigger(null, 'a'), false);
  assert.equal(context.detectCommitTrigger('a', 'a'), false);
  assert.equal(context.detectCommitTrigger('a', 'b'), true);
});
test('shouldCompact requires enabled rule, idle Claude, sufficient context and elapsed idle time', () => {
  const now = 10_000_000;
  const agent = { agent: 'claude', status: 'idle', since: now - 180000, session: 's1', context: { tokens: 300000, at: now - 60000 } };
  const rule = { on: true, threshold: 250000, idleMin: 2 };
  assert.equal(context.shouldCompact(agent, rule, now), true);
  assert.equal(context.shouldCompact(agent, { ...rule, on: false }, now), false);
  assert.equal(context.shouldCompact({ ...agent, status: 'working' }, rule, now), false);
  assert.equal(context.shouldCompact({ ...agent, sleeping: true }, rule, now), false);
  assert.equal(context.shouldCompact({ ...agent, worker: true }, rule, now), false);
  assert.equal(context.shouldCompact({ ...agent, askInFlight: true }, rule, now), false);
  assert.equal(context.shouldCompact({ ...agent, context: { tokens: 249999 } }, rule, now), false);
  assert.equal(context.shouldCompact({ ...agent, context: { tokens: 300000, at: now - 5 * 60000, compacted: true } }, rule, now), false);
});
