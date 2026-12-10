'use strict';
// Which session file/row belongs to a pane. herdr gives no session id for these kinds, so a pane is
// matched by its folder and start time. Rules shared by every kind (the "unsure -> null" rule):
//   choose(): a pane whose birth is known takes the earliest session that started after it and
//             that no other pane owns; with no birth, only a single recent session fits.
//   follow(): a remembered session that stopped growing is replaced when exactly one other
//             unclaimed session started after its last write (/new, or a restart in the same pane).
const SLACK_MS = 120000;           // a session starts a little after the pane
const RECENT_MS = 6 * 3600 * 1000; // birth unknown: only sessions touched this recently count
const IDLE_MS = 5000;              // a session written this recently is still the live one

// list: [{ session, start (ms), mtime (ms of the last write), ...extra }]
function choose(list, { since = null, taken = new Set(), now = Date.now() } = {}) {
  const free = list.filter(c => !taken.has(c.session));
  if (since != null) return free.filter(c => c.start >= since - SLACK_MS).sort((a, b) => a.start - b.start)[0] || null;
  const recent = free.filter(c => now - c.mtime < RECENT_MS);
  return recent.length === 1 ? recent[0] : null;
}

// known: { session, mtime } (last write of the remembered session). null = keep the remembered one.
function follow(list, known, { taken = new Set(), now = Date.now() } = {}) {
  if (!known || now - known.mtime < IDLE_MS) return null;
  const newer = list.filter(c => c.session !== known.session && !taken.has(c.session) && c.start >= known.mtime - 1000);
  return newer.length === 1 ? newer[0] : null;
}

module.exports = { choose, follow, SLACK_MS, RECENT_MS, IDLE_MS };
