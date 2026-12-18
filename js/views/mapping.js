/* Prozess-Detox – Process Mapping: Ist-Ablauf Schritt für Schritt, Problemstellen markieren */
(function () {
  'use strict';

  const PD = window.PD;
  PD.views = PD.views || {};
  const ROLES = ['Mitarbeitende', 'Teamleitung', 'Partner:in', 'People (HR)', 'IT', 'Finance', 'Kommunikation', 'System'];

  function stepMarks(s) {
    return Object.keys(PD.MARK_TYPES).filter((t) => s.marks[t] > 0).map((t) => PD.ui.markChip(t, s.marks[t])).join('');
  }

  function list() {
    const { icon, esc, fmt, pageHeader, deptChip, statusChip } = PD.ui;
    const ps = PD.app.inDept(PD.app.state.processes).slice().sort((a, b) => PD.status(a.status).stage - PD.status(b.status).stage || b.votes - a.votes);
    return `
      ${pageHeader({ mod: 'mapping', eyebrow: 'Kartieren', title: 'Process Mapping',
        lead: 'Wie läuft ein Prozess heute wirklich ab? Beschreibt ihn Schritt für Schritt und markiert, wo es hakt.' })}
      ${PD.ui.listIntro()}
      <div class="grid grid-3" data-mod="mapping">${ps.map((p) => {
        const marks = p.steps.reduce((s, st) => s + PD.markTotal(st), 0);
        const hot = PD.hotspot(p);
        return `<a class="card card--interactive stack" href="#/mapping/${p.id}">
          <div class="row">${deptChip(p.department)}${statusChip(p.status)}</div>
          <h3 style="margin:0">${esc(p.title)}</h3>
          <div class="thread-meta">${p.steps.length
            ? `<span>${icon('list-ordered')}${p.steps.length} Schritte</span><span>${icon('timer')}${fmt(PD.sumMinutes(p.steps))} Min.</span><span>${icon('flag')}${marks} Markierungen</span>`
            : `<span>${icon('circle-dashed')}Noch nicht kartiert – hilf mit!</span>`}</div>
          ${hot ? `<p class="small" style="margin:0;color:var(--c-danger)">${icon('flame')} Hotspot: <strong>${esc(hot.label)}</strong></p>` : ''}
        </a>`;
      }).join('')}</div>`;
  }

  function stepPanel(p, s) {
    const { icon, esc, fmt, comments } = PD.ui;
    const i = p.steps.indexOf(s);
    return `
      <div class="card step-panel" id="step-panel" role="region" aria-label="Schritt ${i + 1} bearbeiten">
        <div class="row">
          <h3 style="margin:0">Schritt ${i + 1}: ${esc(s.label)}</h3>
          <span class="spacer"></span>
          <button type="button" class="btn btn-ghost btn-icon" data-action="move-step" data-dir="-1" data-step="${s.id}" ${i === 0 ? 'disabled' : ''} aria-label="Nach links verschieben">${icon('arrow-left')}</button>
          <button type="button" class="btn btn-ghost btn-icon" data-action="move-step" data-dir="1" data-step="${s.id}" ${i === p.steps.length - 1 ? 'disabled' : ''} aria-label="Nach rechts verschieben">${icon('arrow-right')}</button>
          <button type="button" class="btn btn-danger btn-sm" data-action="remove-step" data-step="${s.id}">${icon('trash-2')}Entfernen</button>
          <button type="button" class="btn btn-ghost btn-icon" data-action="select-step" data-step="${s.id}" aria-label="Schließen">${icon('x')}</button>
        </div>
        <p class="muted small" style="margin-top:4px">${icon('user-round')} ${esc(s.role || '–')} · ${icon('timer')} ${fmt(s.minutes)} Min.</p>
        <div class="label">Was ist hier das Problem? <span class="muted small" style="font-weight:400">(anonym, nochmal klicken nimmt zurück)</span></div>
        <div class="mark-buttons">${Object.entries(PD.MARK_TYPES).map(([t, m]) => {
          const on = !!PD.app.state.mine.marks[s.id + ':' + t];
          return `<button type="button" class="mark-btn mark-${t}${on ? ' on' : ''}" data-action="toggle-mark" data-step="${s.id}" data-type="${t}" aria-pressed="${on}" title="${esc(m.hint)}">
            ${icon(PD.ui.MARK_ICONS[t])}${esc(m.label)} · ${s.marks[t]}</button>`;
        }).join('')}</div>
        <div class="label" style="margin-bottom:8px">${icon('sticky-note')} Notizen zu diesem Schritt</div>
        ${comments(s.notes, 's:' + s.id, 'Was fällt dir bei diesem Schritt auf?')}
      </div>`;
  }

  function detail(id) {
    const { icon, esc, fmt, hours, journey, backLink, notFound, deptChip, statusChip, kpi, empty, markChip } = PD.ui;
    const p = PD.app.find(id);
    if (!p) return notFound();
    const marks = p.steps.reduce((s, st) => s + PD.markTotal(st), 0);
    const hot = PD.hotspot(p);
    const selected = p.steps.find((s) => s.id === PD.app.ui.selectedStep);

    const flow = p.steps.length ? `
      <div class="flow-wrap" tabindex="0" aria-label="Ablauf, seitlich scrollbar"><ol class="flow">
        <li class="flow-end">${icon('play')}Start</li>
        ${p.steps.map((s, i) => {
          const total = PD.markTotal(s);
          const heat = total === 0 ? 0 : total < 5 ? 1 : total < 10 ? 2 : 3;
          return `<li class="flow-arrow" aria-hidden="true">${icon('chevron-right')}</li>
          <li><button type="button" class="step heat-${heat}${selected && selected.id === s.id ? ' selected' : ''}" data-action="select-step" data-step="${s.id}" aria-label="Schritt ${i + 1}: ${esc(s.label)}, ${total} Markierungen – öffnen">
            <span class="step-nr">SCHRITT ${i + 1}</span>
            <span class="step-label">${esc(s.label)}</span>
            <span class="step-meta"><span>${icon('user-round')}${esc(s.role || '–')}</span><span>${icon('timer')}${fmt(s.minutes)} Min.</span></span>
            <span class="step-marks">${stepMarks(s)}</span>
          </button></li>`;
        }).join('')}
        <li class="flow-arrow" aria-hidden="true">${icon('chevron-right')}</li>
        <li class="flow-end">${icon('flag')}Ende</li>
      </ol></div>`
      : empty({ ico: 'workflow', title: 'Noch kein Ablauf erfasst', text: 'Beschreibe unten den ersten Schritt – z. B. „Formular ausfüllen“.' });

    return `
      ${backLink('#/mapping', 'Alle Abläufe')}
      ${journey(p, 'mapping')}
      <div class="page-header" data-mod="mapping" style="margin-bottom:24px">
        <div class="page-icon" aria-hidden="true">${icon('workflow')}</div>
        <div class="page-header__text"><p class="eyebrow">Process Mapping</p><h1>${esc(p.title)}</h1>
          <div class="row" style="margin-top:8px">${deptChip(p.department)}${statusChip(p.status)}</div></div>
      </div>
      <div class="kpis" style="margin-bottom:24px">
        ${kpi({ ico: 'list-ordered', value: p.steps.length, label: 'Schritte' })}
        ${kpi({ ico: 'timer', value: fmt(PD.currentMinutes(p)) + ' Min.', label: 'pro Durchlauf' + (p.steps.length ? '' : ' (Schätzung)') })}
        ${kpi({ ico: 'flag', value: marks, label: 'Markierungen' })}
        ${kpi({ ico: 'clock', value: hours(PD.hoursPerYear(p, PD.currentMinutes(p))), label: 'Aufwand pro Jahr', highlight: true })}
      </div>
      ${hot ? `<div class="hotspot">${icon('flame')}<span><strong>Hotspot:</strong> „${esc(hot.label)}“ wurde ${PD.markTotal(hot)}-mal markiert.</span></div>` : ''}

      <section class="card" data-mod="mapping" aria-labelledby="ist-title">
        <div class="section-head" style="margin-bottom:4px"><div><h2 id="ist-title">${icon('route')}Ist-Ablauf</h2>
          <p class="sub">${p.steps.length ? 'Klicke auf einen Schritt, um Probleme zu markieren oder eine Notiz zu schreiben.' : ''}</p></div></div>
        <div class="legend" aria-label="Legende">${Object.keys(PD.MARK_TYPES).map((t) => markChip(t)).join('')}</div>
        ${flow}
        ${selected ? stepPanel(p, selected) : ''}
      </section>

      <section class="card" data-mod="mapping" aria-labelledby="add-title">
        <h2 id="add-title" class="card-title">${icon('plus-circle')}Schritt hinzufügen</h2>
        <form data-form="add-step" data-process="${p.id}" novalidate>
          <div class="form-grid">
            <div class="field"><label for="s-label">Was passiert? <span class="req" aria-hidden="true">*</span></label>
              <input id="s-label" name="label" type="text" maxlength="80" placeholder="z. B. Unterschrift einholen" aria-required="true"></div>
            <div class="field"><label for="s-role">Wer macht das?</label>
              <input id="s-role" name="role" type="text" maxlength="40" placeholder="z. B. Teamleitung" list="roles"></div>
            <div class="field"><label for="s-min">Dauer (Minuten)</label>
              <input id="s-min" name="minutes" type="number" min="0" max="10000" step="1" value="10" inputmode="numeric"></div>
          </div>
          <datalist id="roles">${ROLES.map((r) => `<option value="${r}">`).join('')}</datalist>
          <div class="form-actions"><button class="btn btn-primary" type="submit">${icon('plus')}Schritt anhängen</button></div>
        </form>
      </section>
      <div class="form-actions"><a class="btn btn-primary btn-lg" href="#/lab/${p.id}">Weiter zum Process Lab${icon('arrow-right')}</a></div>`;
  }

  PD.views.mapping = { list, detail, stepMarks, ROLES };
})();
