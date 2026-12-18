/* Prozess-Detox – Impact Tracker: Priorisierung, Umsetzungs-Board, Verlauf */
(function () {
  'use strict';

  const PD = window.PD;
  PD.views = PD.views || {};
  const ROLE_HINT = 'Status und Zuständigkeit pflegen Verantwortliche. Wechsle oben die Ansicht auf „Verantwortliche“, um das auszuprobieren.';

  function list() {
    const { icon, esc, hours, pageHeader, kpi, statusChip, sectionHead, empty } = PD.ui;
    const ps = PD.app.inDept(PD.app.state.processes);
    const prios = PD.priorities(ps);
    const ranked = ps.filter((p) => prios[p.id] && p.status !== 'umgesetzt').sort((a, b) => prios[b.id].score - prios[a.id].score);
    const done = ps.filter((p) => p.status === 'umgesetzt');
    const savedDone = done.reduce((s, p) => s + PD.savedHours(p, PD.leadProposal(p)), 0);
    const potential = ranked.reduce((s, p) => s + prios[p.id].saved, 0);

    return `
      ${pageHeader({ mod: 'impact', eyebrow: 'Umsetzen', title: 'Impact Tracker',
        lead: 'Welche Ideen bringen am meisten? Die Reihenfolge ergibt sich aus gesparter Zeit, Zustimmung und Aufwand – nicht aus Bauchgefühl.' })}
      ${PD.ui.listIntro()}
      ${PD.app.isLead() ? '' : `<div class="notice" style="margin-bottom:20px">${icon('info')}<p>${esc(ROLE_HINT)}</p></div>`}
      <div class="kpis">
        ${kpi({ ico: 'lightbulb', value: ps.filter((p) => p.proposals.length).length, label: 'mit Vorschlag' })}
        ${kpi({ ico: 'loader', value: ps.filter((p) => p.status === 'umsetzung').length, label: 'in Umsetzung' })}
        ${kpi({ ico: 'circle-check', value: done.length, label: 'umgesetzt' })}
        ${kpi({ ico: 'target', value: hours(potential), label: 'offenes Potenzial/Jahr' })}
        ${kpi({ ico: 'trending-up', value: hours(savedDone), label: 'bereits eingespart/Jahr', highlight: true })}
      </div>

      <section class="section card" data-mod="impact" aria-labelledby="rank-title">
        ${sectionHead({ title: 'Prioritäten-Ranking', ico: 'trophy', mod: 'impact' }).replace('<h2>', '<h2 id="rank-title">')}
        ${ranked.length ? `<div class="table-wrap"><table>
          <caption class="sr-only">Prozesse sortiert nach Priorität</caption>
          <thead><tr><th scope="col">#</th><th scope="col">Prozess</th><th scope="col">Bester Vorschlag</th><th scope="col" class="t-right">Ersparnis/Jahr</th><th scope="col" class="t-right">Stimmen</th><th scope="col">Score</th><th scope="col">Priorität</th><th scope="col">Status</th></tr></thead>
          <tbody>${ranked.map((p, i) => {
            const r = prios[p.id];
            return `<tr class="clickable" data-href="#/impact/${p.id}">
              <td><span class="rank">${i + 1}</span></td>
              <td><a href="#/impact/${p.id}">${esc(p.title)}</a><div class="xsmall muted">${esc(p.department)}</div></td>
              <td class="small">${esc(r.lead.title)}</td>
              <td class="t-right">${hours(r.saved)}</td>
              <td class="t-right">${r.votes}</td>
              <td><div class="scorebar"><div class="bar" aria-hidden="true"><span style="width:${r.score}%"></span></div><b>${r.score}</b></div></td>
              <td><span class="chip prio-${r.level}">${r.level[0].toUpperCase() + r.level.slice(1)}</span></td>
              <td>${statusChip(p.status)}</td></tr>`;
          }).join('')}</tbody></table></div>`
          : empty({ ico: 'trophy', title: 'Noch nichts zu priorisieren', text: 'Sobald im Process Lab Vorschläge entstehen, erscheinen sie hier.' })}
        <details class="explain"><summary>${icon('calculator')} So wird der Score (0–100) berechnet</summary>
          <ul class="tips">
            <li><strong>Nutzen (max. 50):</strong> gesparte Stunden pro Jahr im Vergleich zur besten Idee.</li>
            <li><strong>Zustimmung (max. 30):</strong> Stimmen für Meldung und Vorschlag im Vergleich zum Spitzenreiter.</li>
            <li><strong>Aufwand (max. 20):</strong> niedrig = 20, mittel = 12, hoch = 5 Punkte.</li>
            <li>Ab 70 Punkten Priorität hoch, ab 45 mittel.</li>
          </ul></details>
      </section>

      <section class="section" data-mod="impact" aria-labelledby="board-title">
        ${sectionHead({ title: 'Umsetzungs-Board', ico: 'kanban', sub: 'Wo steht welcher Prozess?', bar: true, mod: 'impact' }).replace('<h2>', '<h2 id="board-title">')}
        <div class="board">${PD.STATUSES.map((s) => {
          const items = ps.filter((p) => p.status === s.id);
          return `<div class="column"><h4>${statusChip(s.id)}<span class="muted">${items.length}</span></h4>
            ${items.map((p) => `<a class="board-card" href="#/impact/${p.id}"><strong>${esc(p.title)}</strong>
              <span class="muted">${esc(p.department)}${prios[p.id] ? ` · Score ${prios[p.id].score}` : ''}</span></a>`).join('')}</div>`;
        }).join('')}</div>
      </section>`;
  }

  function form(p, imp) {
    const { icon, esc } = PD.ui;
    return `
      <form class="card stack" data-form="impact" data-process="${p.id}" novalidate>
        <h3 class="card-title" style="margin:0">${icon('clipboard-pen')}Umsetzung pflegen</h3>
        <div class="field"><label for="i-status">Status</label>
          <select id="i-status" name="status">${PD.STATUSES.map((s) => `<option value="${s.id}" ${p.status === s.id ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}</select></div>
        ${p.proposals.length ? `<div class="field"><label for="i-prop">Umzusetzender Vorschlag</label>
          <select id="i-prop" name="proposal"><option value="">– noch offen –</option>
            ${p.proposals.map((v) => `<option value="${v.id}" ${imp.chosenProposalId === v.id ? 'selected' : ''}>${esc(v.title)}</option>`).join('')}</select></div>` : ''}
        <div class="field"><label for="i-owner">Verantwortlicher Bereich</label>
          <select id="i-owner" name="owner">${PD.DEPARTMENTS.map((d) => `<option ${imp.owner === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select></div>
        <div class="field"><label for="i-due">Zieltermin</label>
          <input id="i-due" name="dueDate" type="date" value="${esc(imp.dueDate)}"></div>
        <div class="field"><label for="i-text">Update für alle (optional)</label>
          <textarea id="i-text" name="text" maxlength="500" placeholder="z. B. Pilot gestartet" style="min-height:70px"></textarea></div>
        <button class="btn btn-primary" type="submit">${icon('save')}Speichern</button>
      </form>`;
  }

  function detail(id) {
    const { icon, esc, fmt, hours, journey, backLink, notFound, deptChip, statusChip, dateLabel, empty } = PD.ui;
    const p = PD.app.find(id);
    if (!p) return notFound();
    const r = PD.priorities(PD.app.state.processes)[p.id];
    const lead = PD.leadProposal(p);
    const imp = p.impact || { owner: p.department, dueDate: '', updates: [], chosenProposalId: null };
    const updates = imp.updates.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const bar = (label, val, max) => `<div class="line"><span>${label}</span><div class="bar" aria-hidden="true"><span style="width:${(val / max) * 100}%"></span></div><strong class="t-right">${val}/${max}</strong></div>`;

    return `
      ${backLink('#/impact', 'Zum Impact Tracker')}
      ${journey(p, 'impact')}
      <div class="page-header" data-mod="impact" style="margin-bottom:24px">
        <div class="page-icon" aria-hidden="true">${icon('trending-up')}</div>
        <div class="page-header__text"><p class="eyebrow">Impact Tracker</p><h1>${esc(p.title)}</h1>
          <div class="row" style="margin-top:8px">${deptChip(p.department)}${statusChip(p.status)}${r ? `<span class="chip prio-${r.level}">Priorität ${r.level}</span>` : ''}</div></div>
      </div>
      <div class="layout-side" data-mod="impact">
        <div>
          ${r ? `<section class="card breakdown" aria-labelledby="score-title">
              <h2 id="score-title" class="card-title">${icon('gauge')}Priorität: ${r.score} von 100</h2>
              ${bar('Nutzen', r.nutzen, 50)}${bar('Zustimmung', r.zustimmung, 30)}${bar('Aufwand', r.aufwand, 20)}
              <div class="line total"><span>Gesamt</span><span></span><strong class="t-right">${r.score}</strong></div>
            </section>
            <section class="card">
              <h2 class="card-title">${icon('lightbulb')}${imp.chosenProposalId ? 'Ausgewählter Vorschlag' : 'Bester Vorschlag bisher'}</h2>
              <h3><a href="#/lab/${p.id}/p/${lead.id}">${esc(lead.title)}</a></h3>
              <p class="muted">${esc(lead.description)}</p>
              <div class="saving">−${hours(PD.savedHours(p, lead))}<small>pro Jahr · ${fmt(PD.currentMinutes(p))} → ${fmt(PD.sumMinutes(lead.steps))} Min. pro Durchlauf</small></div>
            </section>`
            : empty({ ico: 'flask-conical', title: 'Noch kein Verbesserungsvorschlag', text: 'Die Priorität wird berechnet, sobald es im Process Lab einen Vorschlag gibt.',
              action: `<a class="btn btn-primary" href="#/lab/${p.id}">${icon('flask-conical')}Zum Process Lab</a>` })}
          <section class="card" aria-labelledby="hist-title">
            <h2 id="hist-title" class="card-title">${icon('history')}Verlauf</h2>
            ${updates.length ? `<ul class="timeline">${updates.map((u) => `
              <li><div class="when">${new Date(u.createdAt).toLocaleDateString('de-DE')} ${statusChip(u.status)}</div>${esc(u.text)}</li>`).join('')}</ul>`
              : '<p class="muted small">Noch keine Updates.</p>'}
          </section>
        </div>
        <aside class="stack">
          <div class="card">
            <h3 class="card-title">${icon('id-card')}Steckbrief</h3>
            <div class="facts" style="grid-template-columns:1fr 1fr;margin:0">
              <div class="fact">${icon('building-2')}<div><span>Verantwortlich</span><strong>${esc(imp.owner || '–')}</strong></div></div>
              <div class="fact">${icon('calendar')}<div><span>Zieltermin</span><strong>${dateLabel(imp.dueDate)}</strong></div></div>
              <div class="fact">${icon('arrow-big-up')}<div><span>Stimmen</span><strong>${p.votes}</strong></div></div>
              <div class="fact">${icon('lightbulb')}<div><span>Vorschläge</span><strong>${p.proposals.length}</strong></div></div>
            </div>
          </div>
          ${PD.app.isLead() ? form(p, imp) : `<div class="notice">${icon('info')}<p>${esc(ROLE_HINT)}</p></div>`}
        </aside>
      </div>`;
  }

  PD.views.impact = { list, detail };
})();
