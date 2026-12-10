'use strict';
// Reads an append-only JSONL file incrementally: each refresh parses only the new lines.
// A partial last line stays in `carry` until its newline arrives; a shorter file or a new
// inode (replaced, rotated) is read again from the start.
const fs = require('fs');

const CHUNK = 8 * 1024 * 1024;   // at most this much per read (a huge first read goes in steps)
const MAX_FILES = 64;            // files kept in memory

// create(file) -> state object owned by the caller (e.g. { builder }); onLine(state, entry) feeds one record.
function createTail({ create, onLine }) {
  const cache = new Map(); // file -> { size, mtime, ino, offset, carry, state }
  function read(file) {
    const st = fs.statSync(file);
    let c = cache.get(file);
    if (c && c.size === st.size && c.mtime === st.mtimeMs && c.ino === st.ino) return c;
    if (!c || st.size < c.offset || c.ino !== st.ino) {
      c = { size: 0, mtime: 0, ino: st.ino, offset: 0, carry: '', state: create(file) };
      cache.delete(file); cache.set(file, c);
      if (cache.size > MAX_FILES) cache.delete(cache.keys().next().value);
    }
    const fd = fs.openSync(file, 'r');
    try {
      while (c.offset < st.size) {
        const len = Math.min(CHUNK, st.size - c.offset);
        const buf = Buffer.alloc(len);
        const got = fs.readSync(fd, buf, 0, len, c.offset);
        if (got <= 0) break;
        c.offset += got;
        // Cut on the last newline in bytes, so a multi-byte character is never split.
        const nl = buf.lastIndexOf(10, got - 1);
        if (nl < 0) { c.carry += buf.toString('utf8', 0, got); continue; }
        const text = c.carry + buf.toString('utf8', 0, nl);
        c.carry = buf.toString('utf8', nl + 1, got);
        for (const l of text.split('\n')) {
          if (!l) continue;
          let e; try { e = JSON.parse(l); } catch { continue; }
          onLine(c.state, e);
        }
      }
    } finally { fs.closeSync(fd); }
    c.size = st.size; c.mtime = st.mtimeMs;
    return c;
  }
  return { read, forget: file => cache.delete(file) };
}

module.exports = { createTail };
