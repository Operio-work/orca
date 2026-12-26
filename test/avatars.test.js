'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createAvatars, validateSet, resolveLook } = require('../lib/avatars');

const manifest = id => ({ id, version: 1, label: Object.fromEntries(['en','es','fr','pt','it'].map(x => [x, id])), looks: ['dev'], poses: ['idle','working','blocked','done','talking','unknown'], tier: 'managed', license: 'brand', notice: 'LICENSE-ART.md' });
test('avatar manifests are validated and malformed sets are ignored', () => {
  assert.equal(validateSet(manifest('fixture'), 'fixture').id, 'fixture');
  assert.throws(() => validateSet({ ...manifest('fixture'), id: '../escape' }, 'fixture'));
  assert.throws(() => validateSet({ ...manifest('fixture'), looks: ['../escape'] }, 'fixture'));
});
test('discovers sets and only resolves declared, safe asset paths', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'orca-avatar-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const pub = path.join(root, 'public'), cfg = path.join(root, 'config');
  const dir = path.join(cfg, 'avatars', 'fixture'); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'set.json'), JSON.stringify(manifest('fixture')));
  fs.writeFileSync(path.join(dir, 'dev-idle-128.webp'), 'fixture');
  const a = createAvatars({ publicDir: pub, configDir: cfg });
  assert.deepEqual(a.list().map(x => x.id), ['fixture']);
  assert.equal(fs.readFileSync(a.file('fixture', 'dev-idle-128.webp'), 'utf8'), 'fixture');
  assert.equal(a.file('fixture', '../secret'), null);
  assert.equal(a.file('../fixture', 'dev-idle-128.webp'), null);
  assert.equal(a.file('fixture', 'other-idle-128.webp'), null);
});
test('look precedence is explicit agent, remembered name, saved profile, then stable automatic look', () => {
  assert.equal(resolveLook({ agent: 'writer', name: 'ops', saved: 'sales', automatic: 'dev' }), 'writer');
  assert.equal(resolveLook({ name: 'ops', saved: 'sales', automatic: 'dev' }), 'ops');
  assert.equal(resolveLook({ saved: 'sales', automatic: 'dev' }), 'sales');
  assert.equal(resolveLook({ automatic: 'dev' }), 'dev');
});
