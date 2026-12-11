'use strict';
// Reader view (public/reader.js): the terminal mirror laid out as a conversation.
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../public/reader');

test('reader: your messages, replies, tool work and a question menu each land in the right block', () => {
  const text = [
    '❯ draft the weekly specials',
    '',
    '● Read(menu.md)',
    '  ⎿  Read 40 lines',
    '',
    '● Drafted three specials for the week.',
    '  Each one uses what is in stock.',
    '',
    '❯ 1. Post them',
    '  2. Keep as draft',
    '',
    '────────────────────────────────────────',
    '❯ unsent draft',
    '────────────────────────────────────────',
  ].join('\n');
  const blocks = R.parse(text);
  assert.deepEqual(blocks.map(b => b.t), ['you', 'tools', 'say', 'say']);
  assert.match(blocks[0].lines.join(' '), /draft the weekly specials/);
  assert.equal(blocks[3].plain, true); // the menu reads as the agent's, not as yours
  assert.doesNotMatch(JSON.stringify(blocks), /unsent draft/);
});

// ── Transcript drawing, header helpers, screen chrome for Codex / Gemini / agy ──────────────
const { doc } = require('./helpers/fake-dom');
const T = (k, ...a) => (a.length ? `${k}:${a.join(',')}` : k);

test('reader: a poll that adds one block draws one element; a block that changed is redrawn from there', () => {
  const root = doc.createElement('div');
  const blocks = [{ t: 'you', text: 'Hi', n: 0 }, { t: 'say', text: 'Hello', n: 1 }, { t: 'tools', items: [{ name: 'Bash', what: 'ls' }], n: 2 }];
  const a = R.patchTranscript(root, blocks, doc, new Set(), T, null);
  assert.equal(a.redrawn, 3);
  assert.equal(root.children.length, 3);
  const before = [...root.children];
  const b = R.patchTranscript(root, [...blocks, { t: 'say', text: 'Done', n: 3 }], doc, new Set(), T, a.state);
  assert.equal(b.redrawn, 1);
  assert.deepEqual(root.children.slice(0, 3), before); // same elements, not rebuilt
  assert.equal(root.children.length, 4);
  // the last block grew (a failed tool appeared in it): only it is redrawn
  const grown = [...blocks.slice(0, 2), { t: 'tools', items: [{ name: 'Bash', what: 'ls' }, { name: 'Bash', what: 'npm test', err: true }], n: 2 }, { t: 'say', text: 'Done', n: 3 }];
  const c = R.patchTranscript(root, grown, doc, new Set(), T, b.state);
  assert.equal(c.redrawn, 2);
  assert.equal(root.children[0], before[0]);
  assert.equal(root.children[1], before[1]);
  assert.match(root.children[2].className, /has-err/);
  // nothing changed: nothing redrawn
  assert.equal(R.patchTranscript(root, grown, doc, new Set(), T, c.state).redrawn, 0);
  // the thinking line stays last: new blocks go before it
  const think = doc.createElement('div'); root.appendChild(think);
  R.patchTranscript(root, [...grown, { t: 'you', text: 'More', n: 4 }], doc, new Set(), T, c.state, think);
  assert.equal(root.children.at(-1), think);
  assert.equal(root.children.length, 6);
});

test('reader: failed tool items are marked and counted in the folded summary', () => {
  const el = R.renderBlock({ t: 'tools', items: [{ name: 'Bash', what: 'ls' }, { name: 'Read', what: 'nope.txt', err: true }] }, 0, doc, new Set(), T);
  assert.match(el.className, /rtool/);
  assert.match(el.className, /has-err/);
  assert.equal(el.children[0].textContent, 'Bash · Read · rdFailed:1');
  const items = el.children[1].children;
  assert.equal(items[1].className, 'rerr');
  assert.match(items[1].textContent, /Read nope\.txt/);
  assert.equal(items[0].className, '');
});

test('reader: context meter numbers, short model names, kind labels', () => {
  assert.deepEqual(R.ctxView({ tokens: 51680, window: 258400 }), { used: '52k', window: '258k', pct: 20, level: 'ok' });
  assert.equal(R.ctxView({ tokens: 120000, window: 200000 }).level, 'warn');
  assert.equal(R.ctxView({ tokens: 190000, window: 200000 }).level, 'high');
  assert.equal(R.ctxView({ tokens: 300000, window: 200000 }).pct, 100);
  assert.deepEqual(R.ctxView({ tokens: 900 }), { used: '900', window: null, pct: null, level: 'ok' });
  assert.equal(R.ctxView({ tokens: null, window: 1000 }), null);
  assert.equal(R.ctxView(null), null);
  assert.equal(R.fmtTokens(1234567), '1.2M');
  assert.equal(R.fmtTokens(12345), '12k');
  assert.equal(R.fmtTokens(1500), '1.5k');
  assert.equal(R.modelLabel('models/gemini-2.5-pro'), 'gemini-2.5-pro');
  assert.equal(R.modelLabel('anthropic/claude-demo'), 'claude-demo');
  assert.equal(R.modelLabel('a-very-long-model-name-that-keeps-going-and-going').length, 28);
  assert.equal(R.modelLabel(null), '');
  assert.deepEqual(['claude', 'codex', 'gemini', 'opencode', 'ollama', 'hermes', 'agy', 'shell'].map(R.kindLabel), ['Claude', 'Codex', 'Gemini', 'OpenCode', 'Ollama', 'Hermes', 'agy', '']);
});

test('reader: thinking shows only while working and the last block is yours or a tool call', () => {
  assert.equal(R.isThinking('working', [{ t: 'you' }]), true);
  assert.equal(R.isThinking('working', [{ t: 'say' }, { t: 'tools' }]), true);
  assert.equal(R.isThinking('working', []), true);
  assert.equal(R.isThinking('working', [{ t: 'you' }, { t: 'say' }]), false);
  assert.equal(R.isThinking('working', [{ t: 'tools' }, { t: 'ask' }]), true); // an ask is not a reply
  assert.equal(R.isThinking('idle', [{ t: 'you' }]), false);
  assert.equal(R.isThinking('blocked', [{ t: 'you' }]), false);
});

test('reader screen: a Codex screen drops its footer and empty prompt and folds "• Ran" work', () => {
  const b = R.parse([
    '• Ran node build.mjs',
    '  └ built 3 files',
    '    + 11 lines (^t to expand)',
    '',
    '• All three drafts are ready.',
    '',
    'Worked for 15s • Dec 1 at 1:22 PM',
    '',
    '› Ask Codex to do anything',
    '',
    '  GPT-6-Luna default · ~/work/demo · Build drafts',
    '  ← for agents · ? for shortcuts',
  ].join('\n'));
  assert.deepEqual(b.map(x => x.t), ['tools', 'say']);
  assert.deepEqual(b[0].items.slice(0, 2), ['Ran node build.mjs', 'built 3 files']);
  assert.doesNotMatch(JSON.stringify(b), /default ·|for agents|Worked for/);
});

test('reader screen: a Gemini-style screen reads ✦ as the agent, "> " as you, boxes as tool lines, and drops the input box and footer', () => {
  const b = R.parse([
    '> list the files',
    '',
    '✦ I will look.',
    '',
    '╭────────────────────────────╮',
    '│ ✓  ReadFile  package.json  │',
    '╰────────────────────────────╯',
    '',
    '✦ One dependency.',
    '',
    '╭────────────────────────────╮',
    '│ >   Type your message      │',
    '╰────────────────────────────╯',
    '~/work/demo (main*)   no sandbox   demo-model (87% context left)',
  ].join('\n'));
  assert.deepEqual(b.map(x => x.t), ['you', 'say', 'tools', 'say']);
  assert.deepEqual(b[2].items, ['ReadFile(package.json)']);
  assert.doesNotMatch(JSON.stringify(b), /Type your message|context left/);
});

test('reader screen: an unknown shape stays plain paragraphs (no text lost)', () => {
  const b = R.parse(['Some odd tool', 'prints lines', 'in a shape nobody knows'].join('\n'));
  assert.ok(b.length >= 1);
  assert.match(JSON.stringify(b), /nobody knows/);
});

test('language files: the new Reader strings exist in every language', () => {
  const fs = require('fs');
  const path = require('path');
  const pub = path.join(__dirname, '..', 'public');
  const app = fs.readFileSync(path.join(pub, 'app.js'), 'utf8');
  for (const key of ['rdThinking', 'rdTokens', 'rdCtxOf']) {
    assert.equal(app.split(`${key}: '`).length - 1, 2, `${key} in EN and ES (app.js)`);
    for (const lang of ['fr', 'it', 'pt']) assert.match(fs.readFileSync(path.join(pub, 'i18n', lang + '.js'), 'utf8'), new RegExp(`"${key}": "[^"]+"`), `${key} in ${lang}`);
  }
  assert.match(fs.readFileSync(path.join(pub, 'sw.js'), 'utf8'), /operio-orca-shell-v29/);
});

test('reader: client view counts steps instead of naming tools, for logs and for the screen', () => {
  R.setPlain(true);
  try {
    const blocks = [{ t: 'tools', items: [{ name: 'Bash', what: 'npm test', err: true }, { name: 'mcp__crm__lookup' }], n: 0 }];
    const el = R.renderTranscript(blocks, doc, new Set(), T).children[0];
    const txt = el.textContent;
    assert.match(txt, /rdSteps:2/);
    assert.match(txt, /rdFailed:1/);
    assert.match(txt, /npm test/); // what was done stays
    assert.doesNotMatch(txt, /Bash|mcp__crm/);
    const screen = R.render(R.parse(['❯ go', '', '● Read(menu.md)', '  ⎿  Read 40 lines', '', '● Done.'].join('\n')), doc, new Set(), T);
    const s = screen.children.map(c => c.textContent).join('\n');
    assert.match(s, /rdSteps:\d/);
    assert.doesNotMatch(s, /Read\(menu/);
  } finally { R.setPlain(false); }
  const named = R.renderTranscript([{ t: 'tools', items: [{ name: 'Bash', what: 'ls' }], n: 0 }], doc, new Set(), T).children[0];
  assert.match(named.textContent, /Bash/);
});
