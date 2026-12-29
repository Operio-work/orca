'use strict';

// ORCA — Routines tab. Lists the routine packs in ~/.config/operio-orca/routines, lets you
// turn each on or off, change its schedule, run it now, and approve or reject the drafts the
// draft-approval routines leave behind. Approving only marks the draft approved: ORCA
// never sends anything anywhere. Uses app.js's globals (T, t, lang, call, post, toast, errText).

(() => {
  Object.assign(T.en, {
    routines: 'Routines', rtReload: 'Reload',
    rtIntro: 'Routines start an agent on a schedule with a fixed task. Drafts wait here for your approval; nothing is ever sent for you. Packs live in {0}.',
    rtNone: 'No routine packs yet. Add a folder with a routine.json to {0}, then Reload.',
    rtOn: 'On', rtOff: 'Off', rtRunNow: 'Run now', rtSave: 'Save', rtReset: 'Use pack schedule',
    rtNext: 'Next', rtNever: 'not scheduled', rtSchedule: 'Schedule', rtWhen: 'Runs',
    rtFreq: 'How often', rtFreq_daily: 'Every day', rtFreq_weekdays: 'Weekdays (Mon–Fri)', rtFreq_monsat: 'Mon–Sat', rtFreq_weekly: 'One day a week', rtFreq_hourly: 'Every hour', rtFreq_custom: 'Custom (see Advanced)',
    rtDay: 'Day', rtTime: 'Time', rtMinute: 'Minute past the hour', rtAtMinute: 'at :{0}', rtAdvanced: 'Advanced', rtCron: 'Cron line: minute hour day month weekday', rtCustomHint: 'This schedule is more detailed than the picker. Edit the cron line, or pick a simpler schedule above.', rtAgent: 'Agent', rtFolder: 'Folder',
    rtDraftGate: 'Draft — you approve', rtNoGate: 'Report — no approval',
    rtPrompt: 'Prompt', rtStarted: '{0} started — watch it on the map', rtSaved: 'Schedule saved', rtEnabled: '{0} on', rtDisabled: '{0} off',
    rtRuns: 'Recent runs', rtNoRuns: 'No runs yet.', rtOpen: 'Open', rtApprove: 'Approve', rtReject: 'Reject', rtApproved: 'Draft approved', rtRejected: 'Draft rejected',
    rtInvalid: 'Packs with problems', rtEmptyDraft: 'The agent hasn’t written this file yet.',
    rtS_started: 'running', rtS_ready: 'needs approval', rtS_approved: 'approved', rtS_rejected: 'rejected', rtS_done: 'report ready', rtS_failed: 'failed',
    rtManual: 'manual', rtScheduled: 'scheduled',
    rtOnDemand: 'On demand', rtOnDemandHint: 'Runs only when you press Run now.', e_on_demand: 'This routine runs on demand; it has no schedule.',
    rtCustomSched: 'Custom schedule',
    rtIntroShort: 'Routines give an agent a fixed task on a schedule. Drafts wait at the top until you approve them; nothing is ever sent for you.',
    rtNeedsYou: 'Needs you', rtDismiss: 'Dismiss', rtFailedHint: 'This run could not start. Open the routine to run it again, or dismiss it.',
    rtFilter: 'Filter routines', rtF_all: 'All', rtF_on: 'On', rtF_off: 'Off', rtSearch: 'Search routines', rtNoMatch: 'No routine matches.',
    rtTurnOn: 'Turn on', rtTurnOff: 'Turn off', rtHide: 'Hide',
    rtArchive: 'Archive', rtDelete: 'Delete', rtDeleteSure: 'Click again to delete', rtArchivedOne: 'Run archived', rtDeletedOne: 'Run deleted',
    rtArchiveAll: 'Archive finished', rtArchivedN: '{0} runs archived', rtArchiveFinished: 'Archive {0} finished runs',
    rtDeleteRoutine: 'Delete routine', rtDeletedRoutine: '{0} moved to the archive',
    rtRetention: 'Finished runs are archived after {0} days and removed after {1}; the log keeps {2} months.', rtArchivedCount: '{0} archived.',
    rtOwnDir: 'Your own routines live in {0}.',
    e_run_not_finished: 'This run is still open.',
  });
  Object.assign(T.es, {
    routines: 'Rutinas', rtReload: 'Recargar',
    rtIntro: 'Las rutinas inician un agente con una tarea fija según un horario. Los borradores esperan aquí tu aprobación; nunca se envía nada por ti. Los paquetes están en {0}.',
    rtNone: 'Aún no hay paquetes de rutinas. Agrega una carpeta con un routine.json en {0} y pulsa Recargar.',
    rtOn: 'Activa', rtOff: 'Apagada', rtRunNow: 'Ejecutar ahora', rtSave: 'Guardar', rtReset: 'Usar horario del paquete',
    rtNext: 'Próxima', rtNever: 'sin programar', rtSchedule: 'Horario', rtWhen: 'Se ejecuta',
    rtFreq: 'Frecuencia', rtFreq_daily: 'Todos los días', rtFreq_weekdays: 'Entre semana (lun–vie)', rtFreq_monsat: 'Lun–Sáb', rtFreq_weekly: 'Un día a la semana', rtFreq_hourly: 'Cada hora', rtFreq_custom: 'Personalizado (ver Avanzado)',
    rtDay: 'Día', rtTime: 'Hora', rtMinute: 'Minuto de cada hora', rtAtMinute: 'al minuto {0}', rtAdvanced: 'Avanzado', rtCron: 'Línea cron: minuto hora día mes día-de-semana', rtCustomHint: 'Este horario es más detallado que el selector. Edita la línea cron o elige un horario más simple arriba.', rtAgent: 'Agente', rtFolder: 'Carpeta',
    rtDraftGate: 'Borrador — tú apruebas', rtNoGate: 'Reporte — sin aprobación',
    rtPrompt: 'Instrucción', rtStarted: '{0} inició — síguelo en el mapa', rtSaved: 'Horario guardado', rtEnabled: '{0} activa', rtDisabled: '{0} apagada',
    rtRuns: 'Ejecuciones recientes', rtNoRuns: 'Aún no hay ejecuciones.', rtOpen: 'Abrir', rtApprove: 'Aprobar', rtReject: 'Rechazar', rtApproved: 'Borrador aprobado', rtRejected: 'Borrador rechazado',
    rtInvalid: 'Paquetes con problemas', rtEmptyDraft: 'El agente aún no escribe este archivo.',
    rtS_started: 'en curso', rtS_ready: 'por aprobar', rtS_approved: 'aprobado', rtS_rejected: 'rechazado', rtS_done: 'reporte listo', rtS_failed: 'falló',
    rtManual: 'manual', rtScheduled: 'programada',
    rtOnDemand: 'Bajo pedido', rtOnDemandHint: 'Solo corre cuando pulsas Ejecutar ahora.', e_on_demand: 'Esta rutina es bajo pedido; no tiene horario.',
    rtCustomSched: 'Horario personalizado',
    rtIntroShort: 'Las rutinas le dan a un agente una tarea fija según un horario. Los borradores esperan arriba hasta que los apruebes; nunca se envía nada por ti.',
    rtNeedsYou: 'Te necesita', rtDismiss: 'Descartar', rtFailedHint: 'Esta ejecución no pudo arrancar. Abre la rutina para correrla otra vez, o descártala.',
    rtFilter: 'Filtrar rutinas', rtF_all: 'Todas', rtF_on: 'Activas', rtF_off: 'Apagadas', rtSearch: 'Buscar rutinas', rtNoMatch: 'Ninguna rutina coincide.',
    rtTurnOn: 'Activar', rtTurnOff: 'Apagar', rtHide: 'Ocultar',
    rtArchive: 'Archivar', rtDelete: 'Borrar', rtDeleteSure: 'Clic otra vez para borrar', rtArchivedOne: 'Ejecución archivada', rtDeletedOne: 'Ejecución borrada',
    rtArchiveAll: 'Archivar terminadas', rtArchivedN: '{0} ejecuciones archivadas', rtArchiveFinished: 'Archivar {0} ejecuciones terminadas',
    rtDeleteRoutine: 'Borrar rutina', rtDeletedRoutine: '{0} se movió al archivo',
    rtRetention: 'Las ejecuciones terminadas se archivan a los {0} días y se borran a los {1}; el registro guarda {2} meses.', rtArchivedCount: '{0} archivadas.',
    rtOwnDir: 'Tus propias rutinas están en {0}.',
    e_run_not_finished: 'Esta ejecución sigue abierta.',
  });

  const view = $('#routines-view');
  const body = $('#rt-body');
  let data = null;
  const openDraft = new Set(); // run ids whose text is shown
  const draftText = new Map();

  const mk = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const btn = (label, cls, onClick) => { const b = mk('button', cls || 'chip small', label); b.type = 'button'; b.addEventListener('click', onClick); return b; };
  const when = ms => (ms ? new Date(ms).toLocaleString(window.orcaLocale(lang), { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : t('rtNever'));
  const loc = v => (v && (v[lang] || v.en)) || '';

  function labelStatic() {
    document.querySelectorAll('#routines-btn [data-i18n], #routines-view [data-i18n]').forEach(n => { n.textContent = t(n.dataset.i18n); });
    document.querySelectorAll('#routines-view [data-i18n-title]').forEach(n => { n.title = t(n.dataset.i18nTitle); n.setAttribute('aria-label', n.title); });
  }

  async function load() {
    try { data = await call('/api/routines'); }
    catch (e) { toast(errText(e), true); return; }
    render();
  }

  async function act(fn, okMsg) {
    try { const r = await fn(); if (okMsg) toast(typeof okMsg === 'function' ? okMsg(r) : okMsg); }
    catch (e) { toast(errText(e), true); }
    await load();
  }

  // ── Schedule picker: plain choices on top, the cron line underneath ("Advanced").
  // Unsaved choices survive the 10 s refresh in `pending` (routine id -> picker value).
  const Cron = window.OperioOrcaCron;
  const pending = new Map();
  const pendingCron = new Map();
  const pad2 = n => String(n).padStart(2, '0');
  const labelled = (text, control) => { const l = mk('label', 'rt-field'); l.append(mk('span', 'rt-field-l', text), control); return l; };
  const select = (opts, value) => {
    const s = mk('select');
    for (const [v, label] of opts) s.append(new Option(label, String(v), false, String(v) === String(value)));
    return s;
  };
  const saveSchedule = (r, schedule) => act(() => post(`/api/routines/${enc(r.id)}/schedule`, { schedule }), () => {
    pending.delete(r.id); pendingCron.delete(r.id); return t('rtSaved');
  });

  function schedulePicker(r) {
    const wrap = mk('div', 'rt-sched');
    const parsed = Cron.fromCron(r.schedule);
    const v = pending.get(r.id) || (parsed ? { hour: 9, day: 1, ...parsed } : { freq: 'custom', hour: 9, minute: 0, day: 1 });
    const row = mk('div', 'rt-row rt-pick');
    const freq = select([...Cron.FREQS, 'custom'].map(f => [f, t('rtFreq_' + f)]), v.freq);
    freq.querySelector('option[value="custom"]').disabled = v.freq !== 'custom';
    const day = select([1, 2, 3, 4, 5, 6, 0].map(d => [d, Cron.DAY_NAMES[lang === 'es' ? 'es' : 'en'][d]]), v.day);
    const time = mk('input'); time.type = 'time'; time.step = 60; time.value = `${pad2(v.hour ?? 9)}:${pad2(v.minute ?? 0)}`;
    const mins = []; for (let m = 0; m < 60; m += 5) mins.push(m);
    if (!mins.includes(v.minute)) mins.push(v.minute), mins.sort((a, b) => a - b);
    const minute = select(mins.map(m => [m, t('rtAtMinute', pad2(m))]), v.minute ?? 0);
    const fDay = labelled(t('rtDay'), day), fTime = labelled(t('rtTime'), time), fMin = labelled(t('rtMinute'), minute);
    const current = () => {
      const [h, m] = (time.value || '09:00').split(':').map(Number);
      return freq.value === 'hourly' ? { freq: 'hourly', minute: Number(minute.value), hour: h, day: Number(day.value) }
        : { freq: freq.value, hour: h, minute: m, day: Number(day.value) };
    };
    const preview = mk('span', 'rt-preview');
    const save = btn(t('rtSave'), 'chip small primary', () => { let line; try { line = Cron.toCron(current()); } catch { return; } saveSchedule(r, line); });
    const sync = () => {
      const f = freq.value;
      fDay.hidden = f !== 'weekly'; fTime.hidden = f === 'hourly' || f === 'custom'; fMin.hidden = f !== 'hourly';
      let line = null; try { if (f !== 'custom') line = Cron.toCron(current()); } catch { /* incomplete time */ }
      save.hidden = !line || line === r.schedule;
      preview.textContent = line && line !== r.schedule ? Cron.summary(line, lang) : '';
    };
    const changed = () => { if (freq.value !== 'custom') pending.set(r.id, current()); sync(); };
    for (const x of [freq, day, time, minute]) x.addEventListener('change', changed);
    time.addEventListener('input', changed);
    freq.setAttribute('aria-label', t('rtFreq'));
    row.append(labelled(t('rtFreq'), freq), fDay, fTime, fMin, preview, save);
    if (r.schedule !== r.packSchedule) row.append(btn(t('rtReset'), 'chip small', () => saveSchedule(r, '')));
    sync();

    const adv = mk('details', 'rt-adv');
    adv.open = !parsed;
    adv.append(mk('summary', null, t('rtAdvanced')));
    if (!parsed) adv.append(mk('p', 'rt-hint', t('rtCustomHint')));
    const advRow = mk('div', 'rt-row');
    const input = mk('input');
    input.value = pendingCron.has(r.id) ? pendingCron.get(r.id) : r.schedule; input.spellcheck = false; input.autocomplete = 'off';
    input.setAttribute('aria-label', t('rtCron')); input.placeholder = t('rtCron');
    input.addEventListener('input', () => { if (input.value === r.schedule) pendingCron.delete(r.id); else pendingCron.set(r.id, input.value); });
    advRow.append(input, btn(t('rtSave'), 'chip small', () => saveSchedule(r, input.value)));
    adv.append(advRow);
    wrap.append(row, adv);
    return wrap;
  }

  // ── Layout: drafts and failures that need you on top, then one short row per routine.
  // A row opens (one at a time) to show its schedule, its runs and, under Advanced, the
  // technical bits. Filters and search narrow the rows.
  let openId = null;
  let filter = 'all';
  let query = '';
  const armed = new Map(); // key -> timer: a second click within 4 s confirms a delete
  const arm = (key, b, label, confirmLabel, fn) => {
    if (armed.has(key)) { clearTimeout(armed.get(key)); armed.delete(key); fn(); return; }
    b.textContent = confirmLabel; b.classList.add('danger');
    armed.set(key, setTimeout(() => { armed.delete(key); b.textContent = label; b.classList.remove('danger'); }, 4000));
  };
  const nameOf = id => { const r = (data.routines || []).find(x => x.id === id); return r ? loc(r.name) : id; };
  const decide = (run, action) => act(() => post(`/api/routines/runs/${enc(run.run)}/decide`, { action }),
    res => (res && res.told ? t(action === 'approve' ? 'rtApprovedTold' : 'rtRejectedTold', res.told) : t(action === 'approve' ? 'rtApproved' : 'rtRejected')));

  async function toggleText(run, host) {
    if (openDraft.has(run.run)) { openDraft.delete(run.run); render(); return; }
    openDraft.add(run.run);
    if (!draftText.has(run.run)) {
      host?.append(mk('p', 'rt-hint', '…'));
      try { draftText.set(run.run, (await call(`/api/routines/runs/${enc(run.run)}`)).text); } catch (e) { toast(errText(e), true); }
    }
    render();
  }

  // A run that needs you: a draft to approve (text shown), or a failure to look at.
  function needRow(run) {
    const c = mk('article', 'rt-need ' + run.state);
    const top = mk('div', 'rt-top');
    const ht = mk('div', 'rt-need-h');
    ht.append(mk('h3', 'rt-name', nameOf(run.id)), mk('span', 'rt-sub', `${t('rtS_' + run.state)} · ${when(run.at)}${run.to ? ' · → ' + run.to : ''}`));
    top.append(ht);
    if (run.state === 'ready') {
      top.append(btn(t('rtReject'), 'chip small', () => decide(run, 'reject')), btn(t('rtApprove'), 'chip small primary', () => decide(run, 'approve')));
    } else {
      top.append(btn(t('rtDismiss'), 'chip small', () => act(() => post(`/api/routines/runs/${enc(run.run)}/archive`), t('rtArchivedOne'))));
    }
    c.append(top);
    if (run.state === 'ready') {
      if (!draftText.has(run.run) && !openDraft.has(run.run)) { openDraft.add(run.run); call(`/api/routines/runs/${enc(run.run)}`).then(x => { draftText.set(run.run, x.text); render(); }).catch(() => {}); }
      c.append(mk('pre', 'rt-text', draftText.has(run.run) ? (draftText.get(run.run) || t('rtEmptyDraft')) : '…'));
    } else c.append(mk('p', 'rt-hint', t('rtFailedHint')));
    return c;
  }

  function lastText(r) {
    if (!r.last) return t('rtNoRuns');
    return `${t('rtS_' + r.last.state)} · ${t('jobAgo', ago(r.last.at))}`;
  }
  function scheduleText(r) {
    if (!r.packSchedule) return t('rtOnDemand');
    const words = Cron.fromCron(r.schedule) ? Cron.summary(r.schedule, lang) : t('rtCustomSched');
    if (!r.enabled) return `${words} · ${t('rtOff')}`;
    return `${words} · ${t('rtNext')} ${r.nextAt ? Cron.shortWhen(r.nextAt, lang) : t('rtNever')}`;
  }

  function row(r) {
    const open = openId === r.id;
    const dot = r.last ? r.last.state : 'none';
    const c = mk('article', `rt-item${open ? ' open' : ''}${r.enabled ? ' on' : ''}${!r.packSchedule ? ' demand' : ''}`);
    const head = mk('div', 'rt-item-head');
    const main = mk('button', 'rt-item-main'); main.type = 'button';
    main.setAttribute('aria-expanded', String(open));
    const txt = mk('span', 'rt-item-txt');
    txt.append(mk('span', 'rt-name', loc(r.name)), mk('span', 'rt-sub', scheduleText(r)));
    const last = mk('span', 'rt-last ' + dot);
    last.append(mk('span', 'rt-dot'), mk('span', null, lastText(r)));
    main.append(mk('span', 'rt-chev'), txt, last);
    main.addEventListener('click', () => { openId = open ? null : r.id; render(); });
    head.append(main);
    if (r.packSchedule) {
      const sw = mk('button', 'rt-switch'); sw.type = 'button';
      sw.setAttribute('role', 'switch'); sw.setAttribute('aria-checked', String(r.enabled));
      sw.setAttribute('aria-label', `${loc(r.name)}: ${t(r.enabled ? 'rtOn' : 'rtOff')}`);
      sw.title = t(r.enabled ? 'rtTurnOff' : 'rtTurnOn');
      sw.addEventListener('click', () => act(() => post(`/api/routines/${enc(r.id)}/enable`, { enabled: !r.enabled }), t(r.enabled ? 'rtDisabled' : 'rtEnabled', loc(r.name))));
      head.append(sw);
    } else head.append(mk('span', 'rt-tag', t('rtOnDemand')));
    c.append(head);
    if (open) c.append(detail(r));
    return c;
  }

  function detail(r) {
    const d = mk('div', 'rt-detail');
    if (loc(r.problem)) d.append(mk('p', 'rt-problem', loc(r.problem)));
    const acts = mk('div', 'rt-row');
    acts.append(btn(t('rtRunNow'), 'chip small primary', () => act(() => post(`/api/routines/${enc(r.id)}/run`), () => t('rtStarted', loc(r.name)))));
    if (r.own) {
      const del = btn(t('rtDeleteRoutine'), 'chip small');
      del.addEventListener('click', () => arm('rt:' + r.id, del, t('rtDeleteRoutine'), t('rtDeleteSure'), () => act(() => post(`/api/routines/${enc(r.id)}/delete`), () => { openId = null; return t('rtDeletedRoutine', loc(r.name)); })));
      acts.append(del);
    }
    d.append(acts);

    let adv;
    if (r.packSchedule) {
      d.append(mk('h4', 'rt-h4', t('rtSchedule')));
      const sp = schedulePicker(r);
      d.append(sp);
      adv = sp.querySelector('.rt-adv');
    } else {
      d.append(mk('p', 'rt-hint', t('rtOnDemandHint')));
      adv = mk('details', 'rt-adv'); adv.append(mk('summary', null, t('rtAdvanced'))); d.append(adv);
    }

    // This routine's runs, newest first.
    const runs = data.runs.filter(x => x.id === r.id).slice(0, 10);
    const rh = mk('div', 'rt-runs-h');
    rh.append(mk('h4', 'rt-h4', t('rtRuns')));
    if (runs.some(x => x.clearable)) rh.append(btn(t('rtArchiveAll'), 'chip small', () => act(() => post('/api/routines/clean', { id: r.id }), res => t('rtArchivedN', res.archived))));
    d.append(rh);
    if (!runs.length) d.append(mk('p', 'rt-empty', t('rtNoRuns')));
    else {
      const ul = mk('ul', 'rt-runs');
      for (const run of runs) ul.append(runLine(run));
      d.append(ul);
    }

    // Advanced: who runs it, where, the gate, the prompt, file paths.
    const meta = mk('div', 'rt-meta');
    const item = (k, v) => { const s2 = mk('span'); s2.append(mk('b', null, k + ' '), document.createTextNode(v)); return s2; };
    meta.append(...(r.to ? [item(t('rtTo'), '→ ' + r.to)] : [item(t('rtAgent'), r.agent), item(t('rtFolder'), r.cwd)]), mk('span', null, t(r.approval === 'draft' ? 'rtDraftGate' : 'rtNoGate')), item('id', r.id));
    const pr = mk('details', 'rt-prompt');
    pr.append(mk('summary', null, t('rtPrompt')), mk('pre', null, r.prompt));
    adv.append(meta, pr);
    return d;
  }

  function runLine(run) {
    const li = mk('li', 'rt-run ' + run.state);
    const top = mk('div', 'rt-run-top');
    top.append(mk('span', 'rt-dot'), mk('span', 'rt-run-st', t('rtS_' + run.state)), mk('span', 'rt-run-at', `${when(run.at)} · ${t(run.trigger === 'manual' ? 'rtManual' : 'rtScheduled')}`));
    const tools = mk('span', 'rt-run-tools');
    if (['ready', 'approved', 'rejected', 'done'].includes(run.state)) tools.append(btn(t(openDraft.has(run.run) ? 'rtHide' : 'rtOpen'), 'chip small', () => toggleText(run)));
    if (run.state === 'ready') tools.append(btn(t('rtReject'), 'chip small', () => decide(run, 'reject')), btn(t('rtApprove'), 'chip small primary', () => decide(run, 'approve')));
    if (run.clearable) {
      tools.append(btn(t('rtArchive'), 'chip small', () => act(() => post(`/api/routines/runs/${enc(run.run)}/archive`), t('rtArchivedOne'))));
      const del = btn(t('rtDelete'), 'chip small');
      del.addEventListener('click', () => arm('run:' + run.run, del, t('rtDelete'), t('rtDeleteSure'), () => act(() => post(`/api/routines/runs/${enc(run.run)}/delete`), t('rtDeletedOne'))));
      tools.append(del);
    }
    top.append(tools);
    li.append(top);
    if (openDraft.has(run.run)) li.append(mk('pre', 'rt-text', draftText.has(run.run) ? (draftText.get(run.run) || t('rtEmptyDraft')) : '…'), mk('code', 'rt-path', run.output));
    return li;
  }

  function toolbar() {
    const bar = mk('div', 'rt-toolbar');
    const seg = mk('div', 'rt-seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', t('rtFilter'));
    const counts = { all: data.routines.length, on: data.routines.filter(r => r.enabled).length, off: data.routines.filter(r => r.packSchedule && !r.enabled).length };
    for (const f of ['all', 'on', 'off']) {
      const b = btn(`${t('rtF_' + f)} ${counts[f]}`, 'rt-seg-b', () => { filter = f; render(); });
      b.setAttribute('aria-pressed', String(filter === f));
      seg.append(b);
    }
    const q = mk('input', 'rt-search'); q.type = 'search'; q.placeholder = t('rtSearch'); q.value = query; q.setAttribute('aria-label', t('rtSearch'));
    q.addEventListener('input', () => { query = q.value; const pos = q.selectionStart; render(); const nq = body.querySelector('.rt-search'); nq?.focus(); nq?.setSelectionRange(pos, pos); });
    bar.append(seg, q);
    return bar;
  }

  function render() {
    if (!data || (view.hidden && !mounted)) return;
    const out = [mk('p', 'rt-intro', t('rtIntroShort'))];
    // Needs you: drafts waiting, then failures not yet dismissed.
    const latest = new Map(data.routines.map(r => [r.id, r.last]));
    const need = data.runs.filter(x => x.state === 'ready').concat(data.runs.filter(x => x.state === 'failed' && latest.get(x.id)?.at === x.at));
    if (need.length) {
      const sec = mk('section', 'rt-sec rt-needs');
      sec.append(mk('h2', 'rt-h', `${t('rtNeedsYou')} · ${need.length}`), ...need.map(needRow));
      out.push(sec);
    }
    if (!data.routines.length) out.push(mk('p', 'rt-empty', t('rtNone', data.dir)));
    else {
      out.push(toolbar());
      const ql = query.trim().toLowerCase();
      const shown = data.routines.filter(r => (filter === 'all' || (filter === 'on' ? r.enabled : r.packSchedule && !r.enabled))
        && (!ql || `${loc(r.name)} ${r.name.en} ${r.id} ${loc(r.problem)}`.toLowerCase().includes(ql)));
      const list = mk('section', 'rt-sec rt-list');
      list.append(...shown.map(row));
      if (!shown.length) list.append(mk('p', 'rt-empty', t('rtNoMatch')));
      out.push(list);
    }
    if (data.invalid.length) {
      out.push(mk('h2', 'rt-h', t('rtInvalid')));
      for (const bad of data.invalid) {
        const c = mk('article', 'rt-card');
        c.append(mk('h3', 'rt-name', bad.id));
        for (const e of bad.errors) c.append(mk('p', 'rt-bad', e));
        out.push(c);
      }
    }
    // Clean-up footer.
    const foot = mk('footer', 'rt-foot');
    const ret = data.retention || { archiveDays: 30, deleteDays: 180, logMonths: 6 };
    foot.append(mk('p', 'rt-hint', t('rtRetention', ret.archiveDays, ret.deleteDays, ret.logMonths) + (data.archived ? ' ' + t('rtArchivedCount', data.archived) : '')));
    if (data.finished) foot.append(btn(t('rtArchiveFinished', data.finished), 'chip small', () => act(() => post('/api/routines/clean', {}), res => t('rtArchivedN', res.archived))));
    foot.append(mk('p', 'rt-hint rt-dir', t('rtOwnDir', data.dir)));
    out.push(foot);
    body.replaceChildren(...out);
  }

  let timer = null, mounted = false;
  const tick = () => { clearInterval(timer); timer = setInterval(() => { if ((!view.hidden || mounted) && !body.contains(document.activeElement)) load(); }, 10000); };
  // Admin shows the same list in its Routines section.
  window.OrcaRoutines = {
    open: () => open(),
    mount(host) { host.append(body); mounted = true; load(); tick(); },
    unmount() { if (!mounted) return; view.append(body); mounted = false; if (view.hidden) { clearInterval(timer); timer = null; } },
    isDirty: () => pending.size > 0 || pendingCron.size > 0,
    discard() { pending.clear(); pendingCron.clear(); },
  };
  function open() {
    view.hidden = false;
    labelStatic();
    load();
    tick();
    $('#rt-back').focus();
  }
  function close() { view.hidden = true; clearInterval(timer); timer = null; $('#routines-btn').focus(); }

  $('#routines-btn').addEventListener('click', open);
  $('#rt-back').addEventListener('click', close);
  $('#rt-reload').addEventListener('click', load);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !view.hidden) { e.stopPropagation(); close(); } }, true);
  document.addEventListener('operio-orca:lang', () => { labelStatic(); render(); });
  labelStatic();
  if (location.hash === '#routines') open();
})();
