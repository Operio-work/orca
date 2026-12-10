'use strict';
// Context window (in tokens) of a model, from its name, for the Reader's context meter.
// A log that records the window itself (Codex) wins; this is for the kinds that don't.
// Unknown model -> null (the panel then shows just "N k tokens").

const MILLION = 1000000;

function windowFor(kind, model, tokens = 0) {
  const m = String(model || '').toLowerCase();
  let w = null;
  if (/\[1m\]|-1m\b/.test(m)) w = MILLION;
  else if (/claude|fable|opus|sonnet|haiku/.test(m)) w = 200000;
  else if (/gemini/.test(m)) w = /gemini-(1\.0|pro\b)/.test(m) ? 32000 : 1048576; // 1.5 / 2.x / 3 are all ~1M
  else if (kind === 'claude') w = 200000;
  // A count above the guess means a larger window (a 1M variant): don't show over 100 %.
  if (w && Number(tokens) > w) w = Number(tokens) > MILLION ? null : MILLION;
  return w;
}

module.exports = { windowFor };
