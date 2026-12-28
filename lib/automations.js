'use strict';

// Automations: n8n workflows shown as cards on the board, read only.
//
// Setup (Admin → Automations): one or more n8n instances, each with its address, an API key
// and a tag. Only workflows carrying that tag get a card (default "orca"), so a busy n8n does
// not flood the board. Kept in CONFIG_DIR/automations.json, mode 0600. The key never leaves
// this file except in the X-N8N-API-KEY header to that instance: list() gives the last 4
// characters, and nothing here logs it.
//
// Polling: every instance, two calls per round (its tagged workflows, its latest executions).
// A card's state comes from its workflow's newest execution:
//   running / new   → working
//   waiting         → blocked (a Wait or approval step is holding the run: someone must act)
//   error / crashed → blocked until someone marks it seen or a later run succeeds
//   anything else   → idle, and "off" when the workflow is not active
// Nothing here writes to n8n: no run, retry or activate (that is a later release).

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const NAME_MAX = 60;
const TAG_RE = /^[\p{L}\p{N} _.-]{1,40}$/u;
const KEY_RE = /^[\x21-\x7e]{8,2048}$/; // printable, no spaces
const PAGE = 250;          // n8n's largest page
const BODY_MAX = 4 << 20;  // a run with its data can be large; we stop reading past this
const TIMEOUT = 8000;
const RUNS_SHOWN = 10;

const hint = v => '****' + String(v).slice(-4);
const clip = (s, n) => { s = String(s ?? '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

// "https://n8n.example.com/", "http://10.0.0.5:5678/api/v1" → "https://n8n.example.com", "http://10.0.0.5:5678"
function cleanUrl(raw) {
  let u;
  try { u = new URL(String(raw || '').trim()); } catch { throw new Error('bad_url'); }
  if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password || u.search || u.hash) throw new Error('bad_url');
  const p = u.pathname.replace(/\/+$/, '').replace(/\/api\/v1$/, '');
  return u.origin + p;
}

function createAutomations({ file, log = () => {}, fetchImpl = globalThis.fetch, now = Date.now } = {}) {
  let conf = { instances: [], seen: {} };
  try { conf = { ...conf, ...JSON.parse(fs.readFileSync(file, 'utf8')) }; } catch { /* none yet */ }
  if (!Array.isArray(conf.instances)) conf.instances = [];
  if (!conf.seen || typeof conf.seen !== 'object') conf.seen = {};
  const live = new Map(); // instance id -> { ok, error, workflows: [], runs: Map(workflowId -> newest run), at }

  function save() {
    const dir = path.dirname(file);
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    const tmp = path.join(dir, `.automations.json.${process.pid}.tmp`);
    fs.writeFileSync(tmp, JSON.stringify(conf, null, 2) + '\n', { mode: 0o600 });
    fs.chmodSync(tmp, 0o600);
    fs.renameSync(tmp, file);
  }

  async function api(inst, p, { max = BODY_MAX } = {}) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), TIMEOUT);
    let res;
    try {
      res = await fetchImpl(inst.url + '/api/v1' + p, { headers: { 'X-N8N-API-KEY': inst.key, Accept: 'application/json' }, signal: ctl.signal, redirect: 'error' });
    } catch (e) {
      clearTimeout(timer);
      throw new Error(e.name === 'AbortError' ? 'timeout' : 'unreachable');
    }
    try {
      if (res.status === 401 || res.status === 403) throw new Error('bad_key');
      if (!res.ok) throw new Error('http_' + res.status);
      const text = await res.text();
      if (text.length > max) throw new Error('too_big');
      try { return JSON.parse(text); } catch { throw new Error('not_n8n'); }
    } finally { clearTimeout(timer); }
  }

  async function workflowsOf(inst) {
    const out = [];
    let cursor = '';
    for (let i = 0; i < 4; i++) {
      const q = new URLSearchParams({ limit: String(PAGE) });
      if (inst.tag) q.set('tags', inst.tag);
      if (cursor) q.set('cursor', cursor);
      const j = await api(inst, '/workflows?' + q);
      if (!Array.isArray(j?.data)) throw new Error('not_n8n');
      out.push(...j.data);
      cursor = j.nextCursor;
      if (!cursor) break;
    }
    return out.map(w => ({ id: String(w.id), name: clip(w.name || w.id, 80), active: !!w.active }));
  }

  // The newest run of each workflow, from the instance's latest PAGE runs.
  async function newestRuns(inst) {
    const j = await api(inst, '/executions?' + new URLSearchParams({ limit: String(PAGE) }));
    if (!Array.isArray(j?.data)) throw new Error('not_n8n');
    const by = new Map();
    for (const r of j.data) {
      const wf = String(r.workflowId ?? '');
      const run = shapeRun(r);
      const cur = by.get(wf);
      if (!cur || run.startedAt > cur.startedAt) by.set(wf, run);
    }
    return by;
  }

  function shapeRun(r) {
    let status = String(r.status || '');
    if (!status) status = r.finished ? 'success' : r.stoppedAt ? 'error' : 'running';
    return {
      id: String(r.id),
      status,
      startedAt: Date.parse(r.startedAt) || 0,
      stoppedAt: Date.parse(r.stoppedAt) || null,
      mode: clip(r.mode, 20) || null,
    };
  }

  async function pollOne(inst) {
    try {
      const [workflows, runs] = await Promise.all([workflowsOf(inst), newestRuns(inst)]);
      const prev = live.get(inst.id);
      if (!prev?.ok) log('automations.ok', { instance: inst.id, workflows: workflows.length });
      live.set(inst.id, { ok: true, error: null, workflows, runs, at: now() });
    } catch (e) {
      const prev = live.get(inst.id);
      if (prev?.error !== e.message) log('automations.error', { instance: inst.id, error: e.message });
      // Keep the last good cards (marked stale) so a blip does not empty the board.
      live.set(inst.id, { ...(prev || { workflows: [], runs: new Map() }), ok: false, error: e.message, at: now() });
    }
  }

  let polling = null;
  function poll() {
    if (!polling) polling = Promise.all(conf.instances.map(pollOne)).finally(() => { polling = null; });
    return polling;
  }

  const cardId = (inst, wfId) => `n8n:${inst.id}:${wfId}`;
  function parseCard(id) {
    const m = /^n8n:([a-z0-9]{6,16}):([A-Za-z0-9_-]{1,64})$/.exec(String(id || ''));
    if (!m) return null;
    const inst = conf.instances.find(x => x.id === m[1]);
    return inst ? { inst, wf: m[2], id: String(id) } : null;
  }

  function cardState(id, wf, run) {
    if (run && (run.status === 'running' || run.status === 'new')) return { status: 'working', reason: 'running' };
    if (run?.status === 'waiting') return { status: 'blocked', reason: 'waiting' };
    if (run && (run.status === 'error' || run.status === 'crashed') && conf.seen[id] !== run.id) return { status: 'blocked', reason: 'failed' };
    if (!wf.active) return { status: 'idle', reason: 'off' };
    return { status: 'idle', reason: run ? (run.status === 'success' ? 'ok' : run.status === 'error' || run.status === 'crashed' ? 'failedSeen' : run.status) : 'none' };
  }

  // What the board shows. links = the n8n editor addresses (only for people who may open n8n).
  // Nothing that changes on every poll goes in here, so the board's 304 keeps working.
  function view({ links = false } = {}) {
    const cards = [], instances = [];
    for (const inst of conf.instances) {
      const l = live.get(inst.id);
      instances.push({ id: inst.id, name: inst.name, ok: l ? l.ok : null, error: l?.error || null });
      for (const wf of l?.workflows || []) {
        const id = cardId(inst, wf.id);
        const run = l.runs.get(wf.id) || null;
        const st = cardState(id, wf, run);
        cards.push({
          id, instance: inst.id, space: inst.name, name: wf.name, active: wf.active, ...st, stale: !l.ok,
          last: run ? { id: run.id, status: run.status, at: run.startedAt, took: run.stoppedAt ? Math.max(0, run.stoppedAt - run.startedAt) : null } : null,
          url: links ? `${inst.url}/workflow/${encodeURIComponent(wf.id)}` : undefined,
        });
      }
    }
    const rank = { blocked: 0, working: 1, idle: 2 };
    cards.sort((a, b) => (rank[a.status] - rank[b.status]) || a.name.localeCompare(b.name, 'en', { numeric: true }));
    return { instances, cards };
  }

  // The card's detail: its last runs, and the error of the newest failed one.
  async function runs(id, { links = false } = {}) {
    const c = parseCard(id);
    if (!c) throw new Error('not_found');
    const j = await api(c.inst, '/executions?' + new URLSearchParams({ workflowId: c.wf, limit: String(RUNS_SHOWN) }));
    if (!Array.isArray(j?.data)) throw new Error('not_n8n');
    const list = j.data.map(shapeRun).sort((a, b) => b.startedAt - a.startedAt).slice(0, RUNS_SHOWN);
    let error = null;
    const failed = list.find(r => r.status === 'error' || r.status === 'crashed');
    if (failed) {
      try {
        const d = await api(c.inst, `/executions/${encodeURIComponent(failed.id)}?includeData=true`);
        const rd = d?.data?.resultData || {};
        const msg = rd.error?.message || rd.error?.description || '';
        error = { run: failed.id, node: clip(rd.lastNodeExecuted || rd.error?.node?.name || '', 80) || null, message: clip(msg, 300) || null };
      } catch (e) { error = { run: failed.id, node: null, message: null, unread: e.message }; }
    }
    return {
      id: c.id, runs: list.map(r => ({ ...r, took: r.stoppedAt ? Math.max(0, r.stoppedAt - r.startedAt) : null, url: links ? `${c.inst.url}/workflow/${encodeURIComponent(c.wf)}/executions/${encodeURIComponent(r.id)}` : undefined })),
      error, seen: conf.seen[c.id] || null,
    };
  }

  // "Mark seen": this failed run stops asking for attention (a newer failure asks again).
  function seen(id, runId) {
    const c = parseCard(id);
    if (!c) throw new Error('not_found');
    const run = live.get(c.inst.id)?.runs.get(c.wf);
    const rid = String(runId || run?.id || '');
    if (!rid) throw new Error('no_run');
    conf.seen[c.id] = rid;
    save();
    return { id: c.id, seen: rid };
  }

  // Admin side. Never returns the key.
  function list() {
    return conf.instances.map(x => {
      const l = live.get(x.id);
      return { id: x.id, name: x.name, url: x.url, tag: x.tag, hint: hint(x.key), ok: l ? l.ok : null, error: l?.error || null, workflows: l?.workflows?.length ?? null };
    });
  }

  function put(body) {
    const name = clip(body.name, NAME_MAX);
    if (!name) throw new Error('bad_name');
    const url = cleanUrl(body.url);
    const tag = body.tag == null ? 'orca' : String(body.tag).trim();
    if (tag && !TAG_RE.test(tag)) throw new Error('bad_tag');
    const key = body.key == null || body.key === '' ? null : String(body.key).trim();
    if (key != null && !KEY_RE.test(key)) throw new Error('bad_key_format');
    let inst = body.id ? conf.instances.find(x => x.id === String(body.id)) : null;
    if (body.id && !inst) throw new Error('not_found');
    if (!inst) {
      if (!key) throw new Error('key_needed');
      if (conf.instances.length >= 10) throw new Error('too_many');
      inst = { id: crypto.randomBytes(5).toString('hex'), name, url, tag, key };
      conf.instances.push(inst);
    } else {
      Object.assign(inst, { name, url, tag });
      if (key) inst.key = key;
      live.delete(inst.id);
    }
    save();
    return { id: inst.id, name, url, tag, hint: hint(inst.key) };
  }

  function remove(id) {
    const i = conf.instances.findIndex(x => x.id === String(id));
    if (i < 0) throw new Error('not_found');
    const [inst] = conf.instances.splice(i, 1);
    for (const k of Object.keys(conf.seen)) if (k.startsWith(`n8n:${inst.id}:`)) delete conf.seen[k];
    live.delete(inst.id);
    save();
    return { id: inst.id, name: inst.name };
  }

  // Check one instance now (after a save, or the Test button).
  async function test(id) {
    const inst = conf.instances.find(x => x.id === String(id));
    if (!inst) throw new Error('not_found');
    await pollOne(inst);
    return list().find(x => x.id === inst.id);
  }

  const count = () => conf.instances.length;
  return { list, put, remove, test, poll, view, runs, seen, count };
}

module.exports = { createAutomations, cleanUrl };

// The demo board (operio-orca demo): three sample workflows, no network, nothing saved.
function createDemoAutomations({ now = Date.now } = {}) {
  const t0 = now();
  const min = 60e3;
  const seen = {};
  const cards = () => [
    { id: 'n8n:demo000001:1', instance: 'demo000001', space: 'Operations', name: 'New booking → calendar', active: true, status: 'blocked', reason: 'waiting', stale: false, last: { id: '310', status: 'waiting', at: t0 - 6 * min, took: null } },
    { id: 'n8n:demo000001:2', instance: 'demo000001', space: 'Operations', name: 'Invoice reminders', active: true, ...(seen['n8n:demo000001:2'] ? { status: 'idle', reason: 'failedSeen' } : { status: 'blocked', reason: 'failed' }), stale: false, last: { id: '305', status: 'error', at: t0 - 42 * min, took: 3200 } },
    { id: 'n8n:demo000001:3', instance: 'demo000001', space: 'Operations', name: 'Daily sales summary', active: true, status: 'idle', reason: 'ok', stale: false, last: { id: '298', status: 'success', at: t0 - 3 * 60 * min, took: 8400 } },
  ];
  const runList = {
    'n8n:demo000001:1': [{ id: '310', status: 'waiting', startedAt: t0 - 6 * min, stoppedAt: null }, { id: '301', status: 'success', startedAt: t0 - 2 * 60 * min, stoppedAt: t0 - 2 * 60 * min + 2100 }],
    'n8n:demo000001:2': [{ id: '305', status: 'error', startedAt: t0 - 42 * min, stoppedAt: t0 - 42 * min + 3200 }, { id: '280', status: 'success', startedAt: t0 - 24 * 60 * min, stoppedAt: t0 - 24 * 60 * min + 2900 }],
    'n8n:demo000001:3': [{ id: '298', status: 'success', startedAt: t0 - 3 * 60 * min, stoppedAt: t0 - 3 * 60 * min + 8400 }],
  };
  return {
    demo: true,
    list: () => [], count: () => 1, poll: async () => {},
    view: () => ({ instances: [{ id: 'demo000001', name: 'Operations', ok: true, error: null }], cards: cards() }),
    runs: async id => {
      if (!runList[id]) throw new Error('not_found');
      const runs = runList[id].map(r => ({ ...r, mode: 'trigger', took: r.stoppedAt ? r.stoppedAt - r.startedAt : null }));
      const failed = runs.find(r => r.status === 'error');
      return { id, runs, error: failed ? { run: failed.id, node: 'Send email', message: 'The mail server refused the login. Check the email connection.' } : null, seen: seen[id] || null };
    },
    seen: id => { if (!runList[id]) throw new Error('not_found'); seen[id] = runList[id][0].id; return { id, seen: seen[id] }; },
    put: () => { throw new Error('demo'); }, remove: () => { throw new Error('demo'); }, test: async () => { throw new Error('demo'); },
  };
}

module.exports.createDemoAutomations = createDemoAutomations;
