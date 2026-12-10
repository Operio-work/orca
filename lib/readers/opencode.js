'use strict';
// OpenCode and the Ollama kind (it runs on OpenCode): the local session database (output unchanged,
// see ../opencode-transcript.js).
const opencodeTranscript = require('../opencode-transcript');

// a: { session }, ctx: { opencodeDb } -> { blocks, rev, usage } | null
function read(a, ctx = {}) {
  if (!a?.session) return null;
  return opencodeTranscript.read(ctx.opencodeDb, a.session);
}

module.exports = { read };
