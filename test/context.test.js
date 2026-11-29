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
  assert.deepEqual(context.normalizeRule(), { on: false, threshold: 250000, idleMin: 2 });
  assert.deepEqual(context.normalizeRule({ on: true, threshold: 1, idleMin: 99 }), { on: true, threshold: 50000, idleMin: 60 });
  assert.throws(() => context.normalizeRule({ on: 'yes' }), TypeError);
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
});
