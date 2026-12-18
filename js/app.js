/*
 * Prozess-Detox – Start der App, Router und Ereignisse.
 *
 * Aufbau:
 *  - data.js      Daten, Beispieldaten, Berechnungen, Speichern
 *  - ui.js        wiederverwendbare Bausteine (Avatar, Chips, Kommentare …)
 *  - auth.js      Login-Bildschirm (Demo)
 *  - views/*.js   eine Datei pro Bereich
 *  - actions.js   Klicks und Formulare
 *  - assistant.js KI-Assistent
 *  - app.js       (diese Datei) Router: Adresse nach dem "#" → passende Seite
 */
(function () {
  'use strict';

  const PD = window.PD;
  const $ = (sel) => document.querySelector(sel);

  // ---------- Zentraler Zustand ----------
  const app = {
    state: PD.load(),
    ui: { filters: { q: '', dept: '', status: '', sort: 'neu' }, selectedStep: null, draft: null },
    // Prozesse im gewählten Fachbereich (oben in der Leiste; leer = alle)
    inDept: (list) => (app.state.myDept ? list.filter((p) => p.department === app.state.myDept) : list),
    // Anonyme Aktivität festhalten (Feed „Aktivität im Team“)
    log(type, processId) {
      app.state.activity.unshift({ id: PD.uid(), type, processId, mine: true, animal: (PD.auth.current() || {}).animal, createdAt: new Date().toISOString() });
      app.state.activity.length = Math.min(app.state.activity.length, 60);
    },
    find: (id) => app.state.processes.find((p) => p.id === id),
    isLead: () => app.state.role === 'verantwortliche',
    save() {
      if (!PD.save(app.state)) PD.ui.toast('Speichern nicht möglich – ist der Browser-Speicher voll oder gesperrt?', 'triangle-alert');
    },
    commit() { app.save(); app.render(); },
    render,
    resetData() {
      app.state = PD.reset();
      ensureShape();
      app.ui = { filters: { q: '', dept: '', status: '', sort: 'neu' }, selectedStep: null, draft: null };
      fillDeptSelect();
      app.save();
      if (location.hash && location.hash !== '#/') location.hash = '#/'; else render();
    },
    logout() {
      PD.auth.logout();
      history.replaceState(null, '', '#/');
      boot();
    },
  };
  PD.app = app;

  // Ältere gespeicherte Stände um neue Felder ergänzen
  function ensureShape() {
    const m = app.state.mine = app.state.mine || {};
    m.votes = m.votes || {};
    m.marks = m.marks || {};
    m.reactions = m.reactions || {};
    m.reports = m.reports || [];
    m.comments = m.comments || [];
    m.proposals = m.proposals || [];
    // früher: true = Zustimmung → jetzt 'up' / 'down'
    Object.keys(m.votes).forEach((k) => { if (m.votes[k] === true && k.startsWith('p:')) m.votes[k] = 'up'; });
    app.state.activity = app.state.activity || [];
    if (app.state.myDept === undefined) app.state.myDept = '';
  }
  ensureShape();

  // ---------- Router ----------
  const route = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);

  function pick(mod, id, sub, subId) {
    const V = PD.views;
    switch (mod) {
      case undefined: return V.overview();
      case 'report': return id === 'neu' ? V.report.form() : id ? V.report.detail(id) : V.report.list();
      case 'mapping': return id ? V.mapping.detail(id) : V.mapping.list();
      case 'lab':
        if (!id) return V.lab.list();
        if (sub === 'neu') return V.lab.editor(id, subId);
        if (sub === 'p') return V.lab.proposal(id, subId);
        return V.lab.detail(id);
      case 'impact': return id ? V.impact.detail(id) : V.impact.list();
      case 'podcasts': return V.podcasts();
      case 'meine': return V.mine();
      default: return PD.ui.notFound();
    }
  }

  function render() {
    const [mod, id, sub, subId] = route();
    const key = mod || 'overview';

    // Navigation markieren (Roadmap-Navigation oben + mobile Leiste)
    document.querySelectorAll('[data-nav]').forEach((a) => {
      const on = a.dataset.nav === key;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    $('#role-select').value = app.state.role;
    $('#dept-select').value = app.state.myDept;
    const n = app.state.mine.reports.filter((rid) => app.find(rid)).length;
    $('#mine-count').textContent = n || '';

    // Entwurf und Auswahl verwerfen, wenn man die jeweilige Seite verlässt
    if (!(mod === 'lab' && sub === 'neu')) app.ui.draft = null;
    if (mod !== 'mapping') app.ui.selectedStep = null;

    const main = $('#app');
    main.innerHTML = pick(mod, id, sub, subId);
    PD.ui.hydrate();
    const h1 = main.querySelector('h1');
    document.title = (mod && h1 ? h1.textContent.trim() + ' · ' : '') + 'Prozess-Detox';
  }

  // ---------- Fachbereichs-Auswahl oben ----------
  function fillDeptSelect() {
    $('#dept-select').innerHTML = `<option value="">Alle Fachbereiche</option>` +
      PD.DEPARTMENTS.map((d) => `<option value="${PD.ui.esc(d)}">${PD.ui.esc(d)}</option>`).join('');
    $('#dept-select').value = app.state.myDept;
  }
  app.setDept = function (d) {
    app.state.myDept = PD.DEPARTMENTS.includes(d) ? d : '';
    app.ui.filters.dept = app.state.myDept;
    app.commit();
  };

  // ---------- Kopfzeile: anonymer Nutzer ----------
  function renderUser() {
    const me = PD.ui.me();
    $('#user-chip').innerHTML = `${PD.ui.avatar(me)}<span>${PD.ui.esc(PD.ui.displayName(me))}<small>anonym angemeldet</small></span>`;
  }

  // ---------- Ereignisse (einmalig registriert) ----------
  function bindEvents() {
    document.addEventListener('click', (e) => {
      if (!PD.auth.current()) return;
      const el = e.target.closest('[data-action]');
      if (el && PD.actions.actions[el.dataset.action]) {
        if (el.tagName !== 'A') e.preventDefault();
        PD.actions.actions[el.dataset.action](el, e);
        return;
      }
      const row = e.target.closest('tr[data-href]');
      if (row && !e.target.closest('a')) location.hash = row.dataset.href;
    });
    document.addEventListener('submit', (e) => {
      const form = e.target.closest('form[data-form]');
      if (!form || !PD.actions.forms[form.dataset.form]) return;
      e.preventDefault();
      PD.actions.forms[form.dataset.form](form, new FormData(form));
    });
    document.addEventListener('input', (e) => PD.actions.onInput(e.target));
    $('#role-select').addEventListener('change', (e) => {
      app.state.role = e.target.value;
      app.commit();
      PD.ui.toast(app.isLead() ? 'Ansicht: Verantwortliche – du kannst jetzt Status pflegen.' : 'Ansicht: Mitarbeitende', 'user-round-cog');
    });
    $('#dept-select').addEventListener('change', (e) => {
      app.setDept(e.target.value);
      PD.ui.toast(app.state.myDept ? `Fachbereich: ${app.state.myDept}` : 'Alle Fachbereiche', 'building-2');
    });
    window.addEventListener('hashchange', () => {
      if (!PD.auth.current()) return;
      render();
      window.scrollTo(0, 0);
      $('#app').focus({ preventScroll: true });
    });
  }

  // ---------- Start ----------
  let assistantMounted = false;
  function enter() {
    $('#login-root').hidden = true;
    $('#shell').hidden = false;
    document.querySelectorAll('[data-logo]').forEach((el) => { el.innerHTML = PD.logo(el.dataset.logo === 'dark'); });
    renderUser();
    fillDeptSelect();
    app.ui.filters.dept = app.state.myDept;
    render();
    if (!assistantMounted) { PD.assistant.mount($('#assistant-root')); assistantMounted = true; }
    $('#assistant-root').hidden = false;
    $('#app').focus({ preventScroll: true });
  }
  function boot() {
    if (PD.auth.current()) return enter();
    $('#shell').hidden = true;
    $('#assistant-root').hidden = true;
    const root = $('#login-root');
    root.hidden = false;
    PD.auth.renderLogin(root, enter);
  }

  bindEvents();
  boot();
})();
