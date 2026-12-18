/*
 * Prozess-Detox – Meine Prozesse: alles, was ich eingereicht habe, auf einen Blick.
 * Grundlage: state.mine.reports (eigene Meldungen), mine.comments, mine.proposals, mine.votes.
 * Hinweis: Im Prototyp gilt das pro Browser. Im echten Betrieb über das anonyme Konto (SSO).
 */
(function () {
  'use strict';

  const PD = window.PD;
  PD.views = PD.views || {};

  // Fortschritt als kleine Punktleiste (4 Stationen)
  function progress(p) {
    const stage = PD.status(p.status).stage;
    return `<ol class="mini-progress" aria-label="Fortschritt: ${PD.ui.esc(PD.status(p.status).label)}">${PD.ui.FLOW.map((id, i) =>
      `<li class="${stage > i ? 'done' : stage === i ? 'current' : ''}" title="${PD.ui.esc(PD.ui.MODULES[id].verb)}"><span class="sr-only">${PD.ui.esc(PD.ui.MODULES[id].verb)}</span></li>`).join('')}</ol>`;
  }

  // Was ist seit der Meldung passiert?
  function news(p) {
    const parts = [];
    if (p.comments.length) parts.push(`${p.comments.length} Kommentare`);
    if (p.steps.length) parts.push(`${p.steps.length} Schritte kartiert`);
    if (p.proposals.length) parts.push(`${p.proposals.length} Vorschläge`);
    const last = (p.impact && p.impact.updates.length) ? p.impact.updates[p.impact.updates.length - 1] : null;
    return { parts, last };
  }

  function myCard(p) {
    const { icon, esc, statusChip, deptChip, topicChip, thumbs, participants, relDate, hours } = PD.ui;
    const n = news(p);
    return `<article class="card mine-card">
      <div class="mine-card-main">
        <div class="row">${statusChip(p.status)}<span class="small muted">gemeldet ${relDate(p.createdAt)}</span><span class="spacer"></span>${progress(p)}</div>
        <h3><a href="#/report/${p.id}">${esc(p.title)}</a></h3>
        <div class="row tags">${deptChip(p.department)}${topicChip(p.topic)}</div>
        <p class="small muted" style="margin:8px 0 0">${icon('clock')} ≈ ${hours(PD.hoursPerYear(p, PD.currentMinutes(p)))} Aufwand/Jahr
          ${n.parts.length ? ` · ${icon('sparkles')} ${esc(n.parts.join(' · '))}` : ' · noch keine Reaktionen'}</p>
        ${n.last ? `<p class="mine-update">${icon('bell')}<span><strong>Neuestes Update:</strong> ${esc(n.last.text)}</span></p>` : ''}
        <div class="row" style="margin-top:10px">${participants(p, 5)}</div>
      </div>
      <div class="mine-card-side">${thumbs(p, true)}</div>
    </article>`;
  }

  PD.views.mine = function () {
    const { icon, esc, pageHeader, kpi, sectionHead, empty, statusChip, statusLegend } = PD.ui;
    const st = PD.app.state;
    const mineReports = st.mine.reports.map((id) => PD.app.find(id)).filter(Boolean);
    const involvedIds = new Set([...st.mine.comments, ...st.mine.proposals,
      ...Object.keys(st.mine.votes).filter((k) => k.startsWith('p:')).map((k) => k.slice(2))]);
    mineReports.forEach((p) => involvedIds.delete(p.id));
    const involved = [...involvedIds].map((id) => PD.app.find(id)).filter(Boolean);

    const inProgress = mineReports.filter((p) => !['gemeldet', 'umgesetzt'].includes(p.status)).length;
    const done = mineReports.filter((p) => p.status === 'umgesetzt').length;
    const ups = mineReports.reduce((s, p) => s + p.votes, 0);

    return `
      ${pageHeader({ mod: 'meine', eyebrow: 'Nur für dich sichtbar', title: 'Meine Prozesse',
        lead: 'Alles, was du eingereicht hast – und wo du mitgemacht hast. Andere sehen nur deinen anonymen Tier-Avatar.',
        actions: `<a class="btn btn-accent btn-lg" href="#/report/neu">${icon('plus')}Neuen Prozess melden</a>` })}

      <div class="kpis section">
        ${kpi({ ico: 'send', value: mineReports.length, label: 'eingereicht' })}
        ${kpi({ ico: 'loader', value: inProgress, label: 'in Bearbeitung' })}
        ${kpi({ ico: 'circle-check', value: done, label: 'umgesetzt' })}
        ${kpi({ ico: 'thumbs-up', value: ups, label: 'Daumen hoch für deine Meldungen', highlight: true })}
      </div>

      <section class="section" aria-labelledby="mine-title">
        ${sectionHead({ title: 'Von mir eingereicht', ico: 'folder-heart', bar: true, mod: 'report' }).replace('<h2>', '<h2 id="mine-title">')}
        ${mineReports.length ? `<div class="stack">${mineReports.map(myCard).join('')}</div>`
          : empty({ ico: 'inbox', title: 'Du hast noch nichts gemeldet', text: 'Was kostet dich im Alltag unnötig Zeit?',
            action: `<a class="btn btn-accent" href="#/report/neu">${icon('plus')}Prozess melden</a>` })}
      </section>

      <section class="section" aria-labelledby="inv-title">
        ${sectionHead({ title: 'Hier habe ich mitgemacht', ico: 'hand-heart', sub: 'Bewertet, kommentiert oder Vorschläge eingebracht.', bar: true, mod: 'lab' }).replace('<h2>', '<h2 id="inv-title">')}
        ${involved.length ? `<div class="card"><ul class="link-list">${involved.map((p) => `
          <li><a href="#/report/${p.id}">${esc(p.title)}</a><span class="small muted">${esc(p.department)}</span><span class="spacer"></span>${statusChip(p.status)}</li>`).join('')}</ul></div>`
          : `<p class="muted">Noch nichts – gib bei Meldungen anderer Daumen hoch oder kommentiere.</p>`}
      </section>

      <section class="section">${statusLegend()}</section>`;
  };
})();
