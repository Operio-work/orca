'use strict';

const fs = require('fs');

const DEFAULT_RULE = Object.freeze({ on: false, threshold: 250000, idleMin: 2 });
const CACHE_TAIL = 256 * 1024;
const WIDE_TAIL = 1024 * 1024;
const FILE_CACHE_MAX = 256;
const fileCache = new Map();

function normalizeRule(input = {}, current = DEFAULT_RULE) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('bad rule');
  const on = Object.hasOwn(input, 'on') ? input.on : current.on;
  if (typeof on !== 'boolean') throw new TypeError('bad on');
  const bounded = (key, fallback, min, max) => {
    if (!Object.hasOwn(input, key)) return fallback;
    const value = input[key];
    if (typeof value !== 'number' || !Number.isFinite(value)) throw new TypeError('bad ' + key);
    return Math.round(Math.max(min, Math.min(max, value)));
  };
  return { on, threshold: bounded('threshold', current.threshold, 50000, 900000), idleMin: bounded('idleMin', current.idleMin, 1, 60) };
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
  return !(Number.isFinite(last) && now - last < 1800000);
}
module.exports = { DEFAULT_RULE, CACHE_TAIL, WIDE_TAIL, normalizeRule, lastContext, shouldCompact };
