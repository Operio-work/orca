'use strict';

// Automations on the board: n8n workflows (set up in Admin → Automations) as cards in their own
// space under the Map. Read only. A card needs you when its newest run waits at a Wait/approval
// step or failed; "Mark as seen" quiets a failure until the next one.
// Uses app.js globals ($, el, t, call, post, toast, errText, ago, dur, avatarUrl, view, sfx, safeGet, safeSet).

(() => {
  const host = $('#map-automations');
  if (!host) return;
  let data = { instances: [], cards: [] };
  let prev = new Map(); // card id -> status (for the chime)
  let first = true;
  let folded = safeGet('orca-auto-folded') === '1';

  const REASON = { waiting: 'auWaiting', failed: 'auFailed', running: 'auRunning', ok: 'auOk', failedSeen: 'auFailedSeen', off: 'auOff', none: 'auNone', draft: 'auDraft' };
  const reasonText = c => t(REASON[c.reason] || 'auNone');
  const runText = s => t('auRun_' + (['success', 'error', 'running', 'waiting', 'canceled', 'crashed', 'new', 'started', 'ready', 'approved', 'rejected', 'done', 'failed'].includes(s) ? s : 'other'));
  const face = c => ({ avatar: 'ops', avatarSet: 'orbi', status: c.status });
  const nameOf = c => c.names?.[lang] || c.name;
  const spaceText = c => (c.kind === 'routine' ? t('auRoutine') : t('auSub', c.space));
  const linksShown = () => !document.body.classList.contains('client-view');

  function update(d) {
    data = d && Array.isArray(d.cards) ? d : { instances: [], cards: [] };
    if (!first) for (const c of data.cards) if (c.status === 'blocked' && prev.get(c.id) && prev.get(c.id) !== 'blocked') sfx('needs');
    prev = new Map(data.cards.map(c => [c.id, c.status]));
    first = false;
    render();
  }

  function card(c) {
    const b = el('button', `auto-card ${c.status} r-${c.reason}${c.stale ? ' stale' : ''}`);
    b.type = 'button';
    b.dataset.card = c.id;
    const img = document.createElement('img');
    img.className = 'auto-face'; img.alt = ''; img.width = img.height = 48; img.loading = 'lazy';
    img.src = avatarUrl(face(c), 64);
    const txt = el('span', 'auto-txt');
    txt.append(el('span', 'auto-name', nameOf(c)));
    const sub = el('span', 'auto-sub', reasonText(c) + (c.last?.at ? ' · ' + t('jobAgo', ago(c.last.at)) : ''));
    txt.append(sub);
    b.append(img, txt);
    b.title = `${nameOf(c)} · ${reasonText(c)}${c.stale ? ' · ' + t('auStale') : ''}`;
    b.setAttribute('aria-label', b.title);
    b.addEventListener('click', () => open(c.id));
    return b;
  }

  let drawn = '';
  function render() {
    const show = view === 'map' && data.cards.length > 0;
    host.hidden = !show;
    if (!show) { drawn = ''; return; }
    // Redraw only when something shown changed (keeps focus and hover between polls).
    const key = JSON.stringify([data, folded, lang, document.body.classList.contains('client-view'), Math.floor(Date.now() / 60000)]);
    if (key === drawn) return;
    drawn = key;
    const need = data.cards.filter(c => c.status === 'blocked').length;
    const head = el('header', 'auto-head');
    const fold = el('button', 'auto-fold');
    fold.type = 'button';
    fold.setAttribute('aria-expanded', String(!folded));
    fold.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-gear"/></svg>';
    fold.append(el('h2', null, t('auTitle')), el('span', 'auto-count', String(data.cards.length)));
    if (need) fold.append(el('span', 'auto-need', t('pfNeedsN', need)));
    fold.addEventListener('click', () => { folded = !folded; safeSet('orca-auto-folded', folded ? '1' : '0'); render(); });
    head.append(fold);
    const down = data.instances.filter(i => i.ok === false);
    if (down.length) head.append(el('span', 'auto-down', t('auDown', down.map(i => i.name).join(', '))));
    const kids = [head];
    if (!folded) {
      // One group per instance when there are several (named after it), else one grid.
      const many = data.instances.length > 1;
      for (const inst of data.instances) {
        const cards = data.cards.filter(c => c.instance === inst.id);
        if (!cards.length) continue;
        if (many) kids.push(el('h3', 'auto-group', inst.kind === 'routines' ? t('auRoutines') : inst.name));
        const grid = el('div', 'auto-grid');
        grid.append(...cards.map(card));
        kids.push(grid);
      }
    }
    host.classList.toggle('needs', need > 0);
    const had = document.activeElement?.closest?.('.auto-card')?.dataset.card || (host.contains(document.activeElement) && document.activeElement.classList.contains('auto-fold') ? 'fold' : null);
    host.replaceChildren(...kids);
    if (had) (had === 'fold' ? host.querySelector('.auto-fold') : host.querySelector(`.auto-card[data-card="${CSS.escape(had)}"]`))?.focus();
  }

  // ── Detail: last runs, the newest failure's message, Mark as seen, Open in n8n
  let dlg = null;
  function makeDialog() {
    dlg = el('dialog', 'auto-dlg');
    dlg.setAttribute('aria-labelledby', 'auto-dlg-title');
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    document.body.append(dlg);
  }
  async function open(id) {
    const c = data.cards.find(x => x.id === id);
    if (!c) return;
    if (!dlg) makeDialog();
    const title = el('h2', null, nameOf(c)); title.id = 'auto-dlg-title';
    const img = document.createElement('img'); img.className = 'auto-face'; img.alt = ''; img.width = img.height = 56; img.src = avatarUrl(face(c), 128);
    const head = el('header', 'auto-dlg-head');
    const ht = el('div', 'auto-dlg-ht');
    ht.append(title, el('p', `auto-dlg-sub ${c.status} r-${c.reason}`, `${spaceText(c)} · ${reasonText(c)}`));
    const x = el('button', 'icon-btn', '×'); x.type = 'button'; x.setAttribute('aria-label', t('close')); x.addEventListener('click', () => dlg.close());
    head.append(img, ht, x);
    const bodyEl = el('div', 'auto-dlg-body');
    bodyEl.append(skeleton());
    const foot = el('div', 'auto-dlg-foot');
    dlg.replaceChildren(head, bodyEl, foot);
    if (!dlg.open) dlg.showModal();
    if (c.stale) bodyEl.prepend(el('p', 'hint warn', t('auStale')));
    let r;
    try { r = await call('/api/automations/runs?card=' + encodeURIComponent(id)); }
    catch (err) { bodyEl.replaceChildren(el('p', 'hint warn', t('auLoadFail') + ' ' + errText(err))); addFoot(foot, c, null); return; }
    const out = [];
    if (c.reason === 'waiting') out.push(el('p', 'auto-note', t('auWaitHint')));
    if (c.reason === 'draft') out.push(el('p', 'auto-note', t('auDraftHint')));
    if (r.error && (c.reason === 'failed' || c.reason === 'failedSeen')) {
      const box = el('div', 'auto-error');
      box.append(el('strong', null, r.error.node ? t('auErrorAt', r.error.node) : t('auFailed')));
      if (r.error.message) box.append(el('p', null, r.error.message));
      out.push(box);
    }
    out.push(el('h3', 'auto-runs-h', t('auRuns')));
    if (!r.runs.length) out.push(el('p', 'hint', t('auNone')));
    else {
      const ul = el('ul', 'auto-runs');
      for (const run of r.runs) {
        const li = el('li', 'auto-run ' + run.status);
        li.append(el('span', 'auto-dot'), el('span', 'auto-run-st', runText(run.status)), el('span', 'auto-run-at', run.startedAt ? t('jobAgo', ago(run.startedAt)) : ''), el('span', 'auto-run-took', run.took != null ? t('jobTook', dur(run.took)) : ''));
        if (run.url && linksShown()) {
          const a = el('a', 'auto-run-link', '↗'); a.href = run.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
          a.setAttribute('aria-label', t('auOpenRun')); a.title = t('auOpenRun');
          li.append(a);
        }
        ul.append(li);
      }
      out.push(ul);
    }
    bodyEl.replaceChildren(...(c.stale ? [el('p', 'hint warn', t('auStale'))] : []), ...out);
    addFoot(foot, c, r);
  }
  function addFoot(foot, c, r) {
    const kids = [];
    if (c.reason === 'failed') {
      const seen = el('button', 'btn primary', t('auSeen')); seen.type = 'button';
      seen.addEventListener('click', async () => {
        seen.disabled = true;
        try { await post('/api/automations/seen', { card: c.id, run: c.last?.id }); toast(t('auSeenDone')); dlg.close(); if (typeof refresh === 'function') refresh(); }
        catch (err) { seen.disabled = false; toast(errText(err), true); }
      });
      kids.push(seen);
    }
    if (c.kind === 'routine' && window.OrcaRoutines) {
      const o = el('button', 'btn' + (c.reason === 'draft' ? ' primary' : ''), t('auOpen')); o.type = 'button';
      o.addEventListener('click', () => { dlg.close(); window.OrcaRoutines.open(); });
      kids.push(o);
    }
    if (c.url && linksShown()) {
      const a = el('a', 'btn', t('auOpen')); a.href = c.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      kids.push(a);
    }
    const close = el('button', 'btn', t('close')); close.type = 'button'; close.addEventListener('click', () => dlg.close());
    kids.push(close);
    foot.replaceChildren(...kids);
  }
  function skeleton() {
    const ul = el('ul', 'auto-runs sk');
    for (let i = 0; i < 3; i++) ul.append(el('li', 'auto-run sk-row'));
    return ul;
  }

  document.addEventListener('operio-orca:lang', render);
  window.OrcaAutomations = {
    update, render, open, nameOf, spaceText,
    cards: () => data.cards,
    needs: () => data.cards.filter(c => c.status === 'blocked').length,
  };
})();
