'use strict';
// Claude Code: the session transcript under ~/.claude/projects (output unchanged, see ../transcript.js).
const fs = require('fs');
const transcript = require('../transcript');

// a: { session }, ctx: { claudeProjects } -> { blocks, rev } | null
function read(a, ctx = {}) {
  if (!a?.session) return null;
  const file = transcript.findTranscript(ctx.claudeProjects, a.session);
  if (!file) return null;
  try {
    const st = fs.statSync(file);
    return { blocks: transcript.readBlocks(file), rev: `${a.session}:${st.size}:${Math.round(st.mtimeMs)}` };
  } catch { return null; }
}

module.exports = { read };
