'use strict';
// Claude Code: the session transcript under ~/.claude/projects (output unchanged, see ../transcript.js).
const fs = require('fs');
const transcript = require('../transcript');
const contextLib = require('../context');
const { windowFor } = require('./models');

// The model of the newest assistant entry (read from the end of the file; cached per size/mtime).
const modelCache = new Map();
function lastModel(file, st) {
  const hit = modelCache.get(file);
  if (hit && hit.size === st.size && hit.mtime === st.mtimeMs) return hit.model;
  let model = null;
  try {
    const len = Math.min(st.size, 256 * 1024);
    const buf = Buffer.alloc(len);
    const fd = fs.openSync(file, 'r');
    try { fs.readSync(fd, buf, 0, len, st.size - len); } finally { fs.closeSync(fd); }
    const lines = buf.toString('utf8').split('\n');
    for (let i = lines.length - 1; i >= 0 && !model; i--) {
      if (!lines[i].includes('"assistant"')) continue;
      try { const e = JSON.parse(lines[i]); if (e.type === 'assistant' && e.message?.model && e.message.model !== '<synthetic>') model = String(e.message.model); } catch { /* cut line */ }
    }
  } catch { model = null; }
  modelCache.set(file, { size: st.size, mtime: st.mtimeMs, model });
  if (modelCache.size > 64) modelCache.delete(modelCache.keys().next().value);
  return model;
}

// a: { session }, ctx: { claudeProjects } -> { blocks, rev, ctx? } | null
function read(a, ctx = {}) {
  if (!a?.session) return null;
  const file = transcript.findTranscript(ctx.claudeProjects, a.session);
  if (!file) return null;
  try {
    const st = fs.statSync(file);
    const out = { blocks: transcript.readBlocks(file), rev: `${a.session}:${st.size}:${Math.round(st.mtimeMs)}` };
    const model = lastModel(file, st);
    const c = contextLib.lastContext(file);
    if (c || model) out.ctx = { tokens: c ? c.tokens : null, window: c ? windowFor('claude', model, c.tokens) : null, model };
    return out;
  } catch { return null; }
}

module.exports = { read };
