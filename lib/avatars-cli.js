'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { createAvatars, validateSet, SET_ID, ASSET_NAME_RE } = require('./avatars');

const MAX_FILE = 512 * 1024;
const MAX_TOTAL = 16 * 1024 * 1024;
const MAX_FILES = 1000;
const MAX_LICENSE = 32 * 1024;
const MAX_INPUT = 24 * 1024 * 1024;

function checkBundle(bundle) {
  if (!bundle || typeof bundle !== 'object' || Array.isArray(bundle) || !bundle.set || typeof bundle.set !== 'object' || Array.isArray(bundle.set)) throw Error('bundle must be a JSON object with set and files');
  const id = String(bundle.set.id || '');
  if (!SET_ID.test(id)) throw Error('bad set id');
  if (id === 'orbi') throw Error('built-in set id cannot be replaced');
  const set = validateSet(bundle.set, id);
  if (!bundle.files || typeof bundle.files !== 'object' || Array.isArray(bundle.files)) throw Error('files must be an object of base64 strings');
  const entries = Object.entries(bundle.files);
  if (!entries.length || entries.length > MAX_FILES) throw Error(`file count must be between 1 and ${MAX_FILES}`);
  const files = new Map();
  let total = 0;
  const utf8 = new TextDecoder('utf-8', { fatal: true });
  for (const [name, encoded] of entries) {
    if (name === 'LICENSE-ART.md') {
      if (typeof encoded !== 'string' || encoded.length > Math.ceil(MAX_LICENSE / 3) * 4 + 4 || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded)) throw Error('bad LICENSE-ART.md base64');
      const data = Buffer.from(encoded, 'base64');
      if (data.length > MAX_LICENSE) throw Error('LICENSE-ART.md is too large');
      try { utf8.decode(data); } catch { throw Error('LICENSE-ART.md must be UTF-8 text'); }
      total += data.length; files.set(name, data); continue;
    }
    const match = ASSET_NAME_RE.exec(name);
    if (!match || (match[3] && !['128', '256'].includes(match[4]))) throw Error(`bad avatar file name: ${name}`);
    const [, look, pose] = match;
    if (!set.looks.includes(look) || !set.poses.includes(pose)) throw Error(`undeclared look or pose in file name: ${name}`);
    if (typeof encoded !== 'string' || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded)) throw Error(`bad base64 file: ${name}`);
    if (encoded.length > Math.ceil(MAX_FILE / 3) * 4 + 4) throw Error(`file too large: ${name}`);
    const data = Buffer.from(encoded, 'base64');
    if (data.length > MAX_FILE) throw Error(`file too large: ${name}`);
    if (data.length < 12 || data.toString('ascii', 0, 4) !== 'RIFF' || data.toString('ascii', 8, 12) !== 'WEBP') throw Error(`not a WebP file: ${name}`);
    total += data.length;
    if (total > MAX_TOTAL) throw Error(`bundle too large (max ${MAX_TOTAL} bytes)`);
    files.set(name, data);
  }
  if (total > MAX_TOTAL) throw Error(`bundle too large (max ${MAX_TOTAL} bytes)`);
  if (set.notice !== 'LICENSE-ART.md' || !files.has(set.notice)) throw Error('bundle must include LICENSE-ART.md as its set notice');
  return { set, files, bytes: total };
}

function installBundle(bundle, { publicDir, configDir }) {
  const checked = checkBundle(bundle);
  const root = path.join(configDir, 'avatars');
  fs.mkdirSync(root, { recursive: true, mode: 0o700 });
  const target = path.join(root, checked.set.id);
  try { if (fs.lstatSync(target).isSymbolicLink()) throw Error('set path cannot be a symlink'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  const nonce = `${process.pid}-${crypto.randomBytes(6).toString('hex')}`;
  const temp = path.join(root, `.${checked.set.id}.tmp-${nonce}`);
  const backup = path.join(root, `.${checked.set.id}.old-${nonce}`);
  let movedOld = false;
  try {
    fs.mkdirSync(temp, { mode: 0o700 });
    fs.writeFileSync(path.join(temp, 'set.json'), JSON.stringify(checked.set, null, 2) + '\n', { mode: 0o600 });
    for (const [name, data] of checked.files) fs.writeFileSync(path.join(temp, name), data, { mode: name === 'LICENSE-ART.md' ? 0o600 : 0o644, flag: 'wx' });
    if (fs.existsSync(target)) { fs.renameSync(target, backup); movedOld = true; }
    try { fs.renameSync(temp, target); }
    catch (err) {
      if (movedOld) fs.renameSync(backup, target);
      movedOld = false;
      throw err;
    }
    if (movedOld) fs.rmSync(backup, { recursive: true, force: true });
    return { id: checked.set.id, version: checked.set.version, files: checked.files.size, bytes: checked.bytes };
  } catch (err) {
    fs.rmSync(temp, { recursive: true, force: true });
    if (movedOld && !fs.existsSync(target)) fs.renameSync(backup, target);
    throw err;
  }
}

function removeSet(id, { publicDir, configDir }) {
  if (!SET_ID.test(String(id))) throw Error('bad set id');
  if (fs.existsSync(path.join(publicDir, 'avatars', id, 'set.json'))) throw Error('built-in set cannot be removed');
  const target = path.join(configDir, 'avatars', id);
  try { if (fs.lstatSync(target).isSymbolicLink()) throw Error('set path cannot be a symlink'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  if (!fs.existsSync(path.join(target, 'set.json'))) return false;
  fs.rmSync(target, { recursive: true, force: true });
  return true;
}

function listSets({ publicDir, configDir }) {
  return createAvatars({ publicDir, configDir }).list().sort((a, b) => (a.id === 'orbi' ? -1 : b.id === 'orbi' ? 1 : a.id.localeCompare(b.id)));
}

function readStdin(limit = MAX_INPUT) {
  const chunks = []; let total = 0; const chunk = Buffer.alloc(64 * 1024);
  while (true) {
    const n = fs.readSync(0, chunk, 0, chunk.length, null);
    if (!n) break;
    total += n; if (total > limit) throw Error('bundle JSON is too large');
    chunks.push(Buffer.from(chunk.subarray(0, n)));
  }
  return Buffer.concat(chunks, total).toString('utf8');
}

function run(argv, { publicDir, configDir, stdout = process.stdout, stderr = process.stderr } = {}) {
  const [command, id, extra] = argv;
  try {
    if (command === 'add' && id == null) {
      const result = installBundle(JSON.parse(readStdin()), { publicDir, configDir });
      stdout.write(`installed ${result.id} v${result.version} (${result.files} files, ${result.bytes} bytes)\n`); return 0;
    }
    if (command === 'remove' && id && extra == null) {
      const removed = removeSet(id, { publicDir, configDir });
      stdout.write(removed ? `removed ${id}\n` : `not installed: ${id}\n`); return 0;
    }
    if (command === 'list' && id == null) {
      for (const set of listSets({ publicDir, configDir })) stdout.write(`${set.id} v${set.version} ${set.tier} ${set.looks.length}\n`);
      return 0;
    }
    throw Error('usage: operio-orca avatars add | list | remove ID');
  } catch (err) { stderr.write(`operio-orca avatars: ${err.message}\n`); return 1; }
}

if (require.main === module) {
  const [command, configDir, id] = process.argv.slice(2);
  process.exitCode = run(command === 'remove' ? [command, id] : [command], {
    publicDir: path.join(__dirname, '..', 'public'),
    configDir: configDir || path.join(require('os').homedir(), '.config', 'operio-orca'),
  });
}
module.exports = { checkBundle, installBundle, removeSet, listSets, run, MAX_FILE, MAX_TOTAL, MAX_FILES, MAX_LICENSE };
