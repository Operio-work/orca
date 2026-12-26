'use strict';
const fs = require('fs');
const path = require('path');
const ID = /^[a-z][a-z0-9_-]{0,31}$/;
const SET_ID = /^[a-z][a-z0-9-]{1,31}$/;
const LOOK = /^[a-z][a-z0-9_-]{0,31}$/;
const POSES = ['idle', 'working', 'blocked', 'done', 'talking', 'unknown'];
const ASSET_NAME_RE = /^([a-z][a-z0-9_-]{0,31})-(idle|working|blocked|done|talking|unknown)(-tile)?-(64|128|256)\.webp$/;
const BASE = ['dev', 'writer', 'ops', 'research', 'sales', 'reception'];
const resolveLook = ({ agent, name, saved, automatic }) => agent || name || saved || automatic;
function pickActive(sets, saved) {
  return sets.find(s => s.id === saved) || sets.find(s => s.tier === 'managed') || sets.find(s => s.id === 'orbi') || null;
}
function validateSet(raw, expected) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || raw.version !== 1 || raw.id !== expected || !ID.test(raw.id)) throw Error('bad_set');
  if (!Array.isArray(raw.looks) || raw.looks.length < 1 || raw.looks.length > 64 || raw.looks.some(x => typeof x !== 'string' || !LOOK.test(x)) || new Set(raw.looks).size !== raw.looks.length) throw Error('bad_looks');
  if (!Array.isArray(raw.poses) || POSES.some(x => !raw.poses.includes(x)) || raw.poses.some(x => !POSES.includes(x)) || new Set(raw.poses).size !== raw.poses.length) throw Error('bad_poses');
  if (!raw.label || typeof raw.label !== 'object' || !['en', 'es', 'fr', 'pt', 'it'].every(x => typeof raw.label[x] === 'string')) throw Error('bad_label');
  if (!['free', 'managed'].includes(raw.tier) || raw.license !== 'brand' || typeof raw.notice !== 'string' || !/^[a-z0-9_.-]+\.md$/i.test(raw.notice)) throw Error('bad_license');
  return { id: raw.id, version: 1, label: raw.label, looks: raw.looks, poses: POSES, tier: raw.tier, license: raw.license, notice: raw.notice };
}
function createAvatars({ publicDir, configDir }) {
  const bundled = path.join(publicDir, 'avatars');
  const external = path.join(configDir, 'avatars');
  function read(id) {
    if (!ID.test(String(id))) return null;
    for (const dir of [bundled, external]) try { return validateSet(JSON.parse(fs.readFileSync(path.join(dir, id, 'set.json'), 'utf8')), id); } catch {}
    return null;
  }
  function list() {
    const ids = new Set(['orbi']);
    for (const dir of [bundled, external]) try { for (const id of fs.readdirSync(dir)) if (ID.test(id)) ids.add(id); } catch {}
    return [...ids].sort((a, b) => a === 'orbi' ? -1 : b === 'orbi' ? 1 : a.localeCompare(b)).map(read).filter(Boolean);
  }
  function file(id, name) {
    const match = ASSET_NAME_RE.exec(String(name));
    if (!ID.test(String(id)) || !match || (match[3] && !['128', '256'].includes(match[4]))) return null;
    const set = read(id); if (!set) return null;
    const look = match[1]; if (!set.looks.includes(look)) return null;
    for (const dir of [bundled, external]) {
      const base = path.resolve(dir, id), target = path.resolve(base, name);
      if (!target.startsWith(base + path.sep)) continue;
      try {
        const realBase = fs.realpathSync(base), realTarget = fs.realpathSync(target);
        if (realTarget.startsWith(realBase + path.sep) && fs.statSync(realTarget).isFile()) return realTarget;
      } catch {}
    }
    return null;
  }
  return { list, read, file, baseLooks: BASE };
}
module.exports = { createAvatars, validateSet, resolveLook, pickActive, SET_ID, ASSET_NAME_RE, BASE, POSES };
