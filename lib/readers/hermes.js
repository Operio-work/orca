'use strict';
// Reader source for Hermes: its session database, ~/.hermes/state.db (SQLite, read-only here).
// Tables used: sessions(id, cwd, started_at, ended_at, model, …) and messages(session_id, role, content,
// tool_calls JSON, tool_call_id, tool_name, active, _compressed_summary, …). Only rows with active=1 are the
// live conversation (the compressor flips replaced history to active=0). Reasoning is hidden; tool output
// is only looked at to mark a failed call and is never forwarded.
// node:sqlite is optional (Node 20 keeps the screen Reader), like the OpenCode Reader.
const fs = require('fs');
const path = require('path');
const { choose, follow, SLACK_MS } = require('./pick');
const { windowFor } = require('./models');

const MAX_BLOCKS = 400;
const KEEP_BLOCKS = 1200;

const strip = s => String(s || '')
  .replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, '')
  .replace(/<\/?pasted_content[^>]*>/g, '')
  .trim();
const oneLine = v => String(v == null ? '' : v).split('\n')[0].trim().slice(0, 120);
const base = p => (p ? path.basename(String(p)) : '');
const json = v => { try { return JSON.parse(v); } catch { return null; } };

const NAMES = {
  terminal: 'Bash', patch: 'Edit', write_file: 'Write', read_file: 'Read', search_files: 'Grep',
  process_manage: 'Process', skill_view: 'Skill', skill_manage: 'Skill', tool_search: 'Tool search',
};
function toolItem(call) {
  const name = call?.function?.name || call?.name || 'tool';
  const args = json(call?.function?.arguments) || {};
  let what = '';
  if (['patch', 'write_file', 'read_file'].includes(name)) what = base(args.path || args.file_path);
  else if (name === 'tool_search') what = Array.isArray(args.queries) ? args.queries[0] : '';
  else what = [args.command, args.pattern, args.name, args.query, args.path, args.description].find(x => typeof x === 'string' && x.trim()) || '';
  return { name: NAMES[name] || String(name).replace(/^./, c => c.toUpperCase()), what: oneLine(what) };
}
// A tool result that says it failed (exit code, success:false, or an error with no exit code).
function failed(content) {
  const j = json(content);
  if (!j || typeof j !== 'object' || Array.isArray(j)) return false;
  if (typeof j.exit_code === 'number') return j.exit_code !== 0;
  if (j.success === false) return true;
  return typeof j.error === 'string' && j.error.trim() !== '';
}

// rows: messages (active=1, ordered by id) -> blocks with n
function blocks(rows) {
  const out = [];
  const byCall = new Map(); // tool_call_id -> item
  let seq = 0;
  const add = b => {
    const last = out[out.length - 1];
    if (b.t === 'tools' && last?.t === 'tools') { last.items.push(...b.items); return; }
    if (b.t === 'say' && last?.t === 'say') { last.text += '\n\n' + b.text; return; }
    b.n = seq++;
    out.push(b);
    if (out.length > KEEP_BLOCKS) out.splice(0, out.length - KEEP_BLOCKS);
  };
  for (const r of rows) {
    if (r.role === 'user') { const text = strip(r.content); if (text) add({ t: 'you', text }); }
    else if (r.role === 'assistant') {
      if (r._compressed_summary) { add({ t: 'note', text: 'compacted' }); continue; }
      const text = String(r.content || '').trim();
      if (text) add({ t: 'say', text });
      const calls = json(r.tool_calls);
      if (Array.isArray(calls) && calls.length) {
        const items = calls.map(toolItem);
        calls.forEach((c, i) => { const id = c.call_id || c.id; if (id) byCall.set(id, items[i]); });
        add({ t: 'tools', items });
      }
    } else if (r.role === 'tool' && r.tool_call_id) {
      const item = byCall.get(r.tool_call_id);
      if (item && failed(r.content)) item.err = true;
    }
  }
  return out;
}
const copy = list => list.map(b => (b.t === 'tools' ? { ...b, items: b.items.map(x => ({ ...x })) } : { ...b }));

function createReader({ loadSqlite = () => require('node:sqlite'), now = () => Date.now() } = {}) {
  const connections = new Map();
  const parsed = new Map(); // `${file}\0${id}` -> { rev, blocks, ctx }

  function dbFor(file) {
    if (!file || !fs.existsSync(file)) return null;
    let db = connections.get(file);
    if (db) return db;
    try {
      const { DatabaseSync } = loadSqlite();
      db = new DatabaseSync(file, { readOnly: true });
      db.exec('PRAGMA busy_timeout = 1000');
      connections.set(file, db);
      return db;
    } catch { return null; }
  }

  // Sessions of this folder (ended_at IS NULL = still open) with their last activity.
  function candidates(db, cwd) {
    try {
      return db.prepare(`SELECT s.id, s.started_at, COALESCE(MAX(m.timestamp), s.started_at) AS last
        FROM sessions s LEFT JOIN messages m ON m.session_id = s.id
        WHERE s.cwd = ? AND s.ended_at IS NULL GROUP BY s.id ORDER BY s.started_at DESC LIMIT 100`).all(cwd)
        .map(r => ({ session: r.id, start: r.started_at * 1000, mtime: r.last * 1000 }));
    } catch { return []; }
  }

  // ctx: { file (state.db), cwd (absolute), since, known: { session } | null, taken: Set } -> { session } | null
  function findSession({ file, cwd, since = null, known = null, taken = new Set() } = {}) {
    const db = dbFor(file);
    if (!db || !cwd) return null;
    const t = now();
    const list = candidates(db, cwd);
    if (known?.session) {
      let row = null;
      try { row = db.prepare('SELECT id, ended_at, started_at, cwd FROM sessions WHERE id = ?').get(known.session); } catch { /* none */ }
      if (row) {
        const last = (() => { try { return db.prepare('SELECT MAX(timestamp) AS t FROM messages WHERE session_id = ?').get(known.session)?.t; } catch { return null; } })() || row.started_at;
        const next = follow(list, { session: known.session, mtime: last * 1000 }, { taken, now: t });
        return { session: next ? next.session : known.session };
      }
    }
    const pick = choose(list, { since, taken, now: t });
    return pick ? { session: pick.session } : null;
  }

  // a: { session }, ctx: { file } -> { blocks, rev, ctx } | null
  function read(a, ctx = {}) {
    const db = dbFor(ctx.file);
    if (!db || !a?.session) return null;
    try {
      const s = db.prepare('SELECT id, model, input_tokens, output_tokens FROM sessions WHERE id = ?').get(a.session);
      if (!s) return null;
      const c = db.prepare(`SELECT COUNT(*) AS n, COALESCE(MAX(id), 0) AS maxid, COALESCE(SUM(active), 0) AS act, COALESCE(MAX(timestamp), 0) AS ts
        FROM messages WHERE session_id = ?`).get(a.session);
      const rev = `${a.session}:${c.maxid}:${c.n}:${c.act}:${Math.round(c.ts * 1000)}`;
      const key = `${ctx.file}\0${a.session}`;
      const hit = parsed.get(key);
      if (hit?.rev === rev) return { blocks: copy(hit.blocks.slice(-MAX_BLOCKS)), rev, ctx: hit.ctx };
      const rows = db.prepare(`SELECT role, content, tool_calls, tool_call_id, _compressed_summary FROM messages
        WHERE session_id = ? AND active = 1 ORDER BY id`).all(a.session);
      const value = { rev, blocks: blocks(rows), ctx: { tokens: null, window: windowFor('hermes', s.model, 0), model: s.model || null } };
      parsed.set(key, value);
      if (parsed.size > 64) parsed.delete(parsed.keys().next().value);
      return { blocks: copy(value.blocks.slice(-MAX_BLOCKS)), rev, ctx: value.ctx };
    } catch { return null; }
  }

  function close(file) {
    const db = connections.get(file);
    if (db) { try { db.close(); } catch { /* closed */ } connections.delete(file); }
    for (const k of parsed.keys()) if (k.startsWith(file + '\0')) parsed.delete(k);
  }

  return { findSession, read, close };
}

module.exports = { ...createReader(), createReader, blocks, SLACK_MS };
