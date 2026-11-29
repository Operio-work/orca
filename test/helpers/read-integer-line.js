'use strict';

module.exports = function readIntegerLine(child, { timeoutMs = 5000, description = 'child process' } = {}) {
  return new Promise((resolve, reject) => {
    let output = '';
    const cleanup = () => {
      clearTimeout(timeout);
      child.stdout.off('data', onData);
      child.stdout.off('error', onError);
      child.off('error', onError);
      child.off('exit', onExit);
    };
    const fail = error => {
      cleanup();
      reject(error);
    };
    const onData = chunk => {
      output += chunk.toString();
      for (const line of output.split(/\r?\n/).slice(0, -1)) {
        // node --test sets FORCE_COLOR in a terminal, so console.log(number) may arrive wrapped in ANSI colour codes.
        const match = line.replace(/\x1b\[[0-9;]*m/g, '').trim().match(/^(\d+)$/);
        if (match) {
          cleanup();
          resolve(Number(match[1]));
          return;
        }
      }
    };
    const onError = error => fail(error);
    const onExit = code => fail(new Error(`${description} exited ${code} before printing an integer line`));
    const timeout = setTimeout(() => fail(new Error(`${description} did not print an integer line within ${timeoutMs}ms`)), timeoutMs);
    child.stdout.on('data', onData);
    child.stdout.once('error', onError);
    child.once('error', onError);
    child.once('exit', onExit);
  });
};
