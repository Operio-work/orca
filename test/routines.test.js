'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const R = require('../lib/routines');

const good = () => ({
  id: 'review-reply-desk',
  name: { en: 'Review Reply Desk', es: 'Respuestas a reseñas' },
  problem: { en: 'Reviews sit unanswered.', es: 'Las reseñas se quedan sin respuesta.' },
  prompt: 'Draft replies.',
  schedule: '0 9 * * *',
  approval: 'draft',
  agent: 'claude',
  cwd: '~',
});

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'operio-orca-test-'));
const writePack = (dir, folder, obj) => {
  fs.mkdirSync(path.join(dir, folder), { recursive: true });
  fs.writeFileSync(path.join(dir, folder, 'routine.json'), typeof obj === 'string' ? obj : JSON.stringify(obj));
};

test('a complete pack validates; cwd defaults to ~', () => {
  const v = R.validate(good(), 'review-reply-desk');
  assert.equal(v.ok, true, v.errors.join('; '));
  const noCwd = good(); delete noCwd.cwd;
  assert.equal(R.validate(noCwd).routine.cwd, '~');
});

test('each field is checked', () => {
  const cases = [
    [o => { o.id = 'Bad Id'; }, /id must match/],
    [o => { o.name = { en: 'Only English' }; }, /name needs/],
    [o => { o.problem = 'text'; }, /problem needs/],
    [o => { o.prompt = '  '; }, /prompt is required/],
    [o => { o.prompt = 'x'.repeat(R.PROMPT_MAX + 1); }, /prompt is longer/],
    [o => { o.schedule = 'every morning'; }, /schedule must be/],
    [o => { o.approval = 'auto-send'; }, /approval must be/],
    [o => { o.agent = 'gpt'; }, /agent must be/],
    [o => { o.cwd = ''; }, /cwd must be/],
  ];
  for (const [mutate, re] of cases) {
    const o = good(); mutate(o);
    const v = R.validate(o);
    assert.equal(v.ok, false);
    assert.match(v.errors.join('\n'), re);
  }
  assert.equal(R.validate(null).ok, false);
  assert.equal(R.validate([]).ok, false);
  assert.match(R.validate(good(), 'other-folder').errors.join(), /must match its folder name/);
});

test('loadAll returns good packs and explains the bad ones', () => {
  const dir = tmp();
  writePack(dir, 'review-reply-desk', good());
  writePack(dir, 'broken-json', '{ nope');
  writePack(dir, 'wrong-folder', good());
  fs.mkdirSync(path.join(dir, 'empty-folder'));
  fs.writeFileSync(path.join(dir, 'stray-file.json'), '{}');
  const { routines, invalid } = R.loadAll(dir);
  assert.deepEqual(routines.map(r => r.id), ['review-reply-desk']);
  const byId = Object.fromEntries(invalid.map(x => [x.id, x.errors.join()]));
  assert.match(byId['broken-json'], /not valid JSON/);
  assert.match(byId['wrong-folder'], /folder name/);
  assert.match(byId['empty-folder'], /no routine.json/);
  assert.deepEqual(R.loadAll(path.join(dir, 'missing')), { routines: [], invalid: [] });
});

test('the shipped example packs are valid and bilingual', () => {
  const { routines, invalid } = R.loadAll(path.join(__dirname, '..', 'routines'));
  assert.deepEqual(invalid, []);
  assert.deepEqual(routines.map(r => r.id).sort(), ['morning-front-desk-brief', 'post-visit-thank-you', 'review-reply-desk', 'showing-day-pack', 'website-profile-check', 'weekly-owner-report']);
  assert.ok(routines.some(r => r.approval === 'draft'), 'at least one draft-approval example');
  // Free packs never reach customers: drafting ones say so in their own words too.
  const thanks = routines.find(r => r.id === 'post-visit-thank-you');
  assert.equal(thanks.approval, 'draft');
  assert.match(thanks.prompt, /never send/i);
  assert.equal(routines.find(r => r.id === 'showing-day-pack').schedule, null, 'showing-day-pack is on demand');
  for (const r of routines) for (const f of ['name', 'problem']) for (const l of ['en', 'es']) assert.ok(r[f][l].length > 5, `${r.id} ${f}.${l}`);
});

test('state overrides: enabled and schedule; pack files untouched', () => {
  const dir = tmp();
  const file = path.join(dir, 'routines-state.json');
  const st = R.readState(file);
  assert.deepEqual(st, { routines: {}, runs: {} });
  const r = R.validate(good()).routine;
  assert.equal(R.effective(r, st).enabled, false); // packs are off until turned on
  st.routines[r.id] = { enabled: true, schedule: '15 8 * * *' };
  R.writeState(file, st);
  const e = R.effective(r, R.readState(file));
  assert.equal(e.enabled, true);
  assert.equal(e.schedule, '15 8 * * *');
  assert.equal(e.packSchedule, '0 9 * * *');
  assert.equal((fs.statSync(file).mode & 0o777).toString(8), '600');
});

test('run ids, output paths, prompt and the JSON-lines log', () => {
  const dir = tmp();
  const run = R.newRunId(new Date(2026, 10, 8, 9, 5, 7));
  assert.match(run, /^20261108-090507-[0-9a-f]{4}$/);
  assert.match(run, R.RUN_RE);
  const r = R.validate(good()).routine;
  const out = R.outputPath({ drafts: path.join(dir, 'drafts'), reports: path.join(dir, 'reports') }, r, run);
  assert.equal(out, path.join(dir, 'drafts', r.id, run + '.md'));
  const report = { ...r, approval: 'none' };
  assert.equal(R.outputPath({ drafts: 'D', reports: 'P' }, report, run), path.join('P', r.id, run + '.md'));
  const p = R.buildPrompt(r, out);
  assert.ok(p.includes(r.prompt) && p.includes(out) && /DRAFT/.test(p) && /Do not send/.test(p));
  R.appendLog(path.join(dir, 'logs'), { run, routine: r.id, state: 'started', input: { prompt: 'x' }, output: out });
  R.appendLog(path.join(dir, 'logs'), { run, routine: r.id, state: 'draft_ready', output: out });
  fs.appendFileSync(path.join(dir, 'logs', 'routines.jsonl'), '{"torn');
  const lines = R.readLog(path.join(dir, 'logs'));
  assert.deepEqual(lines.map(l => l.state), ['started', 'draft_ready']);
  assert.ok(lines.every(l => l.ts && l.run === run && l.output === out));
});

test('a pack without a schedule is on demand: valid, never scheduled, overrides ignored', () => {
  const o = good(); delete o.schedule;
  const v = R.validate(o);
  assert.equal(v.ok, true, v.errors.join('; '));
  assert.equal(v.routine.schedule, null);
  assert.equal(R.validate({ ...good(), schedule: null }).routine.schedule, null);
  assert.equal(R.validate({ ...good(), schedule: '' }).ok, false, 'an empty string is a mistake, not on demand');
  const e = R.effective(v.routine, { routines: { [o.id]: { enabled: true, schedule: '15 8 * * *' } }, runs: {} });
  assert.equal(e.schedule, null);
  assert.equal(e.packSchedule, null);
  const { Scheduler } = require('../lib/scheduler');
  const fired = [];
  const s = new Scheduler({ list: () => [e], fire: async r => { fired.push(r.id); } });
  assert.equal(s.nextFor(e), null);
  return s.tick().then(() => assert.deepEqual(fired, []));
});

test('tools: optional list of tool ids, Claude only', () => {
  const base = { id: 'web-check', name: { en: 'A', es: 'B' }, problem: { en: 'A.', es: 'B.' }, prompt: 'x', schedule: null, approval: 'none', agent: 'claude' };
  assert.deepEqual(R.validate(base).routine.tools, []);
  assert.deepEqual(R.validate({ ...base, tools: ['web-browser', 'web-browser'] }).routine.tools, ['web-browser']);
  assert.match(R.validate({ ...base, tools: 'web-browser' }).errors.join(), /tools/);
  assert.match(R.validate({ ...base, tools: ['../x'] }).errors.join(), /tools/);
  assert.match(R.validate({ ...base, agent: 'codex', tools: ['web-browser'] }).errors.join(), /claude/);
});

test("boardCards: newest run decides; draft and unseen failure need you; off is red", () => {
  const rt = (id, enabled) => ({ id, name: { en: id.toUpperCase(), es: id }, enabled });
  const state = { routines: { b: { seen: "20261228-100000-bbbb" } }, runs: {
    "20261228-090000-aaaa": { id: "a", state: "done", at: 1 },
    "20261228-100000-aaaa": { id: "a", state: "ready", at: 2 },
    "20261228-100000-bbbb": { id: "b", state: "failed", at: 2 },
    "20261228-100000-cccc": { id: "c", state: "failed", at: 2 },
    "20261228-100000-dddd": { id: "d", state: "started", at: 2 },
  } };
  const cards = R.boardCards([rt("a", true), rt("b", true), rt("c", false), rt("d", true), rt("e", false), rt("f", true)], state);
  const by = Object.fromEntries(cards.map(c => [c.id, [c.status, c.reason]]));
  assert.deepEqual(by, { "rt:a": ["blocked", "draft"], "rt:b": ["idle", "failedSeen"], "rt:c": ["blocked", "failed"], "rt:d": ["working", "running"], "rt:e": ["idle", "off"], "rt:f": ["idle", "none"] });
  assert.equal(cards[0].status, "blocked");
  assert.deepEqual(cards.find(c => c.id === "rt:a").names, { en: "A", es: "a" });
  assert.equal(R.boardRuns("a", state).map(r => r.status).join(), "ready,done");
});

test('clean-up: archive finished runs, sweep old ones, never touch drafts or running', () => {
  const DAY = 864e5, now = Date.UTC(2026, 11, 29);
  const state = { routines: {}, runs: {
    a: { id: 'x', state: 'done', at: now - 40 * DAY },
    b: { id: 'x', state: 'ready', at: now - 40 * DAY },
    c: { id: 'x', state: 'started', at: now - 2 * DAY },
    d: { id: 'x', state: 'started', at: now - 1000 },
    e: { id: 'y', state: 'failed', at: now - 200 * DAY, archivedAt: now - 100 * DAY, out: '/tmp/e.md' },
    f: { id: 'y', state: 'approved', at: now - DAY },
  } };
  assert.equal(R.isFinished(state.runs.c, now), true, 'stuck over a day');
  assert.equal(R.isFinished(state.runs.d, now), false);
  assert.throws(() => R.archiveRun(state, 'b', now), /not_finished/);
  const s = R.sweep(state, now);
  assert.equal(s.archived, 1);
  assert.deepEqual(s.removed, [{ run: 'e', out: '/tmp/e.md' }]);
  assert.ok(state.runs.a.archivedAt && !state.runs.b.archivedAt && !state.runs.f.archivedAt);
  assert.equal(R.archiveFinished(state, now, 'y'), 1);
  assert.equal(R.archiveFinished(state, now), 1, 'c (stuck) is the only one left');
  const cards = R.boardCards([{ id: 'y', name: { en: 'Y', es: 'Y' }, enabled: true }], state);
  assert.equal(cards[0].reason, 'none', 'archived runs leave the board');
});

test('clean-up: the log moves to a monthly file and old months go', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rtlog-'));
  fs.writeFileSync(path.join(dir, 'routines.jsonl'), JSON.stringify({ ts: '2026-11-19T10:00:00Z', a: 1 }) + '\n' + JSON.stringify({ ts: '2026-12-01T10:00:00Z' }) + '\n');
  fs.writeFileSync(path.join(dir, 'routines-2026-05.jsonl'), '{}\n');
  fs.writeFileSync(path.join(dir, 'routines-2026-07.jsonl'), '{}\n');
  const r = R.rotateLogs(dir, Date.UTC(2026, 11, 29));
  assert.deepEqual(r.rotated, ['routines-2026-11.jsonl']);
  assert.deepEqual(r.deleted, ['routines-2026-05.jsonl']);
  assert.equal(fs.readFileSync(path.join(dir, 'routines-2026-11.jsonl'), 'utf8').split('\n').filter(Boolean).length, 1);
  assert.equal(fs.readFileSync(path.join(dir, 'routines.jsonl'), 'utf8').split('\n').filter(Boolean).length, 1, 'this month stays');
  assert.deepEqual(R.rotateLogs(dir, Date.UTC(2026, 11, 29)), { rotated: [], deleted: [] }, 'nothing twice');
  fs.rmSync(dir, { recursive: true, force: true });
});
