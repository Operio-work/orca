#!/usr/bin/env node
// quote-total.js <quote.json>  (or JSON on stdin) — totals for quote-builder, in whole cents.
//   { currency: "MXN", tax?: { rate: 16, included: false },
//     lines: [{ item, qty, unit_price, source? }] }
// A line without a price or quantity is reported as missing and no total is given. Exit codes:
// 0 totals given · 1 something is missing · 2 the input is not usable.
'use strict';
const fs = require('fs');

const bad = msg => { console.error('quote-total: ' + msg); process.exit(2); };
let q;
try { q = JSON.parse(fs.readFileSync(process.argv[2] || 0, 'utf8')); } catch (e) { bad(e.message); }
if (!/^[A-Z]{3}$/.test(q?.currency || '')) bad('currency must be a 3-letter code, e.g. MXN');
if (!Array.isArray(q.lines) || !q.lines.length) bad('lines must be a non-empty list');
const tax = q.tax ?? null;
if (tax && !(typeof tax.rate === 'number' && tax.rate >= 0 && tax.rate <= 100 && typeof tax.included === 'boolean')) bad('tax needs rate (0 to 100) and included (true or false)');

// Numbers only: "950" or "1,200" is refused rather than guessed.
const num = v => typeof v === 'number' && Number.isFinite(v);
const round = v => Math.sign(v) * Math.round(Math.abs(v) + 1e-7);
const money = c => (c / 100).toFixed(2);
const missing = [];
let sum = 0;
const lines = q.lines.map((l, i) => {
  const item = String(l?.item || '').trim();
  if (!item) bad(`line ${i + 1} has no item`);
  for (const k of ['qty', 'unit_price']) if (l[k] != null && !num(l[k])) bad(`line ${i + 1}: ${k} must be a number`);
  if (l.qty != null && l.qty <= 0) bad(`line ${i + 1}: qty must be above 0`);
  if (l.qty == null || l.unit_price == null) {
    missing.push(`${item}: ${[l.qty == null && 'quantity', l.unit_price == null && 'price'].filter(Boolean).join(' and ')}`);
    return `${item} — [MISSING]`;
  }
  const cents = round(l.qty * l.unit_price * 100);
  sum += cents;
  return `${item} — ${l.qty} x ${money(round(l.unit_price * 100))} = ${money(cents)}`;
});

console.log(lines.join('\n'));
if (missing.length) {
  console.log(`NO TOTAL. Missing: ${missing.join('; ')}`);
  process.exit(1);
}
if (sum < 0) bad('the total is below zero');
if (!tax) {
  console.log(`Subtotal ${q.currency} ${money(sum)}\nTax: [MISSING: tax treatment]. No total.`);
  process.exit(1);
}
const part = round(tax.included ? sum - sum / (1 + tax.rate / 100) : sum * tax.rate / 100);
if (tax.included) console.log(`Total ${q.currency} ${money(sum)} (includes tax ${tax.rate}%: ${money(part)})`);
else console.log(`Subtotal ${q.currency} ${money(sum)}\nTax ${tax.rate}%: ${money(part)}\nTotal ${q.currency} ${money(sum + part)}`);
