'use strict';
// Reader source for Codex agents: the rollout file Codex writes for each session
// ($CODEX_HOME/sessions/YYYY/MM/DD/rollout-<local time>-<session id>.jsonl, append-only JSONL).
// Same block contract as transcript.js: you | say | tools | note | ask, plus n.
//
// Source of truth is the normalized stream `event_msg/item_completed` (real user text, one item per
// tool). The raw `response_item` stream is ignored: it repeats the same work and carries injected
// context. Reasoning and hook text are hidden; tool output is never forwarded (`what` is one line).
// herdr gives no session id for Codex, so findSession() matches by cwd + start time and the
// caller remembers the result per terminal. Unsure -> null (the screen Reader takes over).
const fs = require('fs');
const path = require('path');
const { createTail } = require('./jsonl-tail');
const { choose, follow, SLACK_MS } = require('./pick');

const MAX_BLOCKS = 400;   // sent to the panel (the newest)
const KEEP_BLOCKS = 1200; // kept in memory per file
const META_MAX = 512 * 1024; // session_meta is one long line (instructions included)

const strip = s => String(s || '')
  .replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, '')
  .replace(/<\/?pasted_content[^>]*>/g, '')
  .trim();
const oneLine = v => String(v == null ? '' : v).split('\n')[0].trim().slice(0, 120);
const base = p => (p ? path.basename(String(p)) : '');
const textOf = content => (Array.isArray(content) ? content : []).map(c => (typeof c?.text === 'string' ? c.text : '')).filter(Boolean).join('\n');

// What a finished command did: "Read · app.js", "Search · pattern", "Bash · ls -la".
function commandItem(it) {
  const p = Array.isArray(it.parsed_cmd) ? it.parsed_cmd[0] : null;
  let name = 'Bash', what = '';
  if (p?.type === 'read') { name = 'Read'; what = p.name || base(p.path); }
  else if (p?.type === 'search') { name = 'Search'; what = p.query || p.path; }
  else if (p?.type === 'list_files') { name = 'List'; what = p.path; }
  else what = p?.cmd || (Array.isArray(it.command) ? it.command[it.command.length - 1] : '');
  const failed = it.status === 'failed' || (Number.isFinite(it.exit_code) && it.exit_code !== 0);
  const item = { name, what: oneLine(what) };
  if (failed) item.err = true;
  return item;
}

function fileItems(it) {
  const failed = it.status && it.status !== 'completed';
  const out = Object.entries(it.changes || {}).map(([file, ch]) => {
    const name = ch?.type === 'add' ? 'Write' : ch?.type === 'delete' ? 'Delete' : 'Edit';
    return { name, what: oneLine(base(file)), ...(failed ? { err: true } : {}) };
  });
  return out.length ? out : [{ name: 'Edit', what: '', ...(failed ? { err: true } : {}) }];
}

// Any item type we don't know still shows as one short line (never its payload).
function genericItem(it) {
  const name = String(it.kind || it.type || 'Tool');
  const what = [it.query, it.title, it.name, it.tool].find(v => typeof v === 'string' && v.trim()) || '';
  const failed = it.status === 'failed' || !!it.error;
  return { name, what: oneLine(what), ...(failed ? { err: true } : {}) };
}

function builder() {
  const out = [];
  let seq = 0;
  let pendingAsk = null;
  const info = { tokens: null, window: null, model: null };
  const add = b => {
    const last = out[out.length - 1];
    if (b.t === 'tools' && last?.t === 'tools') { last.items.push(...b.items); return; }
    if (b.t === 'say' && last?.t === 'say') { last.text += '\n\n' + b.text; return; }
    b.n = seq++;
    out.push(b);
    if (out.length > KEEP_BLOCKS) out.splice(0, out.length - KEEP_BLOCKS);
  };
  const tools = items => add({ t: 'tools', items });

  function item(it) {
    switch (it.type) {
      case 'UserMessage': {
        pendingAsk = null; // a new message answers any open question
        const text = strip(textOf(it.content));
        if (text) add({ t: 'you', text });
        return;
      }
      case 'AgentMessage': {
        const text = textOf(it.content).trim();
        if (text) add({ t: 'say', text });
        if (Array.isArray(it.questions) && it.questions.length) {
          const questions = it.questions.filter(q => typeof q?.title === 'string' && q.title.trim()).map(q => ({
            question: q.title.trim(),
            options: (Array.isArray(q.options) ? q.options : []).map(o => (typeof o === 'string' ? o : o?.label)).filter(Boolean).map(label => ({ label: String(label) })),
          }));
          if (questions.length) pendingAsk = questions;
        }
        return;
      }
      case 'CommandExecution': tools([commandItem(it)]); return;
      case 'FileChange': tools(fileItems(it)); return;
      case 'Extension': tools([{ name: it.kind === 'web.search' ? 'Web search' : String(it.kind || 'Tool'), what: oneLine(it.query) }]); return;
      case 'ImageView': tools([{ name: 'Image', what: oneLine(base(it.path)) }]); return;
      case 'ContextCompaction': add({ t: 'note', text: 'compacted' }); return;
      case 'Reasoning': case 'HookPrompt': return; // hidden
      default: tools([genericItem(it)]);
    }
  }

  function feed(e) {
    const p = e?.payload;
    if (!e || !p || typeof p !== 'object') return;
    if (e.type === 'session_meta') { if (Number.isFinite(p.context_window)) info.window = info.window || p.context_window; return; }
    if (e.type === 'turn_context') { if (p.model) info.model = p.model; return; }
    if (e.type !== 'event_msg') return;
    switch (p.type) {
      case 'item_completed': if (p.item && typeof p.item === 'object') item(p.item); return;
      case 'task_started': if (Number.isFinite(p.model_context_window)) info.window = p.model_context_window; return;
      case 'token_count': {
        const u = p.info?.last_token_usage;
        if (u) {
          const n = Number(u.input_tokens);
          if (Number.isFinite(n)) info.tokens = n;
          if (Number.isFinite(p.info.model_context_window)) info.window = p.info.model_context_window;
        }
        return;
      }
      case 'task_complete':
        if (p.error) tools([{ name: 'Error', what: oneLine(p.error.message || p.error.codex_error_info || 'Request failed'), err: true }]);
        return;
      default:
    }
  }

  function result() {
    const res = out.slice(-MAX_BLOCKS).map(b => {
      const c = { ...b };
      if (b.t === 'tools') c.items = b.items.map(x => ({ ...x }));
      return c;
    });
    if (pendingAsk) res.push({ t: 'ask', questions: pendingAsk });
    return res;
  }
  const context = () => (info.tokens == null ? null : { tokens: info.tokens, window: info.window, model: info.model });
  return { feed, result, context };
}

// A plain list of entries -> blocks (tests, one-off use).
function blocks(entries) {
  const b = builder();
  for (const e of entries) b.feed(e);
  return b.result().map(({ n, ...rest }) => rest);
}

function createReader({ now = () => Date.now(), procRoot = '/proc' } = {}) {
  const tail = createTail({ create: () => ({ b: builder() }), onLine: (s, e) => s.b.feed(e) });
  const metaCache = new Map(); // file -> session_meta payload (a rollout's first line never changes)

  function metaOf(file) {
    if (metaCache.has(file)) return metaCache.get(file);
    let meta = null;
    try {
      const fd = fs.openSync(file, 'r');
      try {
        const buf = Buffer.alloc(META_MAX);
        const got = fs.readSync(fd, buf, 0, META_MAX, 0);
        const nl = buf.indexOf(10);
        const line = buf.toString('utf8', 0, nl < 0 ? got : nl);
        const e = nl < 0 && got === META_MAX ? null : JSON.parse(line);
        if (e?.type === 'session_meta' && e.payload?.id) meta = e.payload;
      } finally { fs.closeSync(fd); }
    } catch { meta = null; }
    if (meta) { metaCache.set(file, meta); if (metaCache.size > 500) metaCache.delete(metaCache.keys().next().value); }
    return meta;
  }

  // CODEX_HOME of running codex processes working in this folder (account the pane was started with).
  function procHomes(cwd) {
    const homes = new Set();
    let pids = [];
    try { pids = fs.readdirSync(procRoot).filter(x => /^\d+$/.test(x)); } catch { return homes; }
    for (const pid of pids) {
      try {
        if (fs.readFileSync(path.join(procRoot, pid, 'comm'), 'utf8').trim() !== 'codex') continue;
        if (fs.readlinkSync(path.join(procRoot, pid, 'cwd')) !== cwd) continue;
        const env = fs.readFileSync(path.join(procRoot, pid, 'environ'), 'utf8').split('\0');
        const h = env.find(x => x.startsWith('CODEX_HOME='));
        if (h) homes.add(h.slice('CODEX_HOME='.length));
      } catch { /* process gone or not ours */ }
    }
    return homes;
  }

  const pad = n => String(n).padStart(2, '0');
  function dayDirs(home, from, to) {
    const dirs = [];
    const d = new Date(from); d.setHours(0, 0, 0, 0);
    for (let i = 0; i < 10 && d.getTime() <= to; i++, d.setDate(d.getDate() + 1)) {
      dirs.push(path.join(home, 'sessions', String(d.getFullYear()), pad(d.getMonth() + 1), pad(d.getDate())));
    }
    return dirs;
  }

  function candidates(homes, cwd, from, to) {
    const found = [];
    for (const home of homes) {
      for (const dir of dayDirs(home, from, to)) {
        let names = [];
        try { names = fs.readdirSync(dir); } catch { continue; }
        for (const name of names) {
          if (!/^rollout-.*\.jsonl$/.test(name)) continue;
          const file = path.join(dir, name);
          const meta = metaOf(file);
          if (!meta || path.resolve(String(meta.cwd || '')) !== cwd) continue;
          let mtime = 0; try { mtime = fs.statSync(file).mtimeMs; } catch { continue; }
          found.push({ file, session: meta.id, start: Date.parse(meta.timestamp) || 0, mtime });
        }
      }
    }
    return found;
  }

  // ctx: { homes: [dirs to search], cwd (absolute), since (ms the pane was born, or null),
  //        known: { session, file } | null, taken: Set of session ids used by other terminals }
  // -> { session, file } | null
  // A remembered rollout is kept while it is the live one; when it has stopped growing and exactly one
  // other unclaimed rollout of the same account and folder started after its last write (/new), that one wins.
  const lastCheck = new Map(); // known file -> last time the folder was searched for a newer rollout
  function findSession({ homes, cwd, since = null, known = null, taken = new Set() } = {}) {
    const t = now();
    if (known?.file && fs.existsSync(known.file) && metaOf(known.file)?.id === known.session) {
      let mtime = 0; try { mtime = fs.statSync(known.file).mtimeMs; } catch { return { session: known.session, file: known.file }; }
      if (cwd && t - mtime >= 5000 && t - (lastCheck.get(known.file) || 0) >= 5000) {
        lastCheck.set(known.file, t);
        if (lastCheck.size > 200) lastCheck.delete(lastCheck.keys().next().value);
        const home = path.resolve(known.file, '..', '..', '..', '..', '..'); // <home>/sessions/Y/M/D/<file>
        const next = follow(candidates([home], cwd, mtime - 86400000, t), { session: known.session, mtime }, { taken, now: t });
        if (next) return { session: next.session, file: next.file };
      }
      return { session: known.session, file: known.file };
    }
    if (!cwd || !homes?.length) return null;
    const hint = [...procHomes(cwd)].filter(h => homes.includes(h));
    const from = since != null ? since - SLACK_MS - 86400000 : t - 86400000;
    const pick = choose(candidates(hint.length ? hint : homes, cwd, from, t), { since, taken, now: t });
    return pick ? { session: pick.session, file: pick.file } : null;
  }

  // a: { session }, ctx: { file } -> { blocks, rev, ctx } | null
  function read(a, ctx = {}) {
    const file = ctx.file;
    if (!a?.session || !file) return null;
    try {
      const c = tail.read(file);
      return { blocks: c.state.b.result(), rev: `${a.session}:${c.size}:${Math.round(c.mtime)}`, ctx: c.state.b.context() };
    } catch { return null; }
  }

  return { findSession, read, forget: file => tail.forget(file) };
}

module.exports = { ...createReader(), createReader, blocks, builder };
