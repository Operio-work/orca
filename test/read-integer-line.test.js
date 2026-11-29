'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('events');
const { PassThrough } = require('stream');
const readIntegerLine = require('./helpers/read-integer-line');

function fakeChild() {
  const child = new EventEmitter();
  child.stdout = new PassThrough();
  return child;
}

test('readIntegerLine waits for a complete integer line across chunks', async () => {
  const child = fakeChild();
  const result = readIntegerLine(child, { timeoutMs: 1000 });
  child.stdout.write('42');
  child.stdout.write('\nnext line\n');
  assert.equal(await result, 42);
  child.stdout.destroy();
});

test('readIntegerLine rejects when the child exits before printing an integer line', async () => {
  const child = fakeChild();
  const result = readIntegerLine(child, { timeoutMs: 1000, description: 'fake process' });
  child.emit('exit', 7);
  await assert.rejects(result, /fake process exited 7/);
  child.stdout.destroy();
});

test('readIntegerLine ignores ANSI colour codes (node --test sets FORCE_COLOR in a terminal)', async () => {
  const child = fakeChild();
  const result = readIntegerLine(child, { timeoutMs: 1000 });
  child.stdout.write('\x1b[33m12345\x1b[39m\n');
  assert.equal(await result, 12345);
  child.stdout.destroy();
});
