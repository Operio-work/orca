'use strict';
// One Reader per agent kind behind one interface:
//   read(agent, ctx) -> { blocks, rev, ctx? } | null      (null = the panel falls back to the screen)
// blocks: you | say | tools{items:[{name,what,err?}]} | note | ask, each with n (stable number), so the
// panel can ask for `since=n` and for `rev` (same rev = nothing new). rev always starts with `<session>:`.
// Kinds without a log Reader (gemini, hermes, agy, shell) return null for now.
const path = require('path');
const claude = require('./claude');
const opencode = require('./opencode');
const codex = require('./codex');

const BY_KIND = { claude, opencode, ollama: opencode, codex };

// env: { claudeProjects, opencodeDb, codexHomes(): [dirs], expandHome, state (has codexSessions), saveState, born(a): ms|null }
function createReaders(env) {
  const tried = new Map(); // terminal -> last search time (unmatched Codex panes)
  // Codex: find the rollout of a pane once, remember it per terminal (like state.opencodeSessions).
  function codexSession(a) {
    const term = a.terminal_id || a.terminal;
    if (a.agent !== 'codex' || !term) return null;
    const saved = env.state.codexSessions[term] || null;
    // Not found yet: don't search the disk on every refresh.
    const t = Date.now();
    if (!saved && tried.get(term) > t - 3000) return null;
    tried.set(term, t);
    const cwdRaw = a.foreground_cwd || a.cwd;
    const cwd = cwdRaw ? path.resolve(env.expandHome(cwdRaw)) : null;
    const taken = new Set(Object.entries(env.state.codexSessions).filter(([t]) => t !== term).map(([, v]) => v.session));
    const hit = codex.findSession({ homes: env.codexHomes(), cwd, since: env.born(a), known: saved, taken });
    if (hit && (saved?.session !== hit.session || saved?.file !== hit.file)) {
      env.state.codexSessions[term] = { session: hit.session, file: hit.file, cwd };
      env.saveState();
    }
    return hit?.session || null;
  }

  // a: the shaped agent ({ agent, session, terminal, … })
  function read(a) {
    const reader = BY_KIND[a?.agent];
    if (!reader || !a.session) return null;
    const ctx = { claudeProjects: env.claudeProjects, opencodeDb: env.opencodeDb };
    if (a.agent === 'codex') {
      const saved = env.state.codexSessions[a.terminal];
      if (!saved || saved.session !== a.session) return null;
      ctx.file = saved.file;
    }
    return reader.read(a, ctx);
  }

  return { read, codexSession };
}

module.exports = { createReaders, BY_KIND };
