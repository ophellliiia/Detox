/* Prozess-Detox – 03 Process Lab: Vorschläge entwickeln, vergleichen, diskutieren */
(function () {
  'use strict';

  const PD = window.PD;
  PD.views = PD.views || {};

  function miniFlow(steps) {
    const { icon, esc } = PD.ui;
    if (!steps.length) return '<p class="muted small">Noch kein Ablauf kartiert.</p>';
    return `<div class="mini-flow">${steps.map((s, i) =>
      `${i ? `<span class="mini-sep" aria-hidden="true">${icon('chevron-right')}</span>` : ''}<span class="mini-step${s.marks && PD.markTotal(s) >= 5 ? ' hot' : ''}">${esc(s.label)}</span>`).join('')}</div>`;
  }

  function list() {
    const { icon, esc, fmt, hours, pageHeader, deptChip, statusChip } = PD.ui;
    const ps = PD.app.state.processes.slice().sort((a, b) => (b.status === 'lab') - (a.status === 'lab') || PD.status(a.status).stage - PD.status(b.status).stage);
    return `
      ${pageHeader({ mod: 'lab', eyebrow: 'Schritt 3', title: 'Process Lab',
        lead: 'Nimm den Ist-Ablauf als Startpunkt: streichen, zusammenlegen, digitalisieren. Der Vergleich zeigt sofort die gesparte Zeit.' })}
      <div class="grid grid-3" data-mod="lab">${ps.map((p) => {
        const lead = PD.leadProposal(p);
        return `<a class="card card--interactive stack" href="#/lab/${p.id}">
          <div class="row">${deptChip(p.department)}${statusChip(p.status)}</div>
          <h3 style="margin:0">${esc(p.title)}</h3>
          <div class="thread-meta"><span>${icon('timer')}Ist: ${fmt(PD.currentMinutes(p))} Min.</span>
            <span>${icon('lightbulb')}${p.proposals.length} ${p.proposals.length === 1 ? 'Vorschlag' : 'Vorschläge'}</span></div>
          ${lead ? `<div class="saving">−${hours(PD.savedHours(p, lead))}<small>pro Jahr möglich</small></div>`
            : `<p class="small muted" style="margin:0">${icon('sparkles')} Noch keine Idee – sei die erste Person.</p>`}
        </a>`;
      }).join('')}</div>`;
  }

  function detail(id) {
    const { icon, esc, fmt, hours, journey, backLink, notFound, deptChip, statusChip, effortChip, voteBtn, empty, author } = PD.ui;
    const p = PD.app.find(id);
    if (!p) return notFound();
    const chosenId = p.impact && p.impact.chosenProposalId;
    const props = p.proposals.slice().sort((a, b) => b.votes - a.votes);
    return `
      ${backLink('#/lab', 'Alle Prozesse im Lab')}
      ${journey(p, 'lab')}
      <div class="page-header" data-mod="lab" style="margin-bottom:24px">
        <div class="page-icon" aria-hidden="true">${icon('flask-conical')}</div>
        <div class="page-header__text"><p class="eyebrow">Process Lab</p><h1>${esc(p.title)}</h1>
          <div class="row" style="margin-top:8px">${deptChip(p.department)}${statusChip(p.status)}</div></div>
        <div class="page-header__actions"><a class="btn btn-primary" href="#/lab/${p.id}/neu">${icon('plus')}Neuer Vorschlag</a></div>
      </div>

      <section class="card" data-mod="lab">
        <div class="section-head"><h2>${icon('route')}Ist-Ablauf</h2><a class="small" href="#/mapping/${p.id}">Im Mapping bearbeiten</a></div>
        ${miniFlow(p.steps)}
        <p class="muted small" style="margin:12px 0 0">${fmt(PD.currentMinutes(p))} Min. pro Durchlauf · ≈ ${hours(PD.hoursPerYear(p, PD.currentMinutes(p)))} pro Jahr. Rot = häufig als Problem markiert.</p>
      </section>

      <section class="section" data-mod="lab">
        <div class="section-head section-head--bar"><div><h2>${icon('lightbulb')}Verbesserungsvorschläge <span class="chip">${p.proposals.length}</span></h2></div></div>
        ${props.length ? `<div class="grid grid-2">${props.map((v) => `
          <article class="card proposal-card">
            <div class="row">${author(v)}<span class="spacer"></span>${v.id === chosenId ? `<span class="chip prio-hoch">${icon('check')}Ausgewählt</span>` : ''}</div>
            <h3 style="margin:0"><a href="#/lab/${p.id}/p/${v.id}">${esc(v.title)}</a></h3>
            <p class="clamp" style="margin:0">${esc(v.description)}</p>
            <div class="saving">−${hours(PD.savedHours(p, v))}<small>pro Jahr</small></div>
            <div class="thread-meta"><span>${icon('list-ordered')}${p.steps.length || '?'} → ${v.steps.length} Schritte</span>
              <span>${icon('timer')}${fmt(PD.currentMinutes(p))} → ${fmt(PD.sumMinutes(v.steps))} Min.</span>
              <span>${icon('message-circle')}${v.comments.length}</span>${effortChip(v.effort)}</div>
            <div class="row">${voteBtn('v:' + v.id, v.votes, 'Unterstützen')}<span class="spacer"></span>
              <a class="btn btn-secondary btn-sm" href="#/lab/${p.id}/p/${v.id}">${icon('columns-2')}Vergleich & Diskussion</a></div>
          </article>`).join('')}</div>`
          : empty({ ico: 'flask-conical', title: 'Noch keine Vorschläge', text: 'Wie könnte der Ablauf einfacher gehen? Starte mit einer Kopie des Ist-Ablaufs.',
            action: `<a class="btn btn-primary" href="#/lab/${p.id}/neu">${icon('plus')}Ersten Vorschlag entwickeln</a>` })}
      </section>`;
  }

  function proposal(pid, vid) {
    const { icon, esc, fmt, hours, journey, backLink, notFound, effortChip, voteBtn, comments, kpi, author } = PD.ui;
    const p = PD.app.find(pid);
    const v = p && p.proposals.find((x) => x.id === vid);
    if (!v) return notFound();
    const before = PD.currentMinutes(p);
    const after = PD.sumMinutes(v.steps);
    const pct = before ? Math.round(((before - after) / before) * 100) : 0;
    const chosen = p.impact && p.impact.chosenProposalId === v.id;
    const stepMarks = PD.views.mapping.stepMarks;

    return `
      ${backLink(`#/lab/${p.id}`, `Alle Vorschläge zu „${p.title}“`)}
      ${journey(p, 'lab')}
      <div class="page-header" data-mod="lab" style="margin-bottom:24px">
        <div class="page-icon" aria-hidden="true">${icon('lightbulb')}</div>
        <div class="page-header__text"><p class="eyebrow">Vorschlag für: ${esc(p.title)}</p><h1>${esc(v.title)}</h1>
          <div class="row" style="margin-top:8px">${author(v)}${effortChip(v.effort)}${chosen ? `<span class="chip prio-hoch">${icon('check')}Zur Umsetzung ausgewählt</span>` : ''}</div></div>
      </div>
      <div class="kpis" style="margin-bottom:24px">
        ${kpi({ ico: 'list-ordered', value: `${p.steps.length || '?'} → ${v.steps.length}`, label: 'Schritte' })}
        ${kpi({ ico: 'timer', value: `${fmt(before)} → ${fmt(after)}`, label: 'Minuten pro Durchlauf' })}
        ${kpi({ ico: 'percent', value: `${pct > 0 ? '−' : ''}${Math.abs(pct)} %`, label: 'Zeit pro Durchlauf' })}
        ${kpi({ ico: 'trending-up', value: hours(PD.savedHours(p, v)), label: 'pro Jahr gespart', highlight: true })}
      </div>
      <div class="compare">
        <div class="card compare-col"><h3>${icon('history')}Vorher <span class="chip">${fmt(before)} Min.</span></h3>
          ${p.steps.length ? `<ol>${p.steps.map((s) => `<li><strong>${esc(s.label)}</strong> <span class="muted">· ${esc(s.role)} · ${fmt(s.minutes)} Min.</span>
            <div class="row" style="margin-top:4px">${stepMarks(s)}</div></li>`).join('')}</ol>`
            : '<p class="muted small">Nicht kartiert – Grundlage ist die Schätzung aus der Meldung.</p>'}
        </div>
        <div class="card compare-col after"><h3>${icon('sparkles')}Nachher <span class="chip status-umgesetzt">${fmt(after)} Min.</span></h3>
          <ol>${v.steps.map((s) => `<li><strong>${esc(s.label)}</strong> <span class="muted">· ${esc(s.role)} · ${fmt(s.minutes)} Min.</span></li>`).join('')}</ol>
        </div>
      </div>
      <div class="layout-side section" data-mod="lab">
        <section class="card" aria-labelledby="idea-title">
          <h2 id="idea-title" class="card-title">${icon('lightbulb')}Die Idee</h2>
          <p>${esc(v.description)}</p>
          ${voteBtn('v:' + v.id, v.votes, 'Unterstützen')}
          <h2 class="card-title" style="margin-top:28px">${icon('messages-square')}Diskussion <span class="chip">${v.comments.length}</span></h2>
          ${comments(v.comments, 'v:' + v.id, 'Was gefällt dir, was fehlt noch?')}
        </section>
        <aside class="stack">
          <div class="card stack">
            <h3 class="card-title" style="margin:0">${icon('git-branch')}Weiterentwickeln</h3>
            <p class="muted small" style="margin:0">Du hast eine bessere Idee? Nimm diesen Vorschlag als Basis und speichere eine neue Version.</p>
            <a class="btn btn-secondary" href="#/lab/${p.id}/neu/${v.id}">${icon('copy')}Als Basis nutzen</a>
          </div>
          ${PD.app.isLead() ? `<div class="card stack">
            <h3 class="card-title" style="margin:0">${icon('badge-check')}Für Verantwortliche</h3>
            ${chosen ? '<p class="small" style="margin:0">Dieser Vorschlag ist ausgewählt.</p>'
              : `<button type="button" class="btn btn-primary" data-action="choose-proposal" data-process="${p.id}" data-proposal="${v.id}">${icon('check')}Zur Umsetzung auswählen</button>`}
            <a class="small" href="#/impact/${p.id}">Im Impact Tracker ansehen</a></div>` : ''}
        </aside>
      </div>`;
  }

  // ---------- Editor ----------
  function initDraft(p, base) {
    const ui = PD.app.ui;
    const key = p.id + '|' + (base ? base.id : '');
    if (ui.draft && ui.draft.key === key) return ui.draft;
    const source = base ? base.steps : p.steps;
    ui.draft = {
      key, processId: p.id,
      title: base ? base.title + ' (Version 2)' : '',
      description: base ? base.description : '',
      effort: base ? base.effort : 'mittel',
      author: '',
      steps: source.map((s) => ({ label: s.label, role: s.role, minutes: s.minutes })),
    };
    if (!ui.draft.steps.length) ui.draft.steps.push({ label: '', role: 'Mitarbeitende', minutes: 5 });
    return ui.draft;
  }

  function draftCompare() {
    const { esc, fmt, hours, icon } = PD.ui;
    const d = PD.app.ui.draft;
    const p = PD.app.find(d.processId);
    const before = PD.currentMinutes(p);
    const after = PD.sumMinutes(d.steps);
    return `
      <h3 class="card-title">${icon('scale')}Live-Vergleich</h3>
      <div class="line"><span>Schritte</span><strong>${p.steps.length || '?'} → ${d.steps.length}</strong></div>
      <div class="line"><span>Minuten pro Durchlauf</span><strong>${fmt(before)} → ${fmt(after)}</strong></div>
      <div class="line"><span>Häufigkeit · Betroffene</span><strong>${esc(PD.FREQUENCIES[p.frequency].label)} · ${fmt(p.affected)}</strong></div>
      <div class="saving" style="margin-top:14px">−${hours(PD.savedHours(p, { steps: d.steps }))}<small>pro Jahr</small></div>
      ${after > before ? '<p class="error-text" style="margin-top:8px">Der neue Ablauf dauert länger als der alte.</p>' : ''}`;
  }

  function editor(pid, baseId) {
    const { icon, esc, backLink, notFound, displayName, me } = PD.ui;
    const p = PD.app.find(pid);
    if (!p) return notFound();
    const base = baseId ? p.proposals.find((x) => x.id === baseId) : null;
    const d = initDraft(p, base);
    const hot = p.steps.filter((s) => PD.markTotal(s) > 0).sort((a, b) => PD.markTotal(b) - PD.markTotal(a)).slice(0, 4);

    return `
      ${backLink(`#/lab/${p.id}`, 'Abbrechen')}
      ${PD.ui.pageHeader({ mod: 'lab', eyebrow: `Process Lab · ${p.title}`, title: base ? 'Vorschlag weiterentwickeln' : 'Neuen Ablauf entwickeln',
        lead: (base ? `Basis: „${base.title}“. ` : 'Startpunkt ist der heutige Ablauf. ') + 'Rechts siehst du sofort die Wirkung.' })}
      <div class="editor-layout" data-mod="lab">
        <form class="card" data-form="proposal" novalidate>
          <h3 class="card-title" style="color:var(--m-lab)">${icon('lightbulb')}Deine Idee</h3>
          <div class="form-grid">
            <div class="field field-full"><label for="d-title">Titel <span class="req" aria-hidden="true">*</span></label>
              <input id="d-title" type="text" maxlength="100" data-draft="title" value="${esc(d.title)}" placeholder="z. B. Digitale Freigabe statt Unterschrift" aria-required="true"></div>
            <div class="field field-full"><label for="d-desc">Was ändert sich und warum? <span class="req" aria-hidden="true">*</span></label>
              <textarea id="d-desc" maxlength="2000" data-draft="description" placeholder="Beschreibe die Idee in ein paar Sätzen." aria-required="true">${esc(d.description)}</textarea></div>
            <div class="field"><label for="d-effort">Umsetzungsaufwand (geschätzt)</label>
              <select id="d-effort" data-draft="effort">${Object.entries(PD.EFFORTS).map(([k, e]) =>
                `<option value="${k}" ${d.effort === k ? 'selected' : ''}>${esc(e.label)}</option>`).join('')}</select></div>
            <div class="field"><label for="d-author">Dein Name (optional)</label>
              <input id="d-author" type="text" maxlength="40" data-draft="author" value="${esc(d.author)}" placeholder="Leer = ${esc(displayName(me()))}"></div>
          </div>
          <div class="form-section">
            <h3>${icon('route')}Neuer Ablauf</h3>
            <ol class="step-editor">${d.steps.map((s, i) => `
              <li class="step-row">
                <span class="nr" aria-hidden="true">${i + 1}</span>
                <input class="label-input" type="text" maxlength="80" data-draft="step" data-index="${i}" data-field="label" value="${esc(s.label)}" placeholder="Was passiert?" aria-label="Schritt ${i + 1}: Beschreibung">
                <input class="role-input" type="text" maxlength="40" data-draft="step" data-index="${i}" data-field="role" value="${esc(s.role)}" placeholder="Wer?" aria-label="Schritt ${i + 1}: Wer" list="roles-lab">
                <input class="min-input" type="number" min="0" max="10000" step="1" data-draft="step" data-index="${i}" data-field="minutes" value="${esc(s.minutes)}" aria-label="Schritt ${i + 1}: Minuten" inputmode="numeric">
                <span class="tools">
                  <button type="button" class="btn btn-ghost btn-icon" data-action="draft-move" data-index="${i}" data-dir="-1" ${i === 0 ? 'disabled' : ''} aria-label="Schritt ${i + 1} nach oben">${icon('arrow-up')}</button>
                  <button type="button" class="btn btn-ghost btn-icon" data-action="draft-move" data-index="${i}" data-dir="1" ${i === d.steps.length - 1 ? 'disabled' : ''} aria-label="Schritt ${i + 1} nach unten">${icon('arrow-down')}</button>
                  <button type="button" class="btn btn-danger btn-icon" data-action="draft-remove" data-index="${i}" aria-label="Schritt ${i + 1} entfernen">${icon('trash-2')}</button>
                </span>
              </li>`).join('')}
            </ol>
            <datalist id="roles-lab">${PD.views.mapping.ROLES.map((r) => `<option value="${r}">`).join('')}</datalist>
            <button type="button" class="btn btn-secondary btn-sm" style="margin-top:12px" data-action="draft-add">${icon('plus')}Schritt hinzufügen</button>
          </div>
          <div class="form-actions">
            <a class="btn btn-ghost" href="#/lab/${p.id}">Abbrechen</a>
            <button class="btn btn-primary btn-lg" type="submit">${icon('save')}Vorschlag speichern</button>
          </div>
        </form>
        <aside class="sticky stack">
          <div class="card compare-box" id="draft-compare" aria-live="polite">${draftCompare()}</div>
          <div class="card">
            <h3 class="card-title">${icon('flame')}Wo hakt es heute?</h3>
            ${hot.length ? `<ul class="thread" style="list-style:none;margin:0">${hot.map((s) => `<li><strong class="small">${esc(s.label)}</strong><div class="row" style="margin-top:4px">${PD.views.mapping.stepMarks(s)}</div></li>`).join('')}</ul>`
              : '<p class="muted small">Noch keine Markierungen im Mapping.</p>'}
            <h3 class="card-title" style="margin-top:16px">${icon('sparkles')}Ideen-Anstöße</h3>
            <ul class="tips"><li>Schritt ganz streichen?</li><li>Zwei Schritte zusammenlegen?</li><li>Papier → digital?</li><li>Weniger Freigaben, z. B. erst ab Betrag X?</li><li>Daten nur einmal erfassen?</li></ul>
          </div>
        </aside>
      </div>`;
  }

  PD.views.lab = { list, detail, proposal, editor, draftCompare };
})();
