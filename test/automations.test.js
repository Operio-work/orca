'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createAutomations, createDemoAutomations, cleanUrl } = require('../lib/automations');
const { startFakeN8n } = require('./fixtures/fake-n8n');

const tmp = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'orca-auto-')), 'automations.json');

test('cleanUrl keeps the origin and path, drops a trailing /api/v1, refuses the rest', () => {
  assert.equal(cleanUrl('http://10.0.0.5:5678/'), 'http://10.0.0.5:5678');
  assert.equal(cleanUrl('https://n8n.example.com/base/api/v1/'), 'https://n8n.example.com/base');
  for (const bad of ['ftp://x', 'notaurl', 'http://u:p@x', 'http://x/?a=1', 'javascript:alert(1)']) assert.throws(() => cleanUrl(bad), /bad_url/);
});

test('cards come from tagged workflows; state from the newest run; the key never shows', async () => {
  const n8n = await startFakeN8n();
  const file = tmp();
  const logs = [];
  const a = createAutomations({ file, log: (e, d) => logs.push(JSON.stringify({ e, d })) });
  assert.throws(() => a.put({ name: 'Ops', url: n8n.url }), /key_needed/);
  const saved = a.put({ name: 'Ops', url: n8n.url + '/', key: n8n.key });
  assert.equal(saved.hint, '****1234');
  assert.equal((fs.statSync(file).mode & 0o777), 0o600);
  const checked = await a.test(saved.id);
  assert.equal(checked.ok, true);
  assert.equal(checked.workflows, 3); // wf9 is not tagged orca
  const v = a.view();
  const by = Object.fromEntries(v.cards.map(c => [c.name, c]));
  assert.equal(by['New booking → calendar'].status, 'blocked');
  assert.equal(by['New booking → calendar'].reason, 'waiting');
  assert.equal(by['Invoice reminders'].status, 'blocked');
  assert.equal(by['Invoice reminders'].reason, 'failed');
  assert.equal(by['Daily sales summary'].status, 'idle');
  assert.equal(by['Daily sales summary'].reason, 'off');
  assert.equal(by['Invoice reminders'].url, undefined, 'no editor links unless asked');
  assert.match(a.view({ links: true }).cards[0].url, /\/workflow\/wf/);
  assert.equal(v.cards[0].status, 'blocked', 'needs-you first');
  // The key: in the header only, never in list(), view() or the log.
  assert.ok(n8n.state.calls.every(c => c.key === n8n.key));
  const out = JSON.stringify([a.list(), a.view({ links: true }), logs]);
  assert.ok(!out.includes(n8n.key));

  // Mark seen: the failure stops asking; a newer failure asks again.
  const inv = by['Invoice reminders'];
  a.seen(inv.id);
  assert.equal(a.view().cards.find(c => c.id === inv.id).reason, 'failedSeen');
  n8n.state.executions.unshift({ id: '12', workflowId: 'wf2', status: 'error', finished: false, startedAt: new Date().toISOString(), stoppedAt: new Date().toISOString() });
  await a.poll();
  assert.equal(a.view().cards.find(c => c.id === inv.id).reason, 'failed');

  // Runs of one card, with the newest failure's message.
  const r = await a.runs(inv.id);
  assert.equal(r.runs[0].id, '12');
  assert.equal(r.error.run, '12');
  const r9 = await a.runs(by['New booking → calendar'].id);
  assert.equal(r9.error, null);
  await assert.rejects(a.runs('n8n:zzzzzz:wf1'), /not_found/);

  // A later load reads the same file.
  const again = createAutomations({ file });
  assert.equal(again.list()[0].name, 'Ops');
  await n8n.close();
});

test('a wrong key or a dead address shows on the instance; last cards stay, marked stale', async () => {
  const n8n = await startFakeN8n();
  const a = createAutomations({ file: tmp() });
  const bad = a.put({ name: 'Wrong', url: n8n.url, key: 'not-the-key' });
  assert.equal((await a.test(bad.id)).error, 'bad_key');
  const good = a.put({ name: 'Good', url: n8n.url, key: n8n.key });
  await a.test(good.id);
  await n8n.close();
  await a.poll();
  const inst = a.list().find(x => x.id === good.id);
  assert.equal(inst.ok, false);
  assert.equal(inst.error, 'unreachable');
  assert.ok(a.view().cards.length && a.view().cards.every(c => c.stale));
  a.remove(good.id);
  assert.equal(a.view().cards.length, 0);
});

test('put refuses bad input', () => {
  const a = createAutomations({ file: tmp() });
  assert.throws(() => a.put({ name: '', url: 'http://x', key: 'abcdefgh' }), /bad_name/);
  assert.throws(() => a.put({ name: 'x', url: 'http://x', key: 'has space in it' }), /bad_key_format/);
  assert.throws(() => a.put({ name: 'x', url: 'http://x', key: 'abcdefgh', tag: '<b>' }), /bad_tag/);
  assert.throws(() => a.put({ id: 'nope', name: 'x', url: 'http://x' }), /not_found/);
});

test('the demo board has sample cards and refuses setup', async () => {
  const d = createDemoAutomations();
  const v = d.view();
  assert.equal(v.cards.length, 3);
  const failed = v.cards.find(c => c.reason === 'failed');
  assert.ok((await d.runs(failed.id)).error.message);
  d.seen(failed.id);
  assert.equal(d.view().cards.find(c => c.id === failed.id).reason, 'failedSeen');
  assert.throws(() => d.put({}), /demo/);
});
