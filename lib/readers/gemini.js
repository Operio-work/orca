'use strict';
// Reader source for Gemini CLI: its session files, ~/.gemini/tmp/<project>/chats/session-*.jsonl
// (under an account's GEMINI_CLI_HOME the same tree sits in <account>/.gemini/tmp).
//
// File shape: a header line {sessionId, projectHash, startTime, …}, message lines
// {id, type:'user'|'gemini'|'info'|'error', content, toolCalls?, tokens?, model?, thoughts?} and patch
// lines {"$set": {...}}. A message is written again (same id) when its tool calls finish: the last
// write wins, the first position stays. {"$set":{"messages":[…]}} replaces the whole list.
// Thoughts are hidden; tool output (result, resultDisplay) is never kept. The older single-document
// session-*.json files are not read (no live agent writes them).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { createTail } = require('./jsonl-tail');
const { choose, follow, SLACK_MS } = require('./pick');
const { windowFor } = require('./models');

const MAX_BLOCKS = 400;
const KEEP_MESSAGES = 1500;
const HEADER_MAX = 64 * 1024;

const strip = s => String(s || '')
  .replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, '')
  .replace(/<\/?pasted_content[^>]*>/g, '')
  .trim();
const oneLine = v => String(v == null ? '' : v).split('\n')[0].trim().slice(0, 120);
const base = p => (p ? path.basename(String(p)) : '');
const textOf = c => (Array.isArray(c) ? c.map(x => (typeof x?.text === 'string' ? x.text : '')).join('\n') : typeof c === 'string' ? c : '');

const NAMES = {
  run_shell_command: 'Bash', read_file: 'Read', read_many_files: 'Read', replace: 'Edit', write_file: 'Write',
  grep_search: 'Grep', search_file_content: 'Grep', list_directory: 'List', glob: 'Glob', google_web_search: 'Web search', web_fetch: 'Fetch',
};
const HIDDEN_TOOLS = new Set(['update_topic']); // status-title tool, not work

function toolWhat(name, args) {
  const a = args && typeof args === 'object' ? args : {};
  const file = a.file_path || a.absolute_path || a.path || a.dir_path;
  if (['read_file', 'replace', 'write_file'].includes(name)) return oneLine(base(file));
  const v = [a.description, a.command, a.pattern, a.query, a.url, file].find(x => typeof x === 'string' && x.trim());
  return oneLine(v || '');
}

// Keeps only what the Reader needs from a message (results and long outputs are dropped on arrival).
function compact(m) {
  const c = { id: String(m.id), type: m.type };
  if (m.type === 'user') c.text = strip(textOf(m.content));
  else if (m.type === 'gemini') {
    c.text = typeof m.content === 'string' ? m.content.trim() : strip(textOf(m.content));
    if (m.tokens && Number.isFinite(Number(m.tokens.input))) c.tokens = Number(m.tokens.input);
    if (m.model) c.model = String(m.model);
    c.tools = (Array.isArray(m.toolCalls) ? m.toolCalls : []).filter(t => t && !HIDDEN_TOOLS.has(t.name)).map(t => {
      const item = { name: NAMES[t.name] || String(t.displayName || t.name || 'Tool'), what: toolWhat(t.name, t.args) };
      if (t.status === 'error' || t.status === 'cancelled') item.err = true;
      return item;
    });
  } else c.text = oneLine(textOf(m.content)); // info / error / warning notices
  return c;
}

function builder() {
  let order = []; // ids, first-appearance order
  let byId = new Map();
  let header = null;
  let blocksCache = null;
  const ingest = m => {
    if (!m || typeof m !== 'object' || m.id == null || typeof m.type !== 'string') return;
    const c = compact(m);
    if (!byId.has(c.id)) {
      order.push(c.id);
      if (order.length > KEEP_MESSAGES) byId.delete(order.shift());
    }
    byId.set(c.id, c);
    blocksCache = null;
  };
  function feed(e) {
    if (!e || typeof e !== 'object') return;
    if (e.sessionId && e.startTime && !header) { header = { session: e.sessionId, start: Date.parse(e.startTime) || 0 }; return; }
    if (e.$set) {
      if (Array.isArray(e.$set.messages)) { order = []; byId = new Map(); blocksCache = null; e.$set.messages.forEach(ingest); }
      return;
    }
    ingest(e);
  }

  function build() {
    const out = [];
    let seq = 0;
    const add = b => {
      const last = out[out.length - 1];
      if (b.t === 'tools' && last?.t === 'tools') { last.items.push(...b.items); return; }
      if (b.t === 'say' && last?.t === 'say') { last.text += '\n\n' + b.text; return; }
      b.n = seq++;
      out.push(b);
    };
    for (const id of order) {
      const m = byId.get(id);
      if (m.type === 'user') { if (m.text) add({ t: 'you', text: m.text }); }
      else if (m.type === 'gemini') {
        if (m.text) add({ t: 'say', text: m.text });
        if (m.tools.length) add({ t: 'tools', items: m.tools.map(x => ({ ...x })) });
      } else if (m.type === 'error') add({ t: 'tools', items: [{ name: 'Error', what: m.text, err: true }] });
      else if (m.type === 'info' && /compress|compact|summar/i.test(m.text)) add({ t: 'note', text: 'compacted' });
    }
    return out;
  }
  function result() {
    if (!blocksCache) blocksCache = build();
    return blocksCache.slice(-MAX_BLOCKS).map(b => (b.t === 'tools' ? { ...b, items: b.items.map(x => ({ ...x })) } : { ...b }));
  }
  function context() {
    for (let i = order.length - 1; i >= 0; i--) {
      const m = byId.get(order[i]);
      if (m.type === 'gemini' && m.tokens != null) return { tokens: m.tokens, window: windowFor('gemini', m.model, m.tokens), model: m.model || null };
    }
    return null;
  }
  return { feed, result, context, header: () => header };
}

// A list of lines/objects -> blocks (tests, one-off use).
function blocks(entries) {
  const b = builder();
  for (const e of entries) b.feed(e);
  return b.result().map(({ n, ...rest }) => rest);
}

function createReader({ now = () => Date.now() } = {}) {
  const tail = createTail({ create: () => ({ b: builder() }), onLine: (s, e) => s.b.feed(e) });
  const headCache = new Map(); // file -> { session, start }

  function headerOf(file) {
    if (headCache.has(file)) return headCache.get(file);
    let h = null;
    try {
      const fd = fs.openSync(file, 'r');
      try {
        const buf = Buffer.alloc(HEADER_MAX);
        const got = fs.readSync(fd, buf, 0, HEADER_MAX, 0);
        const nl = buf.indexOf(10);
        if (nl >= 0 || got < HEADER_MAX) {
          const e = JSON.parse(buf.toString('utf8', 0, nl < 0 ? got : nl));
          if (e?.sessionId && e.startTime) h = { session: String(e.sessionId), start: Date.parse(e.startTime) || 0 };
        }
      } finally { fs.closeSync(fd); }
    } catch { h = null; }
    if (h) { headCache.set(file, h); if (headCache.size > 500) headCache.delete(headCache.keys().next().value); }
    return h;
  }

  // Project folders of a tmp dir that belong to this cwd (or a parent folder): named by the
  // sha256 of the project root, or holding a .project_root file with it.
  function projectDirs(tmp, cwd) {
    const roots = [];
    for (let d = cwd, i = 0; i < 8; i++) { roots.push(d); const up = path.dirname(d); if (up === d) break; d = up; }
    const hashes = new Map(roots.map(r => [crypto.createHash('sha256').update(r).digest('hex'), r]));
    let names = [];
    try { names = fs.readdirSync(tmp); } catch { return []; }
    const dirs = [];
    for (const name of names) {
      let root = hashes.has(name) ? hashes.get(name) : null;
      if (!root) { try { root = fs.readFileSync(path.join(tmp, name, '.project_root'), 'utf8').trim(); } catch { continue; } }
      if (roots.includes(root)) dirs.push(path.join(tmp, name));
    }
    return dirs;
  }

  function candidates(homes, cwd) {
    const found = [];
    for (const tmp of homes) {
      for (const dir of projectDirs(tmp, cwd)) {
        const chats = path.join(dir, 'chats');
        let names = [];
        try { names = fs.readdirSync(chats); } catch { continue; }
        for (const name of names) {
          if (!/^session-.*\.jsonl$/.test(name)) continue;
          const file = path.join(chats, name);
          const h = headerOf(file);
          if (!h) continue;
          let mtime = 0; try { mtime = fs.statSync(file).mtimeMs; } catch { continue; }
          found.push({ file, session: h.session, start: h.start, mtime });
        }
      }
    }
    return found;
  }

  const lastCheck = new Map();
  // ctx: { homes: [tmp dirs], cwd (absolute), since, known: { session, file } | null, taken: Set } -> { session, file } | null
  function findSession({ homes, cwd, since = null, known = null, taken = new Set() } = {}) {
    const t = now();
    if (known?.file && fs.existsSync(known.file) && headerOf(known.file)?.session === known.session) {
      let mtime = 0; try { mtime = fs.statSync(known.file).mtimeMs; } catch { return known; }
      if (cwd && homes?.length && t - mtime >= 5000 && t - (lastCheck.get(known.file) || 0) >= 5000) {
        lastCheck.set(known.file, t);
        if (lastCheck.size > 200) lastCheck.delete(lastCheck.keys().next().value);
        const next = follow(candidates(homes, cwd), { session: known.session, mtime }, { taken, now: t });
        if (next) return { session: next.session, file: next.file };
      }
      return { session: known.session, file: known.file };
    }
    if (!cwd || !homes?.length) return null;
    const pick = choose(candidates(homes, cwd), { since, taken, now: t });
    return pick ? { session: pick.session, file: pick.file } : null;
  }

  // a: { session }, ctx: { file } -> { blocks, rev, ctx } | null
  function read(a, ctx = {}) {
    if (!a?.session || !ctx.file) return null;
    try {
      const c = tail.read(ctx.file);
      return { blocks: c.state.b.result(), rev: `${a.session}:${c.size}:${Math.round(c.mtime)}`, ctx: c.state.b.context() };
    } catch { return null; }
  }
  return { findSession, read, forget: file => tail.forget(file) };
}

module.exports = { ...createReader(), createReader, blocks, builder, SLACK_MS };
