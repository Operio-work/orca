'use strict';

// ORCA Admin — one page for everything an admin sets up. The same sections exist in every ORCA
// (SAMIX, open source, Hosted); the server says which ones this panel shows (/api/admin).
// People & access is edited here; the other sections open their managers.
// Loaded after app.js and uses its globals ($, call, post, t, el, toast, errText, access).

(() => {
  const dialog = $('#admin-dialog');
  const btn = $('#admin-btn');
  if (!dialog || !btn) return;
  const nav = $('#adm-nav'), body = $('#adm-body');
  // Grouped like the sidebar shows them. Sections a panel doesn't offer are left out (/api/admin).
  const GROUPS = [
    ['', ['overview']],
    ['admG_team', ['people', 'agents', 'avatars', 'accounts']],
    ['admG_work', ['tools', 'skills', 'knowledge', 'templates', 'routines', 'automations']],
    ['admG_setup', ['keys', 'activity', 'security', 'context', 'shortcuts']],
  ];
  const ICON = { overview: 'i-map', people: 'i-team', agents: 'i-team', avatars: 'i-team', accounts: 'i-link', tools: 'i-gear', skills: 'i-skill', knowledge: 'i-book', templates: 'i-tpl', routines: 'i-clock', automations: 'i-gear', keys: 'i-key', activity: 'i-journal', security: 'i-power', context: 'i-journal', shortcuts: 'i-kbd' };
  // These sections are the managers themselves (their dialog's content moves in here).
  const EMBED = {
    agents: () => window.OrcaAgents, accounts: () => window.OrcaAgents?.acc, skills: () => window.OrcaSkills,
    knowledge: () => window.OrcaKnowledge, templates: () => window.OrcaTemplates, routines: () => window.OrcaRoutines, keys: () => window.OrcaKeys,
  };
  let data = null, cur = null, draft = null, dirty = false, mounted = null;
  // Client view: logins, keys, MCP tools and context limits are Operio's job, not the business's.
  const TECH = ['accounts', 'keys', 'tools', 'context', 'automations'];
  const has = s => s === 'overview' || (s === 'shortcuts' && !!window.OrcaShortcuts)
    || (!!data?.sections[s] && !(TECH.includes(s) && document.body.classList.contains('client-view')));

  async function load() {
    try { data = await call('/api/admin'); } catch (err) { toast(errText(err), true); data = null; }
  }

  function renderNav() {
    const kids = [];
    for (const [g, list] of GROUPS) {
      const shown = list.filter(has);
      if (!shown.length) continue;
      if (g) kids.push(el('div', 'adm-group', t(g)));
      for (const s of shown) {
        const b = el('button', 'adm-tab');
        b.type = 'button';
        b.innerHTML = `<svg class="ic" aria-hidden="true"><use href="#${ICON[s]}"/></svg>`;
        b.append(el('span', null, t('adm_' + s)));
        b.setAttribute('aria-current', String(s === cur));
        b.addEventListener('click', () => show(s));
        kids.push(b);
      }
    }
    nav.replaceChildren(...kids);
  }
  function unmount() { if (mounted) { try { mounted.unmount(); } catch { /* gone */ } mounted = null; } }
  function hasUnsaved() { return dirty || !!EMBED[cur]?.()?.isDirty?.(); }
  function confirmLeave() { return !hasUnsaved() || window.confirm(t('admDiscardConfirm')); }
  function discardDraft() { draft = null; dirty = false; EMBED[cur]?.()?.discard?.(); }
  function show(s, force = false) {
    if (cur === s && !force) return true;
    if (!force && hasUnsaved()) {
      if (!confirmLeave()) return false;
      discardDraft();
    }
    unmount();
    cur = s;
    renderNav();
    dialog.classList.toggle('in-section', true);
    body.scrollTop = 0;
    const api = EMBED[s]?.();
    if (api?.mount) {
      body.replaceChildren(el('h3', 'adm-h', t('adm_' + s)));
      body.classList.add('adm-embed');
      mounted = api;
      Promise.resolve(api.mount(body)).catch(err => toast(errText(err), true));
      return true;
    }
    body.classList.remove('adm-embed');
    body.replaceChildren(el('h3', 'adm-h', t('adm_' + s)), ...(VIEWS[s]?.() || []));
    return true;
  }

  const p = (cls, text) => el('p', cls, text);
  function action(label, fn, cls = 'primary') {
    const b = el('button', 'btn ' + cls, label);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }
  const row = (...kids) => { const d = el('div', 'adm-actions'); d.append(...kids); return d; };
  const stat = (label, value, ok) => { const d = el('div', 'adm-stat'); d.append(el('span', 'adm-k', label), el('span', 'adm-v ' + (ok === true ? 'ok' : ok === false ? 'warn' : ''), value)); return d; };

  // ── People & access (edited here)
  function peopleView() {
    draft = draft || structuredClone(data.access);
    const out = [p('hint', t('admPeopleIntro'))];
    const sw = el('label', 'adm-switch');
    const cb = el('input');
    cb.type = 'checkbox'; cb.checked = draft.allowlist;
    const state = p('hint adm-state ' + (draft.allowlist ? 'ok' : 'warn'), draft.allowlist ? t('admAllowOn') : t('admAllowOff'));
    cb.addEventListener('change', () => {
      draft.allowlist = cb.checked;
      state.className = 'hint adm-state ' + (draft.allowlist ? 'ok' : 'warn');
      state.textContent = draft.allowlist ? t('admAllowOn') : t('admAllowOff');
      markDirty();
    });
    sw.append(cb, el('span', null, t('admAllowlist')));
    out.push(sw, state);
    const list = el('ul', 'adm-people adm-access-list');
    draft.people.forEach((x, i) => list.append(personRow(x, i)));
    out.push(list);
    const add = el('form', 'adm-add');
    const inp = el('input');
    inp.type = 'email'; inp.required = true; inp.placeholder = t('admLoginPh'); inp.autocomplete = 'off'; inp.spellcheck = false;
    add.append(inp, el('button', 'btn', t('admAdd')));
    add.addEventListener('submit', e => {
      e.preventDefault();
      draft.people.push({ login: inp.value.trim().toLowerCase(), name: '', role: 'member', folders: [] });
      dirty = true; show('people', true);
      body.querySelector(`[data-person="${draft.people.length - 1}"][data-field="name"]`)?.focus();
    });
    out.push(add, p('hint', t('admRolesHint')));
    const save = action(t('save'), savePeople);
    save.disabled = !dirty;
    const actions = row(action(t('cancel'), () => { discardDraft(); show('people', true); }, 'ghost'), save);
    actions.classList.add('adm-sticky-actions');
    out.push(actions);
    return out;
  }
  function personRow(x, i) {
    const li = el('li', 'adm-person');
    li.dataset.person = String(i);
    const top = el('div', 'adm-ptop');
    const name = el('input');
    name.value = x.name; name.placeholder = t('admNamePh'); name.maxLength = 40; name.setAttribute('aria-label', t('name')); name.dataset.field = 'name';
    name.addEventListener('input', () => { x.name = name.value; markDirty(); });
    const role = el('select');
    role.append(new Option(t('admRoleAdmin'), 'admin'), new Option(t('admRoleMember'), 'member'));
    role.dataset.field = 'role';
    role.value = x.role;
    role.addEventListener('change', () => { x.role = role.value; dirty = true; show('people', true); body.querySelector(`[data-person="${i}"][data-field="role"]`)?.focus(); });
    const rm = el('button', 'icon-btn');
    rm.type = 'button'; rm.title = t('admRemove'); rm.setAttribute('aria-label', t('admRemove'));
    rm.dataset.field = 'remove';
    rm.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-x"/></svg>';
    rm.addEventListener('click', () => {
      draft.people.splice(i, 1); dirty = true; show('people', true);
      const next = Math.min(i, draft.people.length - 1);
      const target = body.querySelector(`[data-person="${next}"][data-field="remove"]`) || body.querySelector('.adm-add input');
      target?.focus();
    });
    top.append(name, role, rm);
    li.append(top, el('div', 'adm-login', x.login + (x.login === data.me ? ' · ' + t('admYou') : '')));
    if (x.role === 'member') {
      const f = el('input');
      f.value = (x.folders || []).join(', '); f.placeholder = t('admFoldersPh'); f.setAttribute('aria-label', t('admFolders'));
      f.addEventListener('input', () => { x.folders = f.value.split(',').map(s => s.trim()).filter(Boolean); markDirty(); });
      li.append(f);
    }
    return li;
  }
  function markDirty() { if (!dirty) { dirty = true; const b = body.querySelector('.adm-actions .btn.primary'); if (b) b.disabled = false; } }
  async function savePeople() {
    const button = body.querySelector('.adm-sticky-actions .btn.primary');
    const label = button?.textContent;
    if (button) { button.disabled = true; button.textContent = t('admSaving'); }
    try {
      await post('/api/admin/access', draft);
      toast(t('admSaved'));
      discardDraft();
      await load(); show('people', true);
    } catch (err) { toast(errText(err), true); }
    finally { if (button?.isConnected) { button.disabled = false; button.textContent = label; } }
  }

  // ── Tools: MCP servers for saved agents + their secrets (values are write-only)
  let tdata = null;
  async function toolsView() {
    try { tdata = await call('/api/tools'); } catch (err) { toast(errText(err), true); return [p('hint', errText(err))]; }
    const out = [p('hint', t('admToolsIntro'))];
    if (data.edition === 'free') out.push(p('hint adm-state warn', t('admToolsFreeWarn')));
    if (tdata.browser) out.push(browserCard(tdata.browser));
    const ul = el('ul', 'adm-people');
    const own = tdata.tools.filter(x => x.id !== 'web-browser');
    for (const x of own) {
      const li = el('li', 'adm-person');
      const top = el('div', 'adm-ptop');
      top.append(el('span', 'tpl-name', `${x.name} · ${x.type === 'http' ? 'HTTP' : t('admToolLocal')}`),
        el('span', 'skl-status ' + (x.missing.length ? 'wait' : 'on'), x.missing.length ? t('admToolMissing', x.missing.join(', ')) : t('admToolReady')));
      const rm = el('button', 'icon-btn');
      rm.type = 'button'; rm.title = t('admRemove'); rm.setAttribute('aria-label', t('admRemove'));
      rm.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-x"/></svg>';
      rm.addEventListener('click', async () => { try { await post('/api/tools/delete', { id: x.id }); show('tools'); } catch (err) { toast(errText(err), true); } });
      top.append(rm);
      const used = tdata.usedBy[x.id] || [];
      li.append(top, el('div', 'adm-login', `${x.id} · ${x.type === 'http' ? x.url : [x.command, ...x.args].join(' ')}${used.length ? ' · ' + t('admToolUsedBy', used.join(', ')) : ''}`));
      ul.append(li);
    }
    if (own.length) out.push(ul); else out.push(p('hint', t('admToolNone')));
    // Add a server
    const fm = el('form', 'adm-toolform');
    const inp = (name, ph, type = 'text') => { const i = el('input'); i.name = name; i.placeholder = ph; i.type = type; i.autocomplete = 'off'; i.spellcheck = false; return i; };
    const ta = (name, ph) => { const x = el('textarea'); x.name = name; x.placeholder = ph; x.rows = 3; x.spellcheck = false; return x; };
    const type = el('select'); type.name = 'type'; type.append(new Option(t('admToolLocal'), 'stdio'), new Option('HTTP', 'http'));
    const local = el('div', 'adm-toolsub'), http = el('div', 'adm-toolsub');
    local.append(inp('command', t('admToolCmdPh')), ta('args', t('admToolArgsPh')), ta('env', t('admToolEnvPh')));
    http.append(inp('url', 'https://…/mcp'), ta('headers', t('admToolHeadPh')));
    const sync = () => { local.hidden = type.value !== 'stdio'; http.hidden = type.value !== 'http'; };
    type.addEventListener('change', sync); sync();
    const idI = inp('id', t('admToolIdPh')); idI.required = true; idI.pattern = '[a-z0-9][a-z0-9-]{0,39}';
    fm.append(el('h4', 'adm-sub', t('admToolAdd')), idI, inp('name', t('admToolNamePh')), type, local, http, p('hint', t('admToolSecretHint')));
    const lines = v => v.split('\n').map(s => s.trim()).filter(Boolean);
    const pairs = (v, sep) => Object.fromEntries(lines(v).map(l => { const i = l.indexOf(sep); return i > 0 ? [l.slice(0, i).trim(), l.slice(i + 1).trim()] : null; }).filter(Boolean));
    fm.append(row(el('button', 'btn primary', t('save'))));
    fm.addEventListener('submit', async e => {
      e.preventDefault();
      const f = fm.elements;
      const body = { id: f.id.value.trim(), name: f.name.value.trim(), type: type.value,
        ...(type.value === 'stdio' ? { command: f.command.value.trim(), args: lines(f.args.value), env: pairs(f.env.value, '=') } : { url: f.url.value.trim(), headers: pairs(f.headers.value, ':') }) };
      try { await post('/api/tools', body); toast(t('admSaved2', body.name || body.id)); show('tools'); } catch (err) { toast(errText(err), true); }
    });
    out.push(fm);
    // Secrets: names only; set or clear
    const sec = el('div', 'adm-secrets');
    sec.append(el('h4', 'adm-sub', t('admSecrets')), p('hint', tdata.secrets.length ? t('admSecretsHave', tdata.secrets.join(', ')) : t('admSecretsNone')));
    const sf = el('form', 'adm-add');
    const sn = inp('name', t('admSecretNamePh')); sn.required = true; sn.pattern = '[A-Z_][A-Z0-9_]{0,63}';
    const sv = inp('value', t('admSecretValPh'), 'password');
    sf.append(sn, sv, el('button', 'btn', t('save')));
    sf.addEventListener('submit', async e => {
      e.preventDefault();
      try { await post('/api/tools/secret', { name: sn.value.trim(), value: sv.value }); sv.value = ''; toast(t('admSecretSaved', sn.value.trim())); show('tools'); }
      catch (err) { toast(errText(err), true); }
    });
    sec.append(sf, p('hint', t('admSecretHow')));
    out.push(sec);
    return out;
  }

  // The built-in Web browser: on/off and a test page. Turning it on installs the engine (can take a minute).
  function browserCard(b) {
    const box = el('div', 'adm-browser');
    const used = tdata.usedBy['web-browser'] || [];
    const broken = b.enabled && (!b.executableOk || !b.engineOk);
    const top = el('div', 'adm-ptop');
    top.append(el('span', 'tpl-name', t('admBrowser')),
      el('span', 'skl-status ' + (broken ? 'wait' : b.enabled ? 'on' : 'off'), broken ? t('admBrowserBroken') : b.enabled ? (b.level === 'forms' ? t('admBrowserOnForms') : t('admBrowserOn')) : t('admBrowserOff')));
    box.append(top, p('hint', t('admBrowserIntro')));
    if (b.enabled) box.append(el('div', 'adm-login', [b.executable, b.engine ? 'engine ' + b.engine : '', used.length ? t('admToolUsedBy', used.join(', ')) : t('admBrowserNoAgent'), b.inUse ? t('admBrowserInUse') : ''].filter(Boolean).join(' · ')));
    const outp = el('pre', 'adm-browser-out'); outp.hidden = true;
    const show2 = (text, ok) => { outp.hidden = false; outp.textContent = text; outp.classList.toggle('bad', !ok); };
    const act = el('button', 'btn' + (b.enabled ? '' : ' primary'), b.enabled ? t('admBrowserTurnOff') : t('admBrowserTurnOn'));
    act.type = 'button';
    act.addEventListener('click', async () => {
      act.disabled = true; act.textContent = b.enabled ? t('admBrowserTurningOff') : t('admBrowserTurningOn');
      try {
        const r = await post('/api/browser', { action: b.enabled ? 'off' : 'on' });
        if (r.ok) { toast(r.browser?.enabled ? t('admBrowserOn') : t('admBrowserOff')); show('tools'); }
        else { show2(r.output, false); act.disabled = false; act.textContent = b.enabled ? t('admBrowserTurnOff') : t('admBrowserTurnOn'); }
      } catch (err) { toast(errText(err), true); act.disabled = false; }
    });
    const row2 = el('div', 'adm-browser-row');
    row2.append(act);
    if (b.enabled && !broken) {
      const tf = el('form', 'adm-add');
      const u = el('input'); u.type = 'url'; u.name = 'url'; u.required = true; u.placeholder = 'https://example.com'; u.autocomplete = 'off'; u.spellcheck = false;
      const go = el('button', 'btn', t('admBrowserTest'));
      tf.append(u, go);
      tf.addEventListener('submit', async e => {
        e.preventDefault();
        go.disabled = true; show2(t('admBrowserTesting'), true);
        try { const r = await post('/api/browser', { action: 'test', url: u.value.trim() }); show2(r.output, r.ok); }
        catch (err) { show2(errText(err), false); }
        go.disabled = false;
      });
      row2.append(tf);
    }
    if (b.enabled && !broken) {
      const lab = el('label', 'ag-skill adm-browser-forms');
      const cb = el('input'); cb.type = 'checkbox'; cb.checked = b.level === 'forms';
      cb.addEventListener('change', async () => {
        cb.disabled = true;
        try { await post('/api/browser', { action: 'forms', on: cb.checked }); show('tools'); }
        catch (err) { toast(errText(err), true); cb.checked = !cb.checked; cb.disabled = false; }
      });
      lab.append(cb, el('span', null, t('admBrowserForms')));
      box.append(lab);
    }
    box.append(row2, outp);
    return box;
  }

  async function avatarsView() {
    const cfg = await call('/api/avatars');
    const select = el('select'); select.setAttribute('aria-label', t('admAvatarSet'));
    for (const set of cfg.sets) select.append(new Option(set.label[lang] || set.label.en || set.id, set.id));
    select.value = cfg.active;
    const save = action(t('save'), async () => {
      save.disabled = true;
      try { await post('/api/avatars/active', { set: select.value }); toast(t('admAvatarSaved')); }
      catch (err) { toast(errText(err), true); }
      finally { save.disabled = false; }
    });
    return [p('hint', t('admAvatarIntro')), select, row(save)];
  }
  const VIEWS = {
    avatars: () => { const ph = [p('hint', '…')]; avatarsView().then(v => { if (cur === 'avatars') body.replaceChildren(el('h3', 'adm-h', t('adm_avatars')), ...v); }); return ph; },
    tools: () => { const ph = [p('hint', '…')]; toolsView().then(v => { if (cur === 'tools') body.replaceChildren(el('h3', 'adm-h', t('adm_tools')), ...v); }); return ph; },
    automations: () => { const ph = [p('hint', '…')]; automationsView().then(v => { if (cur === 'automations') body.replaceChildren(el('h3', 'adm-h', t('adm_automations')), ...v); }); return ph; },
    people: peopleView,
    shortcuts: () => [p('hint', t('admShortcutsIntro')), window.OrcaShortcuts.list()],
    overview: overviewView,
    activity: () => [p('hint', t('admActivityIntro')), row(link(t('journal'), '/journal.html'))],
    context: () => { const ph = [p('hint', '…')]; contextView().then(v => { if (cur === 'context') body.replaceChildren(el('h3', 'adm-h', t('adm_context')), ...v); }); return ph; },
    // Each ORCA reports what applies to it: SAMIX the access list, sandbox and PIN; the others less.
    security: () => {
      const s = data.security, a = data.access, out = [];
      if (a) out.push(stat(t('admSecList'), a.single ? t('admSecSingle') : a.allowlist ? t('admSecOn', a.people.length) : t('admSecOffN', a.people.length), a.allowlist));
      else out.push(p('hint', data.edition === 'hosted' ? t('admSecHosted') : t('admSecFree')));
      if ('sandbox' in s) out.push(stat(t('admSecSandbox'), s.sandbox ? t('admYes') : t('admNo'), s.sandbox));
      if ('pin' in s) out.push(stat(t('admSecPin'), s.pin ? t('admYes') : t('admNo'), s.pin));
      out.push(stat(t('admSecPush'), String(s.pushDevices)));
      return out;
    },
  };
  async function contextView() {
    let cfg;
    try { cfg = await call('/api/context-rule'); } catch (err) { toast(errText(err), true); return []; }
    const out = [p('hint', t('ctxAdminIntro'))];
    const form = el('form', 'ctx-form');
    const toggle = el('input'); toggle.type = 'checkbox'; toggle.checked = !!cfg.on;
    const sw = el('label', 'ag-skill'); sw.append(toggle, el('span', null, t('ctxAuto')));
    const field = (key, label, min, max) => { const wrap = el('label', 'ctx-field'); wrap.append(el('span', null, label)); const input = el('input'); input.type = 'number'; input.min = min; input.max = max; input.value = cfg[key]; wrap.append(input); return input; };
    const threshold = field('threshold', t('ctxThreshold'), 50000, 900000);
    const idle = field('idleMin', t('ctxIdle'), 1, 60);
    const triggerLabels = ['commit', 'todos', 'tests', 'phase'].map(key => {
      const label = el('label', 'adm-switch'), input = el('input'); input.type = 'checkbox'; input.checked = !!cfg.triggers?.[key];
      label.append(input, el('span', null, t('ctxTrigger_' + key)));
      return { key, label, input };
    });
    const save = el('button', 'btn primary', t('ctxSave')); save.type = 'submit';
    form.append(sw, threshold.parentElement, idle.parentElement, ...triggerLabels.map(x => x.label), save);
    form.addEventListener('submit', async e => { e.preventDefault(); save.disabled = true;
      try { cfg = await post('/api/context-rule', { on: toggle.checked, threshold: Number(threshold.value), idleMin: Number(idle.value), triggers: Object.fromEntries(triggerLabels.map(x => [x.key, x.input.checked])) }); toast(t('ctxSaved')); show('context', true); }
      catch (err) { toast(errText(err), true); save.disabled = false; }
    });
    out.push(p('ctx-fixed', t('ctxMinTokensFixed')), p('ctx-fixed', t('ctxDebounceFixed')), p('ctx-fixed', t('ctxFocusFixed')), p('ctx-fixed', t('ctxPhaseHelpFixed')));
    out.push(form, el('h4', 'adm-sub', t('ctxLastRuns')));
    const runs = el('ol', 'ctx-runs');
    for (const run of cfg.lastRuns || []) { const li = el('li', 'ctx-run'); li.append(el('strong', 'ctx-run-name', run.name || run.pane)); const meta = el('span', 'ctx-run-meta', `${new Intl.NumberFormat(lang, { notation: 'compact', maximumFractionDigits: 1 }).format(run.before || 0)} · ${run.auto ? t('ctxRunAuto') : t('ctxRunManual')}`); if (run.trigger) meta.append(document.createTextNode(' · ' + t('ctxTriggerRun_' + run.trigger))); li.append(meta); runs.append(li); }
    if (!runs.childElementCount) runs.append(el('li', 'hint', t('ctxNoRuns')));
    out.push(runs); return out;
  }

  // ── Automations: n8n instances whose tagged workflows show as cards on the Map. Read only.
  let autoEdit = null; // instance id being edited, 'new', or null
  async function automationsView() {
    let r;
    try { r = await call('/api/automations'); } catch (err) { toast(errText(err), true); return []; }
    const list = r.instances || [];
    const out = [p('hint', t('auAdmIntro')), p('hint', t('auAdmKeyHelp'))];
    const ul = el('ul', 'adm-people auto-adm-list');
    for (const x of list) {
      const li = el('li', 'auto-adm-row');
      const info = el('div', 'auto-adm-info');
      info.append(el('strong', null, x.name), el('code', 'auto-adm-url', x.url));
      const st = x.ok === true ? t('auAdmOk', x.workflows ?? 0) : x.ok === false ? errText(new Error('automation_' + x.error)) : t('auAdmChecking');
      info.append(el('span', 'adm-state ' + (x.ok === true ? 'ok' : x.ok === false ? 'warn' : ''), st));
      info.append(el('span', 'hint', `${t('auAdmTag')}: ${x.tag || '—'} · ${t('auAdmKey')}: ${x.hint}`));
      const acts = el('div', 'adm-actions');
      const test = action(t('auAdmTest'), async () => {
        test.disabled = true;
        try { const j = await post('/api/automations/test', { id: x.id }); toast(j.instance.ok ? t('auAdmOk', j.instance.workflows ?? 0) : errText(new Error('automation_' + j.instance.error)), !j.instance.ok); show('automations', true); }
        catch (err) { test.disabled = false; toast(errText(err), true); }
      }, '');
      const edit = action(t('auAdmEdit'), () => { autoEdit = x.id; show('automations', true); }, '');
      let armed = false;
      const rm = action(t('auAdmRemove'), async () => {
        if (!armed) { armed = true; rm.textContent = t('auAdmRemoveSure'); setTimeout(() => { armed = false; rm.textContent = t('auAdmRemove'); }, 4000); return; }
        rm.disabled = true;
        try { await post('/api/automations/delete', { id: x.id }); toast(t('auAdmRemoved', x.name)); if (typeof refresh === 'function') refresh(); show('automations', true); }
        catch (err) { rm.disabled = false; toast(errText(err), true); }
      }, 'danger');
      acts.append(test, edit, rm);
      li.append(info, acts);
      if (autoEdit === x.id) li.append(autoForm(x));
      ul.append(li);
    }
    if (!list.length) ul.append(el('li', 'hint', t('auAdmNone')));
    out.push(ul);
    if (autoEdit === 'new' || !list.length) out.push(autoForm(null));
    else if (!autoEdit) out.push(row(action(t('auAdmNew'), () => { autoEdit = 'new'; show('automations', true); })));
    return out;
  }
  function autoForm(x) {
    const f = el('form', 'auto-adm-form');
    const field = (label, name, type, value, ph, help) => {
      const w = el('label', 'ctx-field');
      w.append(el('span', null, label));
      const i = el('input'); i.name = name; i.type = type; i.value = value || ''; if (ph) i.placeholder = ph;
      i.autocomplete = 'off'; i.spellcheck = false;
      w.append(i);
      if (help) w.append(el('span', 'hint', help));
      return w;
    };
    const name = field(t('auAdmName'), 'name', 'text', x?.name, t('auAdmNamePh'));
    const url = field(t('auAdmUrl'), 'url', 'url', x?.url, 'http://192.168.1.10:5678');
    const key = field(t('auAdmKey'), 'key', 'password', '', '', x ? t('auAdmKeyKeep', x.hint) : null);
    const tag = field(t('auAdmTag'), 'tag', 'text', x ? x.tag : 'orca', 'orca', t('auAdmTagHint'));
    name.querySelector('input').required = true; name.querySelector('input').maxLength = 60;
    url.querySelector('input').required = true;
    if (!x) key.querySelector('input').required = true;
    const save = el('button', 'btn primary', x ? t('auAdmSave') : t('auAdmAdd')); save.type = 'submit';
    const acts = el('div', 'adm-actions');
    if (x || autoEdit === 'new') acts.append(action(t('auAdmCancel'), () => { autoEdit = null; show('automations', true); }, ''));
    acts.append(save);
    f.append(name, url, key, tag, acts);
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const fd = new FormData(f);
      save.disabled = true;
      try {
        const j = await post('/api/automations', { id: x?.id, name: fd.get('name'), url: fd.get('url'), key: fd.get('key') || undefined, tag: fd.get('tag') });
        autoEdit = null;
        const i = j.instance;
        toast(i.ok ? t('auAdmOk', i.workflows ?? 0) : t('auAdmSaved', i.name) + ' · ' + errText(new Error('automation_' + i.error)), !i.ok, 6000);
        if (typeof refresh === 'function') refresh();
        show('automations', true);
      } catch (err) { save.disabled = false; toast(errText(err), true); }
    });
    return f;
  }
  // Overview: one card per area with its count; a tap opens the section.
  function overviewView() {
    const c = data.counts || {};
    const cards = [
      ['agents', c.profiles], ['accounts', c.accounts], ['tools', c.tools], ['skills', c.skills],
      ['knowledge', c.docs], ['templates', null], ['routines', c.routines], ['automations', c.automations], ['people', data.access?.people?.length],
    ].filter(([s]) => has(s));
    const grid = el('div', 'adm-cards');
    for (const [s, n] of cards) {
      const b = el('button', 'adm-card');
      b.type = 'button';
      b.innerHTML = `<svg class="ic" aria-hidden="true"><use href="#${ICON[s]}"/></svg>`;
      b.append(el('span', 'adm-card-n', n == null ? '' : String(n)), el('span', 'adm-card-t', t('adm_' + s)), el('span', 'adm-card-d', t('admD_' + s)));
      b.addEventListener('click', () => show(s));
      grid.append(b);
    }
    return [p('hint', t('admOverviewIntro')), grid];
  }
  function link(label, href, cls = 'primary') { const a = el('a', 'btn ' + cls, label); a.href = href; return a; }

  async function open(want) {
    if (typeof want !== 'string') want = null;
    draft = null; dirty = false; cur = null;
    dialog.showModal();
    btn.setAttribute('aria-expanded', 'true');
    await load();
    if (!data) { dialog.close(); return; }
    renderNav();
    // A requested section opens directly; otherwise phones start on the list, wider screens on Overview.
    if (want && has(want)) show(want);
    else if (matchMedia('(min-width: 700px)').matches) show('overview');
    else { dialog.classList.remove('in-section'); body.replaceChildren(); }
  }
  function close() { if (dialog.open) dialog.close(); }
  function requestClose() {
    if (hasUnsaved() && !confirmLeave()) return false;
    discardDraft();
    close();
    return true;
  }
  dialog.addEventListener('close', () => { unmount(); btn.setAttribute('aria-expanded', 'false'); });
  dialog.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    e.preventDefault(); e.stopImmediatePropagation(); requestClose();
  }, true);
  dialog.addEventListener('cancel', e => { e.preventDefault(); requestClose(); });
  dialog.addEventListener('click', e => { if (e.target === dialog) requestClose(); });
  btn.addEventListener('click', open);
  $('#adm-close').addEventListener('click', requestClose);
  $('#adm-back').addEventListener('click', () => {
    if (hasUnsaved()) {
      if (!confirmLeave()) return;
      discardDraft();
    }
    unmount(); cur = null; renderNav(); dialog.classList.remove('in-section');
  });
  // Only admins see the gear (the server checks every call anyway).
  const sync = () => { btn.hidden = !access.admin; };
  sync();
  setInterval(sync, 3000);
  // open('accounts') jumps straight to a section (also when Admin is already open).
  window.OrcaAdmin = { open: want => (dialog.open && data && has(want) ? show(want) : open(want)), close: requestClose };
})();
