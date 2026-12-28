// ORCA — Ctrl+K (⌘K on Mac) or / : find an agent, a space or an action and jump there.
// Needs-you agents come first. Uses app.js globals (agents, tabs, select, setView, t …).
(() => {
  'use strict';
  let dlg, input, list, hint, items = [], active = 0;
  // Lowercase and drop accents, so "dise" finds "Diseño" and "reunion" finds "Reunión".
  const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const RANK = { blocked: 0, done: 1, working: 2, idle: 3 };
  const shown = a => a.name || suggestName(a.title) || t('unnamed');
  const visible = id => { const b = document.getElementById(id); return b && !b.hidden; };
  const iconSvg = id => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true'); const u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#' + id); s.append(u); return s; };

  // Best match first: name starts with the query, then a word of the name does, then anything else that contains it.
  function score(q, name, rest) {
    if (!q) return 1;
    const n = fold(name);
    if (n.startsWith(q)) return 4;
    if (n.split(/[\s/·_-]+/).some(w => w.startsWith(q))) return 3;
    if (n.includes(q)) return 2;
    return rest.some(r => fold(r).includes(q)) ? 1 : 0;
  }

  function actions() {
    const anyFolded = tabs.some(tb => collapsedTabs.has(tb.id));
    const list = [
      visible('new') && { icon: 'i-plus', label: t('new'), kbd: 'N', run: () => $('#new').click() },
      { icon: 'i-bell', label: t('pfNextNeeds'), kbd: 'B', run: () => nextNeeding() },
      { icon: 'i-map', label: t('mapView'), kbd: 'M', run: () => setView('map') },
      { icon: 'i-office', label: t('officeView'), kbd: 'O', run: () => setView('office') },
      { icon: 'i-island', label: t('islandView'), kbd: 'I', run: () => setView('island') },
      { icon: 'i-holo', label: t('holoView'), kbd: '3', run: () => setView('holo') },
      { icon: 'i-map', label: t(anyFolded ? 'pfUnfoldAll' : 'pfFoldAll'), run: () => foldAll(!anyFolded) },
      ...['blocked', 'working', 'idle'].map(s => ({ icon: 'i-team', label: t('pfOnly', statusText(s)), run: () => { if (highlight !== s) setHighlight(s); } })),
      highlight !== 'all' && { icon: 'i-team', label: t('pfShowAll'), run: () => setHighlight(highlight) },
      visible('view-mode') && { icon: 'i-team', label: t('viewClient'), run: () => $('#view-mode').click() },
      { icon: 'i-mute', label: t('sounds'), kbd: 'S', run: () => toggleSound() },
      { icon: 'i-theme', label: t('themeToggle'), run: () => $('#theme').click() },
      { icon: 'i-globe', label: t('langLabel'), run: () => $('#lang').click() },
      { icon: 'i-more', label: t('adm_shortcuts'), kbd: '?', run: () => openShortcuts() },
    ];
    return list.filter(Boolean);
  }

  function foldAll(fold) {
    for (const tb of tabs) fold ? collapsedTabs.add(tb.id) : collapsedTabs.delete(tb.id);
    safeSet('orca-collapsed', JSON.stringify([...collapsedTabs]));
    if (view !== 'map') setView('map');
    renderMap(); fitMap(true);
  }

  function goSpace(id) {
    if (view !== 'map') setView('map');
    if (collapsedTabs.has(id)) toggleCollapsed(id);
    requestAnimationFrame(() => {
      const b = document.querySelector(`.tabblock[data-tab="${CSS.escape(id)}"]`);
      if (!b) return;
      b.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      b.classList.add('pf-flash'); setTimeout(() => b.classList.remove('pf-flash'), 1200);
    });
  }

  function build() {
    const q = fold(input.value.trim());
    const ag = agents
      .map(a => ({ a, s: score(q, shown(a), [a.title, placeName(a.tab), statusText(a.status), ...(a.tags || [])]) }))
      .filter(x => x.s > 0)
      .sort((x, y) => (y.s - x.s) || ((RANK[x.a.status] ?? 4) - (RANK[y.a.status] ?? 4)) || shown(x.a).localeCompare(shown(y.a)))
      .slice(0, q ? 12 : 8)
      .map(({ a }) => ({ kind: 'agent', a, label: shown(a), sub: `${statusText(a.status)} · ${placeName(a.tab)}`, run: () => { if (view === 'holo') window.OrcaHolo?.focus(a.pane); select(a.pane); } }));
    // Automations (n8n cards): with a query, or when one needs you.
    const au = (window.OrcaAutomations?.cards() || [])
      .map(c => ({ c, s: score(q, window.OrcaAutomations.nameOf(c), [c.space, t('auTitle'), t('auRoutines')]) }))
      .filter(x => x.s > 0 && (q || x.c.status === 'blocked'))
      .sort((x, y) => (y.s - x.s) || ((RANK[x.c.status] ?? 4) - (RANK[y.c.status] ?? 4)))
      .slice(0, q ? 6 : 4)
      .map(({ c }) => ({ kind: 'agent', a: { avatar: 'ops', avatarSet: 'orbi', status: c.status }, label: window.OrcaAutomations.nameOf(c), sub: window.OrcaAutomations.spaceText(c), run: () => window.OrcaAutomations.open(c.id) }));
    const sp = q ? tabs
      .filter(tb => agents.some(a => a.tab === tb.id) && score(q, placeName(tb.id), []) > 0)
      .slice(0, 5)
      .map(tb => { const need = agents.filter(a => a.tab === tb.id && a.status === 'blocked').length; return { kind: 'space', icon: 'i-map', label: placeName(tb.id), sub: need ? t('pfNeedsN', need) : t('pfGoSpace'), run: () => goSpace(tb.id) }; }) : [];
    const ac = actions().filter(x => score(q, x.label, []) > 0).slice(0, q ? 6 : 20);
    items = [];
    const groups = [];
    for (const [key, rows] of [['pfAgents', ag], ['pfAutomations', au], ['pfSpaces', sp], ['pfActions', ac]]) {
      if (!rows.length) continue;
      const g = el('li', 'pf-group', t(key)); g.setAttribute('role', 'presentation');
      groups.push(g);
      for (const row of rows) { row.i = items.length; items.push(row); groups.push(rowEl(row)); }
    }
    if (!items.length) { const e = el('li', 'pf-empty', t('pfNone', input.value.trim())); e.setAttribute('role', 'presentation'); groups.push(e); }
    list.replaceChildren(...groups);
    setActive(0);
  }

  function rowEl(row) {
    const li = el('li', 'pf-item' + (row.kind === 'agent' ? ' ' + row.a.status : ''));
    li.id = 'pf-' + row.i; li.setAttribute('role', 'option'); li.dataset.i = row.i;
    if (row.kind === 'agent') {
      const img = document.createElement('img'); img.className = 'pf-face'; img.alt = ''; img.loading = 'lazy'; img.width = img.height = 32; img.src = avatarUrl(row.a, 64);
      li.append(img);
    } else { const ic = el('span', 'pf-ico'); ic.append(iconSvg(row.icon)); li.append(ic); }
    const txt = el('span', 'pf-txt');
    txt.append(el('span', 'pf-label', row.label));
    if (row.sub) txt.append(el('span', 'pf-sub', row.sub));
    li.append(txt);
    if (row.kbd) li.append(el('kbd', 'pf-kbd', row.kbd));
    li.addEventListener('pointermove', () => { if (active !== row.i) setActive(row.i, false); });
    li.addEventListener('click', () => run(row.i));
    return li;
  }

  function setActive(i, scroll = true) {
    if (!items.length) { input.removeAttribute('aria-activedescendant'); return; }
    active = (i + items.length) % items.length;
    list.querySelectorAll('.pf-item').forEach(n => n.setAttribute('aria-selected', String(+n.dataset.i === active)));
    input.setAttribute('aria-activedescendant', 'pf-' + active);
    if (scroll) document.getElementById('pf-' + active)?.scrollIntoView({ block: 'nearest' });
  }

  function run(i) {
    const row = items[i];
    if (!row) return;
    dlg.close();
    row.run();
  }

  function make() {
    dlg = document.createElement('dialog');
    dlg.className = 'palette';
    dlg.setAttribute('aria-label', t('pfOpen'));
    const box = el('div', 'pf-box');
    const field = el('label', 'pf-field');
    field.append(iconSvg('i-search'));
    input = document.createElement('input');
    input.type = 'search'; input.className = 'pf-input'; input.autocomplete = 'off'; input.spellcheck = false;
    input.setAttribute('role', 'combobox'); input.setAttribute('aria-expanded', 'true'); input.setAttribute('aria-controls', 'pf-list'); input.setAttribute('aria-autocomplete', 'list');
    field.append(input);
    list = el('ul', 'pf-list'); list.id = 'pf-list'; list.setAttribute('role', 'listbox');
    hint = el('p', 'pf-hint');
    box.append(field, list, hint);
    dlg.append(box);
    document.body.append(dlg);
    input.addEventListener('input', build);
    input.addEventListener('keydown', e => {
      if (e.isComposing) return;
      if (e.key === 'ArrowDown' || (e.ctrlKey && e.key === 'n')) { e.preventDefault(); setActive(active + 1); }
      else if (e.key === 'ArrowUp' || (e.ctrlKey && e.key === 'p')) { e.preventDefault(); setActive(active - 1); }
      else if (e.key === 'Enter') { e.preventDefault(); run(active); }
      else if (e.key === 'Escape') { e.preventDefault(); dlg.close(); } // a search box would only clear itself
    });
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  }

  function open() {
    if (!dlg) make();
    if (dlg.open) { input.select(); return; }
    document.querySelector('dialog[open]')?.close();
    input.placeholder = t('pfPlaceholder');
    hint.textContent = t('pfHint');
    input.value = '';
    build();
    dlg.showModal();
    input.focus();
  }

  document.addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== 'k') return;
    if (!document.getElementById('term-view')?.hidden) return; // Ctrl+K belongs to the shell there
    e.preventDefault();
    if (dlg?.open) dlg.close(); else open();
  });
  document.getElementById('find-btn')?.addEventListener('click', open);
  window.OrcaPalette = { open };
})();
