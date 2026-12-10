'use strict';
// One Reader per agent kind behind one interface:
//   read(agent, ctx) -> { blocks, rev, ctx? } | null      (null = the panel falls back to the screen)
// blocks: you | say | tools{items:[{name,what,err?}]} | note | ask, each with n (stable number), so the
// panel can ask for `since=n` and for `rev` (same rev = nothing new). rev always starts with `<session>:`.
// Kinds without a log Reader (agy, shell) return null.
//
// claude / opencode / ollama: herdr or the OpenCode database says which session a pane has.
// codex / gemini / hermes: herdr gives no session id, so findSession() matches the pane by folder and
// start time, and the match is remembered per terminal in state.<kind>Sessions (unsure -> no Reader).
const path = require('path');
const claude = require('./claude');
const opencode = require('./opencode');
const codex = require('./codex');
const gemini = require('./gemini');
const hermes = require('./hermes');

const BY_KIND = { claude, opencode, ollama: opencode, codex, gemini, hermes };

// env: { claudeProjects, opencodeDb, hermesDb, codexHomes(), geminiHomes(): [tmp dirs], expandHome, state, saveState, born(a): ms|null }
function createReaders(env) {
  const tried = new Map(); // terminal -> last search time (unmatched panes)
  // Per kind: where the match is kept, and how to ask its reader.
  const SEARCH = {
    codex: { key: 'codexSessions', reader: codex, args: () => ({ homes: env.codexHomes() }), ctx: saved => ({ file: saved.file }) },
    gemini: { key: 'geminiSessions', reader: gemini, args: () => ({ homes: env.geminiHomes() }), ctx: saved => ({ file: saved.file }) },
    hermes: { key: 'hermesSessions', reader: hermes, args: () => ({ file: env.hermesDb }), ctx: () => ({ file: env.hermesDb }) },
  };
  for (const s of Object.values(SEARCH)) env.state[s.key] = env.state[s.key] || {};

  // The session id of a pane's agent (raw herdr agent), found once and remembered.
  function sessionFor(a) {
    const spec = SEARCH[a.agent];
    const term = a.terminal_id || a.terminal;
    if (!spec || !term) return null;
    const mem = env.state[spec.key];
    const saved = mem[term] || null;
    const t = Date.now();
    if (!saved && tried.get(term) > t - 3000) return null; // not found yet: don't search the disk on every refresh
    if (!saved) tried.set(term, t);
    const cwdRaw = a.foreground_cwd || a.cwd;
    const cwd = cwdRaw ? path.resolve(env.expandHome(cwdRaw)) : null;
    const taken = new Set(Object.entries(mem).filter(([k]) => k !== term).map(([, v]) => v.session));
    const hit = spec.reader.findSession({ ...spec.args(), cwd, since: env.born(a), known: saved, taken });
    if (!hit) return null;
    if (saved?.session !== hit.session || saved?.file !== hit.file) {
      mem[term] = { session: hit.session, ...(hit.file ? { file: hit.file } : {}), cwd };
      env.saveState();
    }
    return hit.session;
  }
  const codexSession = a => (a.agent === 'codex' ? sessionFor(a) : null);

  // a: the shaped agent ({ agent, session, terminal, … })
  function read(a) {
    const reader = BY_KIND[a?.agent];
    if (!reader || !a.session) return null;
    const ctx = { claudeProjects: env.claudeProjects, opencodeDb: env.opencodeDb };
    const spec = SEARCH[a.agent];
    if (spec) {
      const saved = env.state[spec.key][a.terminal];
      if (!saved || saved.session !== a.session) return null;
      Object.assign(ctx, spec.ctx(saved));
    }
    return reader.read(a, ctx);
  }

  return { read, sessionFor, codexSession };
}

module.exports = { createReaders, BY_KIND };
