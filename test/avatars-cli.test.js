'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createAvatars, pickActive } = require('../lib/avatars');
const { checkBundle, installBundle, removeSet, listSets, MAX_FILE, MAX_TOTAL } = require('../lib/avatars-cli');

const label = Object.fromEntries(['en', 'es', 'fr', 'pt', 'it'].map(lang => [lang, 'Fixture']));
const set = (id = 'fixture-set', looks = ['dev']) => ({ id, version: 1, label, looks, poses: ['idle', 'working', 'blocked', 'done', 'talking', 'unknown'], tier: 'managed', license: 'brand', notice: 'LICENSE-ART.md' });
const webp = size => { const b = Buffer.alloc(size, 0); b.write('RIFF', 0); b.writeUInt32LE(size - 8, 4); b.write('WEBP', 8); return b; };
const bundle = (files = { 'dev-idle-128.webp': webp(16), 'LICENSE-ART.md': Buffer.from('Fixture notice') }) => ({ set: set(), files: Object.fromEntries(Object.entries(files).map(([name, bytes]) => [name, bytes.toString('base64')])) });
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'orca-avatar-cli-'));
  const publicDir = path.join(root, 'public'), configDir = path.join(root, 'config');
  fs.mkdirSync(path.join(publicDir, 'avatars', 'orbi'), { recursive: true });
  fs.writeFileSync(path.join(publicDir, 'avatars', 'orbi', 'set.json'), JSON.stringify({ ...set('orbi'), tier: 'free' }));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return { publicDir, configDir };
}

test('avatar CLI validates and installs a valid set, lists it, and removes only the external set', t => {
  const dirs = fixture(t);
  const result = installBundle(bundle(), dirs);
  assert.equal(result.id, 'fixture-set');
  assert.equal(fs.readFileSync(path.join(dirs.configDir, 'avatars', 'fixture-set', 'dev-idle-128.webp')).toString('ascii', 0, 4), 'RIFF');
  assert.deepEqual(listSets(dirs).map(s => s.id), ['orbi', 'fixture-set']);
});

test('built-in ids are refused; a valid external set can be removed', t => {
  const dirs = fixture(t);
  assert.throws(() => installBundle({ ...bundle(), set: set('orbi') }, dirs), /built-in/);
  assert.throws(() => removeSet('orbi', dirs), /built-in/);
  installBundle(bundle(), dirs);
  assert.equal(removeSet('fixture-set', dirs), true);
  assert.equal(removeSet('fixture-set', dirs), false);
  assert.deepEqual(createAvatars(dirs).list().map(s => s.id), ['orbi']);
});

test('avatar CLI rejects invalid ids, paths, undeclared looks, and non-WebP bytes', () => {
  for (const id of ['a', 'bad_id', '../escape', '.hidden']) assert.throws(() => checkBundle({ ...bundle(), set: set(id) }), /bad set id/);
  for (const name of ['../dev-idle-128.webp', '/dev-idle-128.webp', '.hidden', 'other-idle-128.webp']) {
    assert.throws(() => checkBundle(bundle({ [name]: webp(16), 'LICENSE-ART.md': Buffer.from('notice') })));
  }
  assert.throws(() => checkBundle(bundle({ 'dev-idle-128.webp': Buffer.from('not webp'), 'LICENSE-ART.md': Buffer.from('notice') })), /not a WebP/);
  assert.throws(() => checkBundle(bundle({ 'dev-idle-128.webp': webp(MAX_FILE + 1), 'LICENSE-ART.md': Buffer.from('notice') })), /too large/);
});

test('avatar CLI enforces the aggregate bundle limit', () => {
  const looks = Array.from({ length: 33 }, (_, i) => `look${String(i).padStart(2, '0')}`);
  const files = { 'LICENSE-ART.md': Buffer.from('notice') };
  for (const look of looks) files[`${look}-idle-128.webp`] = webp(Math.floor(MAX_TOTAL / 33) + 1);
  assert.throws(() => checkBundle({ set: set('large-set', looks), files: Object.fromEntries(Object.entries(files).map(([n, b]) => [n, b.toString('base64')])) }), /bundle too large/);
});

test('saved set selection wins, otherwise managed precedes built-in orbi', () => {
  const sets = [{ id: 'orbi', tier: 'free' }, { id: 'alpha', tier: 'managed' }, { id: 'beta', tier: 'managed' }];
  assert.equal(pickActive(sets, 'orbi').id, 'orbi');
  assert.equal(pickActive(sets, 'beta').id, 'beta');
  assert.equal(pickActive(sets, null).id, 'alpha');
  assert.equal(pickActive([{ id: 'other', tier: 'free' }], null), null);
});
