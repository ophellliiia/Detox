/*
 * Prozess-Detox – Aktionen (Klicks) und Formulare.
 * Elemente mit data-action="name" rufen actions[name] auf,
 * Formulare mit data-form="name" rufen forms[name] auf.
 */
(function () {
  'use strict';

  const PD = window.PD;
  const A = () => PD.app;
  const S = () => PD.app.state;

  // ---------- Suchhilfen ----------
  function findStep(stepId) {
    for (const p of S().processes) {
      const s = p.steps.find((x) => x.id === stepId);
      if (s) return { p, s };
    }
    return {};
  }
  function findProposal(vid) {
    for (const p of S().processes) {
      const v = p.proposals.find((x) => x.id === vid);
      if (v) return { p, v };
    }
    return {};
  }
  function ensureImpact(p) {
    if (!p.impact) p.impact = { chosenProposalId: null, owner: p.department, dueDate: '', updates: [] };
    return p.impact;
  }
  function addUpdate(p, text) {
    ensureImpact(p).updates.push({ id: PD.uid(), text, status: p.status, createdAt: new Date().toISOString() });
  }
  // Autor:in eines neuen Beitrags: Name (optional) oder anonym mit Sitzungs-Tier
  function authorFields(name) {
    const author = String(name || '').trim().slice(0, 40) || 'Anonym';
    return author === 'Anonym' ? { author, animal: (PD.auth.current() || {}).animal } : { author };
  }
  const text = (fd, name) => String(fd.get(name) || '').trim();
  function intIn(value, min, max) {
    if (value === '' || value == null) return null;
    const n = Number(value);
    return Number.isInteger(n) && n >= min && n <= max ? n : null;
  }

  // ---------- Fehlermeldungen an Formularfeldern ----------
  function showErrors(form, errors) {
    form.querySelectorAll('.has-error').forEach((f) => f.classList.remove('has-error'));
    form.querySelectorAll('.error-text').forEach((e) => e.remove());
    form.querySelectorAll('[aria-invalid]').forEach((e) => e.removeAttribute('aria-invalid'));
    let first = null;
    Object.entries(errors).forEach(([name, msg]) => {
      const input = form.querySelector(`[name="${name}"], [data-draft="${name}"]`);
      if (!input) return;
      const field = input.closest('.field');
      field.classList.add('has-error');
      input.setAttribute('aria-invalid', 'true');
      if (msg) field.insertAdjacentHTML('beforeend', `<span class="error-text" role="alert">${PD.ui.esc(msg)}</span>`);
      first = first || input;
    });
    if (first) first.focus();
    return !first;
  }

  // =========================================================
  // Klick-Aktionen
  // =========================================================
  const actions = {
    vote(el) {
      const key = el.dataset.key;
      const [kind, id] = key.split(':');
      const target = kind === 'p' ? A().find(id) : findProposal(id).v;
      if (!target) return;
      const mine = S().mine.votes;
      if (mine[key]) { delete mine[key]; target.votes = Math.max(0, target.votes - 1); }
      else { mine[key] = true; target.votes += 1; }
      A().save();
      el.outerHTML = PD.ui.voteBtn(key, target.votes, el.dataset.label); // nur den Knopf ersetzen
      PD.ui.hydrate();
    },
    react(el) {
      const c = PD.findComment(S(), el.dataset.comment);
      if (!c) return;
      const type = el.dataset.reaction;
      const key = c.id + ':' + type;
      const mine = S().mine.reactions;
      c.reactions = c.reactions || {};
      if (mine[key]) { delete mine[key]; c.reactions[type] = Math.max(0, (c.reactions[type] || 0) - 1); }
      else { mine[key] = true; c.reactions[type] = (c.reactions[type] || 0) + 1; }
      A().save();
      el.closest('.reactions').outerHTML = PD.ui.reactions(c);
      PD.ui.hydrate();
    },
    'select-step'(el) {
      const ui = A().ui;
      ui.selectedStep = ui.selectedStep === el.dataset.step ? null : el.dataset.step;
      A().render();
      const panel = document.getElementById('step-panel');
      if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    },
    'toggle-mark'(el) {
      const { s } = findStep(el.dataset.step);
      if (!s) return;
      const type = el.dataset.type;
      const key = s.id + ':' + type;
      const mine = S().mine.marks;
      if (mine[key]) { delete mine[key]; s.marks[type] = Math.max(0, s.marks[type] - 1); }
      else { mine[key] = true; s.marks[type] += 1; }
      A().commit();
      const again = document.querySelector(`[data-action="toggle-mark"][data-step="${s.id}"][data-type="${type}"]`);
      if (again) again.focus();
    },
    'move-step'(el) {
      const { p, s } = findStep(el.dataset.step);
      if (!s) return;
      const i = p.steps.indexOf(s);
      const j = i + Number(el.dataset.dir);
      if (j < 0 || j >= p.steps.length) return;
      p.steps.splice(i, 1);
      p.steps.splice(j, 0, s);
      A().commit();
    },
    'remove-step'(el) {
      const { p, s } = findStep(el.dataset.step);
      if (!s) return;
      if (!confirm(`Schritt „${s.label}“ wirklich entfernen? Markierungen und Notizen gehen verloren.`)) return;
      p.steps.splice(p.steps.indexOf(s), 1);
      A().ui.selectedStep = null;
      A().commit();
      PD.ui.toast('Schritt entfernt.', 'trash-2');
    },
    'draft-add'() {
      A().ui.draft.steps.push({ label: '', role: '', minutes: 5 });
      A().render();
      const inputs = document.querySelectorAll('[data-field="label"]');
      inputs[inputs.length - 1].focus();
    },
    'draft-remove'(el) {
      const d = A().ui.draft;
      if (d.steps.length <= 1) { PD.ui.toast('Ein Ablauf braucht mindestens einen Schritt.', 'info'); return; }
      d.steps.splice(Number(el.dataset.index), 1);
      A().render();
    },
    'draft-move'(el) {
      const steps = A().ui.draft.steps;
      const i = Number(el.dataset.index);
      const j = i + Number(el.dataset.dir);
      if (j < 0 || j >= steps.length) return;
      [steps[i], steps[j]] = [steps[j], steps[i]];
      A().render();
      const target = document.querySelector(`[data-action="draft-move"][data-index="${j}"][data-dir="${el.dataset.dir}"]`);
      if (target && !target.disabled) target.focus();
    },
    'choose-proposal'(el) {
      const p = A().find(el.dataset.process);
      const v = p && p.proposals.find((x) => x.id === el.dataset.proposal);
      if (!v) return;
      ensureImpact(p).chosenProposalId = v.id;
      if (PD.status(p.status).stage < 3) p.status = 'priorisiert';
      addUpdate(p, `Vorschlag „${v.title}“ zur Umsetzung ausgewählt.`);
      A().commit();
      PD.ui.toast('Vorschlag ausgewählt.');
    },
    'play-episode'(el) {
      // Erst jetzt wird der Spotify-Player geladen (datensparsam).
      const li = el.closest('.episode');
      if (li.querySelector('iframe')) return;
      const iframe = document.createElement('iframe');
      iframe.src = `https://open.spotify.com/embed/episode/${encodeURIComponent(el.dataset.episode)}?utm_source=generator`;
      iframe.title = 'Spotify-Player: ' + el.dataset.title;
      iframe.loading = 'lazy';
      iframe.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
      li.appendChild(iframe);
      el.disabled = true;
      el.setAttribute('aria-label', 'Player geladen: ' + el.dataset.title);
    },
    'reset-demo'() {
      if (!confirm('Alle Änderungen verwerfen und die Demo-Daten neu laden?')) return;
      A().resetData();
      PD.ui.toast('Demo-Daten wurden zurückgesetzt.', 'rotate-ccw');
    },
    logout() {
      A().logout();
    },
  };

  // =========================================================
  // Formulare
  // =========================================================
  const forms = {
    report(form, fd) {
      const data = {
        title: text(fd, 'title'), department: text(fd, 'department'), description: text(fd, 'description'),
        frequency: text(fd, 'frequency'), minutes: intIn(fd.get('minutes'), 1, 10000), affected: intIn(fd.get('affected'), 1, 100000),
        podcastId: text(fd, 'podcastId'),
      };
      const errors = {};
      if (data.title.length < 3) errors.title = 'Bitte gib dem Prozess einen Namen (mind. 3 Zeichen).';
      if (!PD.DEPARTMENTS.includes(data.department)) errors.department = 'Bitte wähle einen Bereich.';
      if (data.description.length < 10) errors.description = 'Beschreibe das Problem in ein, zwei Sätzen (mind. 10 Zeichen).';
      if (data.minutes === null) errors.minutes = 'Bitte eine ganze Zahl zwischen 1 und 10.000.';
      if (data.affected === null) errors.affected = 'Bitte eine ganze Zahl ab 1.';
      if (!PD.FREQUENCIES[data.frequency]) data.frequency = 'monatlich';
      if (!showErrors(form, errors)) return;

      const p = Object.assign({
        id: PD.uid(), title: data.title, department: data.department, description: data.description,
        podcastId: PD.podcast(data.podcastId) ? data.podcastId : null,
        frequency: data.frequency, estimatedMinutes: data.minutes, affected: data.affected,
        createdAt: new Date().toISOString(), votes: 1, status: 'gemeldet',
        comments: [], steps: [], proposals: [],
        impact: { chosenProposalId: null, owner: data.department, dueDate: '', updates: [] },
      }, authorFields(fd.get('author')));
      S().processes.unshift(p);
      S().mine.votes['p:' + p.id] = true;
      A().save();
      location.hash = `#/report/${p.id}`;
      PD.ui.toast('Danke! Deine Meldung ist eingegangen.', 'party-popper');
    },

    comment(form, fd) {
      const body = text(fd, 'text');
      if (body.length < 2) { showErrors(form, { text: 'Bitte schreibe einen Beitrag.' }); return; }
      const [kind, id] = form.dataset.target.split(':');
      const target = kind === 'p' ? A().find(id) : kind === 'v' ? findProposal(id).v : findStep(id).s;
      if (!target) return;
      (kind === 's' ? target.notes : target.comments).push(Object.assign({
        id: PD.uid(), text: body.slice(0, 1000), createdAt: new Date().toISOString(), reactions: { like: 0, idea: 0, agree: 0 },
      }, authorFields(fd.get('author'))));
      A().commit();
      PD.ui.toast('Beitrag veröffentlicht.', 'message-circle');
    },

    'add-step'(form, fd) {
      const p = A().find(form.dataset.process);
      const label = text(fd, 'label');
      const minutes = intIn(fd.get('minutes'), 0, 10000);
      const errors = {};
      if (label.length < 2) errors.label = 'Bitte beschreibe den Schritt.';
      if (minutes === null) errors.minutes = 'Bitte eine ganze Zahl ab 0.';
      if (!showErrors(form, errors)) return;
      p.steps.push({ id: PD.uid(), label, role: text(fd, 'role') || 'Mitarbeitende', minutes, marks: PD.emptyMarks(), notes: [] });
      if (p.status === 'gemeldet') p.status = 'analyse';
      A().commit();
      PD.ui.toast('Schritt hinzugefügt.', 'plus-circle');
      const next = document.getElementById('s-label');
      if (next) next.focus({ preventScroll: true });
    },

    proposal(form) {
      const d = A().ui.draft;
      const p = A().find(d.processId);
      const errors = {};
      if (d.title.trim().length < 3) errors.title = 'Bitte gib der Idee einen Titel (mind. 3 Zeichen).';
      if (d.description.trim().length < 10) errors.description = 'Beschreibe kurz, was sich ändert (mind. 10 Zeichen).';
      form.querySelectorAll('.step-row input').forEach((i) => { i.classList.remove('invalid'); i.removeAttribute('aria-invalid'); });
      let stepError = false;
      d.steps.forEach((s, i) => {
        const bad = [];
        if (!String(s.label).trim()) bad.push('label');
        if (intIn(s.minutes, 0, 10000) === null) bad.push('minutes');
        bad.forEach((f) => {
          const input = form.querySelector(`[data-index="${i}"][data-field="${f}"]`);
          input.classList.add('invalid');
          input.setAttribute('aria-invalid', 'true');
        });
        if (bad.length) stepError = true;
      });
      const ok = showErrors(form, errors);
      if (stepError) {
        PD.ui.toast('Bitte bei jedem Schritt Beschreibung und Minuten (ganze Zahl) ausfüllen.', 'triangle-alert');
        if (ok) form.querySelector('.invalid').focus();
      }
      if (!ok || stepError) return;

      const v = Object.assign({
        id: PD.uid(), title: d.title.trim(), description: d.description.trim(), effort: d.effort,
        createdAt: new Date().toISOString(), votes: 1, comments: [],
        steps: d.steps.map((s) => ({ id: PD.uid(), label: s.label.trim(), role: String(s.role).trim() || 'Mitarbeitende', minutes: Number(s.minutes) })),
      }, authorFields(d.author));
      p.proposals.push(v);
      S().mine.votes['v:' + v.id] = true;
      if (PD.status(p.status).stage < 2) p.status = 'lab';
      A().ui.draft = null;
      A().save();
      location.hash = `#/lab/${p.id}/p/${v.id}`;
      PD.ui.toast('Vorschlag gespeichert – jetzt können andere ihn unterstützen.', 'lightbulb');
    },

    impact(form, fd) {
      const p = A().find(form.dataset.process);
      const imp = ensureImpact(p);
      const newStatus = text(fd, 'status');
      const newProposal = fd.has('proposal') ? text(fd, 'proposal') || null : imp.chosenProposalId;
      const note = text(fd, 'text');
      if (['priorisiert', 'umsetzung', 'umgesetzt'].includes(newStatus) && !newProposal) {
        if (p.proposals.length) showErrors(form, { proposal: 'Bitte wähle zuerst einen Vorschlag aus.' });
        else PD.ui.toast('Dafür braucht es zuerst einen Vorschlag im Process Lab.', 'triangle-alert');
        return;
      }
      const changes = [];
      if (newProposal !== imp.chosenProposalId) {
        const v = p.proposals.find((x) => x.id === newProposal);
        changes.push(v ? `Vorschlag „${v.title}“ ausgewählt.` : 'Vorschlagsauswahl zurückgenommen.');
        imp.chosenProposalId = newProposal;
      }
      if (newStatus !== p.status && PD.STATUSES.some((s) => s.id === newStatus)) {
        p.status = newStatus;
        changes.push(`Status geändert auf „${PD.status(newStatus).label}“.`);
      }
      imp.owner = PD.DEPARTMENTS.includes(text(fd, 'owner')) ? text(fd, 'owner') : imp.owner;
      imp.dueDate = text(fd, 'dueDate');
      if (note || changes.length) addUpdate(p, [note, ...changes].filter(Boolean).join(' · '));
      A().commit();
      PD.ui.toast('Gespeichert.');
    },
  };

  // ---------- Eingaben während des Tippens ----------
  function onInput(el) {
    const ui = A().ui;
    if (el.dataset.filter) {
      ui.filters[el.dataset.filter] = el.value;
      const box = document.getElementById('report-results');
      if (box) { box.innerHTML = PD.views.report.results(); PD.ui.hydrate(); }
      return true;
    }
    if (el.hasAttribute('data-podcast-select')) {
      const pod = PD.podcast(el.value);
      const box = document.getElementById('podcast-preview');
      box.innerHTML = pod ? PD.ui.podcastCard(pod, { episodes: 1 }) : '';
      PD.ui.hydrate();
      return true;
    }
    if (el.dataset.draft && ui.draft) {
      if (el.dataset.draft === 'step') {
        const s = ui.draft.steps[Number(el.dataset.index)];
        s[el.dataset.field] = el.dataset.field === 'minutes' ? (el.value === '' ? '' : Number(el.value)) : el.value;
      } else {
        ui.draft[el.dataset.draft] = el.value;
      }
      const box = document.getElementById('draft-compare');
      if (box) { box.innerHTML = PD.views.lab.draftCompare(); PD.ui.hydrate(); }
      return true;
    }
    return false;
  }

  PD.actions = { actions, forms, onInput };
})();
