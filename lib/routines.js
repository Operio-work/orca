'use strict';

// Routine packs: ~/.config/operio-orca/routines/<id>/routine.json
//
//   {
//     "id": "morning-brief",                       // = folder name, [a-z][a-z0-9-]{1,31}
//     "name":    { "en": "...", "es": "..." },
//     "problem": { "en": "...", "es": "..." },
//     "prompt":  "What the agent should do",
//     "schedule": "30 7 * * 1-6",                  // 5-field cron, server local time;
//                                                  // leave it out (or null) for an on-demand pack
//     "approval": "draft" | "none",                // draft = output waits for your approval
//     "agent":   "claude" | "codex" | "opencode",
//     "cwd":     "~",                              // folder the agent starts in (inside HOME)
//     "tools":   ["web-browser"]                   // optional: Admin → Tools ids (Claude only);
//                                                  // one that is not set up is left out and the
//                                                  // prompt must say what to write without it
//   }
//
// Pack files are never rewritten by the panel. Your choices (enabled, schedule override) and
// the draft approvals live in routines-state.json; every run is a JSON line in logs/.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cron = require('./cron');

const ID_RE = /^[a-z][a-z0-9-]{1,31}$/;
const AGENTS = ['claude', 'codex', 'opencode'];
const APPROVALS = ['draft', 'none'];
const PROMPT_MAX = 3000;

function bilingual(v, field, errors) {
  if (!v || typeof v !== 'object' || typeof v.en !== 'string' || !v.en.trim() || typeof v.es !== 'string' || !v.es.trim()) {
    errors.push(`${field} needs non-empty "en" and "es" text`);
    return null;
  }
  if (v.en.length > 300 || v.es.length > 300) errors.push(`${field} is longer than 300 characters`);
  return { en: v.en.trim(), es: v.es.trim() };
}

// Returns { ok, routine, errors }. dirName, when given, must equal the id.
function validate(raw, dirName) {
  const errors = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, routine: null, errors: ['routine.json must be a JSON object'] };
  const id = raw.id;
  if (typeof id !== 'string' || !ID_RE.test(id)) errors.push('id must match [a-z][a-z0-9-]{1,31}');
  else if (dirName && id !== dirName) errors.push(`id "${id}" must match its folder name "${dirName}"`);
  const name = bilingual(raw.name, 'name', errors);
  const problem = bilingual(raw.problem, 'problem', errors);
  if (typeof raw.prompt !== 'string' || !raw.prompt.trim()) errors.push('prompt is required');
  else if (raw.prompt.length > PROMPT_MAX) errors.push(`prompt is longer than ${PROMPT_MAX} characters`);
  // No schedule = on demand: it only runs when you press Run now.
  const onDemand = raw.schedule === undefined || raw.schedule === null;
  if (!onDemand && (typeof raw.schedule !== 'string' || !cron.isValid(raw.schedule))) errors.push('schedule must be a valid 5-field cron expression, or left out for an on-demand routine');
  if (!APPROVALS.includes(raw.approval)) errors.push('approval must be "draft" or "none"');
  if (!AGENTS.includes(raw.agent)) errors.push(`agent must be one of ${AGENTS.join(', ')}`);
  if (raw.cwd !== undefined && (typeof raw.cwd !== 'string' || !raw.cwd.trim())) errors.push('cwd must be a folder path');
  const tools = raw.tools === undefined ? [] : raw.tools;
  if (!Array.isArray(tools) || tools.length > 5 || tools.some(t => typeof t !== 'string' || !/^[a-z0-9][a-z0-9-]{0,39}$/.test(t))) errors.push('tools must be a list of up to 5 tool ids');
  else if (tools.length && raw.agent !== 'claude') errors.push('tools work with the claude agent only');
  if (errors.length) return { ok: false, routine: null, errors };
  return {
    ok: true,
    errors: [],
    routine: { id, name, problem, prompt: raw.prompt.trim(), schedule: onDemand ? null : raw.schedule.trim(), approval: raw.approval, agent: raw.agent, cwd: (raw.cwd || '~').trim(), tools: [...new Set(tools)] },
  };
}

// Every pack folder in dir: { routines: [...], invalid: [{ id, errors }] }.
function loadAll(dir) {
  const routines = [], invalid = [];
  let entries = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return { routines, invalid }; }
  for (const e of entries.filter(x => x.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
    const file = path.join(dir, e.name, 'routine.json');
    let raw;
    try {
      const text = fs.readFileSync(file, 'utf8');
      if (text.length > 64 * 1024) { invalid.push({ id: e.name, errors: ['routine.json is larger than 64 KB'] }); continue; }
      raw = JSON.parse(text);
    } catch (err) {
      invalid.push({ id: e.name, errors: [err.code === 'ENOENT' ? 'no routine.json' : 'routine.json is not valid JSON'] });
      continue;
    }
    const v = validate(raw, e.name);
    if (v.ok) routines.push(v.routine); else invalid.push({ id: e.name, errors: v.errors });
  }
  return { routines, invalid };
}

// ── State: enabled / schedule overrides / drafts ─────────────────────────────
function readState(file) {
  try {
    const s = JSON.parse(fs.readFileSync(file, 'utf8'));
    return { routines: s.routines || {}, runs: s.runs || {} };
  } catch { return { routines: {}, runs: {} }; }
}
function writeState(file, state) {
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, file);
}

// The routine as the panel uses it: pack + your choices. An on-demand pack (schedule null)
// ignores any stored schedule override and never runs on its own.
function effective(r, state) {
  const s = state.routines[r.id] || {};
  return { ...r, enabled: !!s.enabled, schedule: r.schedule ? (s.schedule || r.schedule) : null, packSchedule: r.schedule };
}

// ── Runs ─────────────────────────────────────────────────────────────────────
const newRunId = (now = new Date()) => {
  const p = n => String(n).padStart(2, '0');
  return `${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}${p(now.getSeconds())}-${crypto.randomBytes(2).toString('hex')}`;
};
const RUN_RE = /^\d{8}-\d{6}-[0-9a-f]{4}$/;

function outputPath(dirs, r, runId) {
  return path.join(r.approval === 'draft' ? dirs.drafts : dirs.reports, r.id, runId + '.md');
}

// What the agent is told. The output path is absolute so it can't land anywhere else.
function buildPrompt(r, out) {
  const tail = r.approval === 'draft'
    ? `This is a DRAFT for the owner to review and approve. Do not send, post, publish or email anything yourself, and do not contact anyone.`
    : `This is an internal report. Do not send, post, publish or email anything.`;
  return [
    `[ORCA routine: ${r.name.en}]`,
    r.prompt,
    '',
    `When you are done, write your result as Markdown to this file (create the folder if needed): ${out}`,
    tail,
  ].join('\n');
}

// One JSON object per line, appended. Never holds secrets; the prompt is the pack's own text.
function appendLog(logsDir, entry) {
  fs.mkdirSync(logsDir, { recursive: true, mode: 0o700 });
  fs.appendFileSync(path.join(logsDir, 'routines.jsonl'), JSON.stringify({ ts: new Date().toISOString(), ...entry }) + '\n', { mode: 0o600 });
}

function readLog(logsDir, limit = 200) {
  let text = '';
  try { text = fs.readFileSync(path.join(logsDir, 'routines.jsonl'), 'utf8'); } catch { return []; }
  const lines = text.split('\n').filter(Boolean).slice(-limit);
  const out = [];
  for (const l of lines) { try { out.push(JSON.parse(l)); } catch { /* torn line */ } }
  return out;
}

// ── Board cards: each routine as a card in the Map's Automations box ─────────
// Newest run decides: running, a draft to approve or an unseen failure need attention
// first; then switched off; then the last result. Nothing here changes between polls.
function boardCards(routines, state) {
  const byId = new Map();
  for (const [run, r] of Object.entries(state.runs || {})) {
    if (r.archivedAt) continue;
    if (!byId.has(r.id)) byId.set(r.id, []);
    byId.get(r.id).push({ run, state: r.state, at: r.at || 0 });
  }
  const cards = routines.map(r => {
    const runs = (byId.get(r.id) || []).sort((a, b) => b.at - a.at);
    const last = runs[0];
    const seen = (state.routines?.[r.id] || {}).seen;
    let status = 'idle', reason;
    if (last?.state === 'started') { status = 'working'; reason = 'running'; }
    else if (last?.state === 'ready') { status = 'blocked'; reason = 'draft'; }
    else if (last?.state === 'failed' && seen !== last.run) { status = 'blocked'; reason = 'failed'; }
    else if (!r.enabled) reason = 'off';
    else if (last?.state === 'failed') reason = 'failedSeen';
    else reason = last ? 'ok' : 'none';
    return {
      id: 'rt:' + r.id, kind: 'routine', instance: 'routines', space: 'Routines',
      name: r.name.en, names: { en: r.name.en, es: r.name.es }, active: !!r.enabled, status, reason, stale: false,
      last: last ? { id: last.run, status: last.state, at: last.at, took: null } : null,
    };
  });
  const rank = c => (c.status === 'blocked' ? 0 : c.status === 'working' ? 1 : 2);
  return cards.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
}
function boardRuns(id, state, limit = 10) {
  return Object.entries(state.runs || {}).filter(([, r]) => r.id === id && !r.archivedAt).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).slice(0, limit)
    .map(([run, r]) => ({ id: run, status: r.state, startedAt: r.at || null, took: r.readyAt && r.at ? r.readyAt - r.at : null }));
}

// ── Clean-up: archive finished runs, forget old ones, split the log by month ──
// A finished run (approved, rejected, report done, failed) can be archived: it leaves the
// lists but stays in the state file. Archived runs older than deleteAfter are forgotten, and
// the caller removes their output files. Drafts waiting for you and running ones are never touched.
const FINISHED = ['approved', 'rejected', 'done', 'failed'];
const DAY = 864e5;
const RETENTION = { archiveAfter: 30 * DAY, deleteAfter: 180 * DAY, keepMonths: 6 };
// Finished, or "running" for over a day (its agent never wrote the file): safe to clear.
const isFinished = (r, now = Date.now()) => FINISHED.includes(r.state) || (r.state === 'started' && (r.at || 0) < now - DAY);
function archiveRun(state, run, now = Date.now()) {
  const r = state.runs[run];
  if (!r) throw new Error('not_found');
  if (!isFinished(r, now)) throw new Error('not_finished');
  r.archivedAt = r.archivedAt || now;
  return r;
}
function archiveFinished(state, now = Date.now(), id = null) {
  let n = 0;
  for (const r of Object.values(state.runs)) if (!r.archivedAt && isFinished(r, now) && (!id || r.id === id)) { r.archivedAt = now; n++; }
  return n;
}
function sweep(state, now = Date.now(), opts = RETENTION) {
  let archived = 0;
  const removed = [];
  for (const [run, r] of Object.entries(state.runs)) {
    const end = r.decidedAt || r.readyAt || r.at || 0;
    if (!r.archivedAt && isFinished(r, now) && end < now - opts.archiveAfter) { r.archivedAt = now; archived++; }
    if (r.archivedAt && (r.at || 0) < now - opts.deleteAfter) { removed.push({ run, out: r.out }); delete state.runs[run]; }
  }
  return { archived, removed };
}
// Lines of past months move out of routines.jsonl into routines-<YYYY-MM>.jsonl (by each
// line's own date); this month's stay. Monthly files older than keepMonths are deleted.
function rotateLogs(logsDir, now = Date.now(), keepMonths = RETENTION.keepMonths) {
  const done = { rotated: [], deleted: [] };
  const cur = new Date(now).toISOString().slice(0, 7);
  const f = path.join(logsDir, 'routines.jsonl');
  let text = '';
  try { text = fs.readFileSync(f, 'utf8'); } catch { /* no log yet */ }
  const lines = text.split('\n').filter(Boolean);
  const monthOf = l => { try { const m = String(JSON.parse(l).ts || '').slice(0, 7); return /^\d{4}-\d{2}$/.test(m) ? m : cur; } catch { return cur; } };
  const old = new Map(), keep = [];
  for (const l of lines) { const m = monthOf(l); if (m < cur) { if (!old.has(m)) old.set(m, []); old.get(m).push(l); } else keep.push(l); }
  if (old.size) {
    for (const [m, ls] of old) fs.appendFileSync(path.join(logsDir, `routines-${m}.jsonl`), ls.join('\n') + '\n', { mode: 0o600 });
    const tmp = f + '.tmp';
    fs.writeFileSync(tmp, keep.length ? keep.join('\n') + '\n' : '', { mode: 0o600 });
    fs.renameSync(tmp, f);
    done.rotated = [...old.keys()].sort().map(m => `routines-${m}.jsonl`);
  }
  const d = new Date(now); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - keepMonths);
  const cutoff = d.toISOString().slice(0, 7);
  let names = [];
  try { names = fs.readdirSync(logsDir); } catch { /* none */ }
  for (const n of names) {
    const m = n.match(/^routines-(\d{4}-\d{2})\.jsonl$/);
    if (m && m[1] < cutoff) { fs.unlinkSync(path.join(logsDir, n)); done.deleted.push(n); }
  }
  return done;
}

module.exports = { FINISHED, RETENTION, isFinished, archiveRun, archiveFinished, sweep, rotateLogs, boardCards, boardRuns, ID_RE, AGENTS, APPROVALS, PROMPT_MAX, RUN_RE, validate, loadAll, readState, writeState, effective, newRunId, outputPath, buildPrompt, appendLog, readLog };
