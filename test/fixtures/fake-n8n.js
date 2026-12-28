'use strict';
// A tiny stand-in for n8n's public API (/api/v1): workflows, executions, one execution with data.
// Used by test/automations.test.js and test/server.test.js; also runnable for a manual look:
//   node test/fixtures/fake-n8n.js 15678 KEY
const http = require('http');

function startFakeN8n({ key = 'test-key-1234', port = 0 } = {}) {
  const now = Date.now();
  const st = {
    calls: [],
    workflows: [
      { id: 'wf1', name: 'New booking → calendar', active: true, tags: [{ name: 'orca' }] },
      { id: 'wf2', name: 'Invoice reminders', active: true, tags: [{ name: 'orca' }] },
      { id: 'wf3', name: 'Daily sales summary', active: false, tags: [{ name: 'orca' }] },
      { id: 'wf9', name: 'Private sync', active: true, tags: [{ name: 'other' }] },
    ],
    executions: [
      { id: '11', workflowId: 'wf1', status: 'waiting', finished: false, mode: 'webhook', startedAt: new Date(now - 60e3).toISOString(), stoppedAt: null },
      { id: '10', workflowId: 'wf1', status: 'success', finished: true, mode: 'webhook', startedAt: new Date(now - 3600e3).toISOString(), stoppedAt: new Date(now - 3598e3).toISOString() },
      { id: '9', workflowId: 'wf2', status: 'error', finished: false, mode: 'trigger', startedAt: new Date(now - 600e3).toISOString(), stoppedAt: new Date(now - 597e3).toISOString() },
      { id: '8', workflowId: 'wf3', status: 'success', finished: true, mode: 'trigger', startedAt: new Date(now - 7200e3).toISOString(), stoppedAt: new Date(now - 7190e3).toISOString() },
      { id: '7', workflowId: 'wf9', status: 'error', finished: false, mode: 'trigger', startedAt: new Date(now - 900e3).toISOString(), stoppedAt: new Date(now - 899e3).toISOString() },
    ],
    errors: { 9: { message: 'The mail server refused the login', node: 'Send email' } },
  };
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    st.calls.push({ method: req.method, path: u.pathname, query: Object.fromEntries(u.searchParams), key: req.headers['x-n8n-api-key'] });
    const json = (code, body) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
    if (req.headers['x-n8n-api-key'] !== key) return json(401, { message: 'unauthorized' });
    if (req.method !== 'GET') return json(405, { message: 'read only' });
    if (u.pathname === '/api/v1/workflows') {
      const tag = u.searchParams.get('tags');
      return json(200, { data: st.workflows.filter(w => !tag || w.tags.some(t => t.name === tag)), nextCursor: null });
    }
    if (u.pathname === '/api/v1/executions') {
      const wf = u.searchParams.get('workflowId');
      const limit = Number(u.searchParams.get('limit')) || 20;
      return json(200, { data: st.executions.filter(e => !wf || e.workflowId === wf).slice(0, limit), nextCursor: null });
    }
    const m = /^\/api\/v1\/executions\/([^/]+)$/.exec(u.pathname);
    if (m) {
      const e = st.executions.find(x => x.id === m[1]);
      if (!e) return json(404, { message: 'not found' });
      const err = st.errors[e.id];
      return json(200, { ...e, data: { resultData: err ? { error: { message: err.message }, lastNodeExecuted: err.node } : {} } });
    }
    json(404, { message: 'not found' });
  });
  return new Promise(resolve => server.listen(port, '127.0.0.1', () => {
    const p = server.address().port;
    resolve({ url: `http://127.0.0.1:${p}`, port: p, key, state: st, close: () => new Promise(r => server.close(r)) });
  }));
}

module.exports = { startFakeN8n };
if (require.main === module) startFakeN8n({ port: Number(process.argv[2]) || 15678, key: process.argv[3] || 'test-key-1234' }).then(f => console.log('fake n8n on', f.url));
