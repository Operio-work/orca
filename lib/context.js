'use strict';

const fs = require('fs');

const DEFAULT_FOCUS = 'Keep decisions, file paths, open bugs, and the next step. Drop failed attempts and raw tool output.';
const DEFAULT_TRIGGERS = Object.freeze({ commit: false, todos: false, tests: false, phase: false });
const DEFAULT_RULE = Object.freeze({ on: false, threshold: 250000, idleMin: 2, minTokens: 80000, debounceMin: 10, focus: DEFAULT_FOCUS, triggers: DEFAULT_TRIGGERS });
const CACHE_TAIL = 256 * 1024;
const WIDE_TAIL = 1024 * 1024;
const FILE_CACHE_MAX = 256;
const fileCache = new Map();

function normalizeRule(input = {}, current = DEFAULT_RULE) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('bad rule');
  if (Object.hasOwn(input, 'triggers') && (!input.triggers || typeof input.triggers !== 'object' || Array.isArray(input.triggers) || Object.keys(input.triggers).some(key => !['commit', 'todos', 'tests', 'phase'].includes(key)))) throw new TypeError('bad triggers');
  const on = Object.hasOwn(input, 'on') ? input.on : current.on;
  if (typeof on !== 'boolean') throw new TypeError('bad on');
  const bounded = (key, fallback, min, max) => {
    if (!Object.hasOwn(input, key)) return fallback;
    const value = input[key];
    if (typeof value !== 'number' || !Number.isFinite(value)) throw new TypeError('bad ' + key);
    return Math.round(Math.max(min, Math.min(max, value)));
  };
  const triggers = Object.fromEntries(Object.keys(DEFAULT_TRIGGERS).map(key => {
    const value = Object.hasOwn(input.triggers || {}, key) ? input.triggers[key] : current.triggers?.[key];
    if (value !== undefined && typeof value !== 'boolean') throw new TypeError('bad trigger');
    return [key, value ?? false];
  }));
  return { on, threshold: bounded('threshold', current.threshold, 50000, 900000), idleMin: bounded('idleMin', current.idleMin, 1, 60), minTokens: 80000, debounceMin: 10, focus: DEFAULT_FOCUS, triggers };
}

function parseContextLine(line) {
  let row;
  try { row = JSON.parse(line); } catch { return null; }
  const parsedAt = typeof row.timestamp === 'number' ? row.timestamp : Date.parse(row.timestamp || '');
  const at = Number.isFinite(parsedAt) ? parsedAt : null;
  if (row?.type === 'system' && row.subtype === 'compact_boundary') {
    const postTokens = Number(row.compactMetadata?.postTokens);
    return { tokens: Number.isFinite(postTokens) && postTokens >= 0 ? postTokens : 0, at, compacted: true };
  }
  if (row?.type !== 'assistant' || !row.message?.usage || typeof row.message.usage !== 'object') return null;
  const usage = row.message.usage;
  const tokens = ['input_tokens', 'cache_creation_input_tokens', 'cache_read_input_tokens'].reduce((sum, key) => {
    const n = Number(usage[key] || 0);
    return sum + (Number.isFinite(n) && n > 0 ? n : 0);
  }, 0);
  return { tokens, at };
}

function readTail(file, size, limit) {
  const start = Math.max(0, size - limit), length = size - start;
  const fd = fs.openSync(file, 'r');
  let text;
  try { const buf = Buffer.alloc(length); fs.readSync(fd, buf, 0, length, start); text = buf.toString('utf8'); }
  finally { fs.closeSync(fd); }
  if (start > 0) { const firstLine = text.indexOf('\n'); if (firstLine < 0) return []; text = text.slice(firstLine + 1); }
  const complete = text.lastIndexOf('\n');
  if (complete < 0) return [];
  return text.slice(0, complete).split('\n').filter(Boolean);
}
function scan(lines) { for (let i = lines.length - 1; i >= 0; i--) { const r = parseContextLine(lines[i]); if (r) return r; } return null; }
function lastContext(file) {
  if (!file) return null;
  let stat;
  try { stat = fs.statSync(file); } catch { return null; }
  const cached = fileCache.get(file);
  if (cached && cached.size === stat.size && cached.mtime === stat.mtimeMs) return cached.value;
  let value = null;
  try { value = scan(readTail(file, stat.size, CACHE_TAIL)); if (!value) value = scan(readTail(file, stat.size, WIDE_TAIL)); } catch { value = null; }
  fileCache.delete(file); fileCache.set(file, { size: stat.size, mtime: stat.mtimeMs, value });
  if (fileCache.size > FILE_CACHE_MAX) fileCache.delete(fileCache.keys().next().value);
  return value;
}
function shouldCompact(agent, rule, now = Date.now(), memo = new Map()) {
  if (!rule?.on || agent?.agent !== 'claude' || !['idle', 'done'].includes(agent.status)) return false;
  if (agent.sleeping || agent.worker || agent.askInFlight) return false;
  if (!agent.session || !agent.context || !Number.isFinite(agent.context.tokens) || agent.context.tokens < rule.threshold) return false;
  if (!Number.isFinite(agent.since) || now - agent.since < rule.idleMin * 60000) return false;
  const last = memo instanceof Map ? memo.get(agent.session) : memo?.[agent.session];
  if (Number.isFinite(last) && (!Number.isFinite(agent.context.at) || agent.context.at < last)) return false;
  if (agent.context.compacted && Number.isFinite(agent.context.at) && now - agent.context.at < 10 * 60000) return false;
  return !(Number.isFinite(last) && now - last < (rule.debounceMin || 10) * 60000);
}

function detectTranscriptTriggers(rows = []) {
  const out = [];
  let sawAllDone = false, phase = false;
  for (const row of rows) {
    const content = row?.message?.content;
    if (!Array.isArray(content)) continue;
    for (const item of content) {
      if (item.type !== 'tool_use') continue;
      if (item.name === 'TodoWrite') {
        const todos = item.input?.todos || item.input?.tasks || [];
        if (todos.length && todos.every(todo => /^(completed|complete|done)$/i.test(todo.status || ''))) sawAllDone = true;
      }
      if (item.name === 'Bash' && /\b(?:orca-send|operio-orca-send)\s+phase\s+[^\s]+/.test(String(item.input?.command || ''))) phase = true;
    }
  }
  const tests = new Map();
  let failedTest = false;
  for (const row of rows) {
    const content = row?.message?.content || [];
    if (row?.type === 'user' && row.message && !(Array.isArray(content) && content.some(item => item.type === 'tool_result'))) failedTest = false;
    for (const item of (Array.isArray(content) ? content : [])) {
      if (item.type === 'tool_use' && item.name === 'Bash' && /\b(npm\s+test|pnpm\s+test|pytest|node\s+--test)\b/.test(String(item.input?.command || ''))) tests.set(item.id, 'pending');
      if (item.type === 'tool_result' && tests.has(item.tool_use_id)) {
        const failed = !!item.is_error || /(?:exit code|exit status)\s*[1-9]/i.test(String(item.content || ''));
        if (failed) failedTest = true;
        else if (failedTest) out.push('tests');
        tests.delete(item.tool_use_id);
      }
    }
  }
  if (sawAllDone) out.push('todos');
  if (phase) out.push('phase');
  return [...new Set(out)];
}
function detectCommitTrigger(previous, current) { return !!previous && !!current && previous !== current; }

module.exports = { DEFAULT_RULE, DEFAULT_FOCUS, CACHE_TAIL, WIDE_TAIL, normalizeRule, lastContext, shouldCompact, detectTranscriptTriggers, detectCommitTrigger };
