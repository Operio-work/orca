'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const SCRIPT = path.join(__dirname, '..', 'skills', 'quote-builder', 'scripts', 'quote-total.js');
const run = q => spawnSync(process.execPath, [SCRIPT], { input: typeof q === 'string' ? q : JSON.stringify(q), encoding: 'utf8' });
const line = (unit_price, qty = 1) => ({ item: 'x', qty, unit_price });

test('quote-total: adds in cents, with tax on top or included', () => {
  const on = run({ currency: 'MXN', tax: { rate: 16, included: false }, lines: [line(950), line(0.1), line(0.2)] });
  assert.equal(on.status, 0);
  assert.match(on.stdout, /Subtotal MXN 950\.30\nTax 16%: 152\.05\nTotal MXN 1102\.35/);
  const inc = run({ currency: 'USD', tax: { rate: 16, included: true }, lines: [line(58, 2), line(-16)] });
  assert.equal(inc.status, 0);
  assert.match(inc.stdout, /Total USD 100\.00 \(includes tax 16%: 13\.79\)/);
});

test('quote-total: no total when a price, quantity or tax treatment is missing', () => {
  for (const q of [
    { currency: 'MXN', tax: { rate: 16, included: false }, lines: [line(950), line(null)] },
    { currency: 'MXN', tax: { rate: 16, included: false }, lines: [{ item: 'x', unit_price: 5 }] },
    { currency: 'MXN', lines: [line(950)] },
  ]) {
    const r = run(q);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /MISSING|Missing/);
    assert.doesNotMatch(r.stdout, /^Total /m);
  }
});

test('quote-total: refuses input it would have to guess about', () => {
  for (const q of [
    'not json',
    { currency: 'pesos', lines: [line(1)] },
    { currency: 'MXN', lines: [] },
    { currency: 'MXN', lines: [line('1,200')] },
    { currency: 'MXN', lines: [line(5, 0)] },
    { currency: 'MXN', tax: { rate: 16 }, lines: [line(5)] },
    { currency: 'MXN', tax: { rate: 0, included: false }, lines: [line(-5)] },
  ]) assert.equal(run(q).status, 2, JSON.stringify(q));
});
