/* Prozess-Detox – Startseite: Begrüßung, Fachbereichs-Filter, Team-Aktivität, Funktionen, Roadmap mit Legende */
(function () {
  'use strict';

  const PD = window.PD;
  PD.views = PD.views || {};

  // Kurze Erklärung der vier Funktionen: Was tue ich – was bekomme ich?
  const FEATURES = [
    { id: 'report', does: 'Du meldest anonym einen Ablauf, der Zeit kostet.', gets: 'Das Problem wird sichtbar – und andere können zustimmen.', cta: 'Prozess melden', href: '#/report/neu' },
    { id: 'mapping', does: 'Ihr zerlegt den Ablauf in Schritte und markiert Hürden.', gets: 'Ihr seht genau, wo Zeit verloren geht (Hotspot).', cta: 'Abläufe ansehen', href: '#/mapping' },
    { id: 'lab', does: 'Ihr entwickelt gemeinsam einen schlankeren Ablauf.', gets: 'Ein Vorher-Nachher-Vergleich mit gesparten Stunden.', cta: 'Ins Lab', href: '#/lab' },
    { id: 'impact', does: 'Verantwortliche priorisieren und setzen um.', gets: 'Transparenz: Was passiert mit den Ideen?', cta: 'Fortschritt sehen', href: '#/impact' },
  ];

  // Roadmap des Innovationsprozesses: Phasen mit Meilenstein und Status
  const PHASES = [
    { mod: 'report', title: 'Melden', ico: 'megaphone', milestone: 'Problem ist beschrieben und bewertet', statuses: ['gemeldet'] },
    { mod: 'mapping', title: 'Kartieren', ico: 'workflow', milestone: 'Ist-Ablauf und Hotspots sind bekannt', statuses: ['analyse'] },
    { mod: 'lab', title: 'Verbessern', ico: 'flask-conical', milestone: 'Mindestens ein besserer Ablauf liegt vor', statuses: ['lab'] },
    { mod: 'impact', title: 'Priorisieren & Umsetzen', ico: 'rocket', milestone: 'Vorschlag ausgewählt, Umsetzung läuft', statuses: ['priorisiert', 'umsetzung'] },
    { mod: 'impact', title: 'Wirkung', ico: 'flag', milestone: 'Zeitersparnis ist erreicht', statuses: ['umgesetzt'], done: true },
  ];

  function roadmap(ps) {
    const { icon, esc } = PD.ui;
    return `<ol class="roadmap">${PHASES.map((ph, i) => {
      const n = ps.filter((p) => ph.statuses.includes(p.status)).length;
      return `<li class="phase${n ? ' is-active' : ''}" data-mod="${i === 4 ? 'impact' : ph.mod}">
        <span class="phase-node" aria-hidden="true">${icon(ph.ico)}</span>
        <span class="phase-step">Phase ${i + 1}</span>
        <h3>${esc(ph.title)}</h3>
        <span class="count">${n ? `${n} ${n === 1 ? 'Prozess' : 'Prozesse'} ${ph.done ? 'abgeschlossen' : 'aktiv'}` : 'derzeit leer'}</span>
        <span class="milestone">${icon('milestone')}<span><strong>Meilenstein:</strong> ${esc(ph.milestone)}</span></span>
      </li>`;
    }).join('')}</ol>`;
  }

  // Fachbereiche als Filter-Chips (mit Anzahl Meldungen)
  function deptChips() {
    const { icon, esc } = PD.ui;
    const all = PD.app.state.processes;
    const cur = PD.app.state.myDept;
    const chip = (d, label, n, ico) => `<button type="button" class="dept-chip${cur === d ? ' on' : ''}" data-action="set-dept" data-dept="${esc(d)}" aria-pressed="${cur === d}">
      ${icon(ico)}${esc(label)}<span class="n">${n}</span></button>`;
    return `<div class="dept-chips" role="group" aria-label="Nach Fachbereich anzeigen">
      ${chip('', 'Alle', all.length, 'layout-grid')}
      ${PD.DEPARTMENTS.map((d) => chip(d, d, all.filter((p) => p.department === d).length, PD.DEPARTMENT_ICONS[d] || 'building-2')).join('')}</div>`;
  }

  PD.views.overview = function () {
    const { icon, esc, hours, MODULES, kpi, sectionHead, author, statusChip, deptChip, me, displayName, thumbs, activityFeed, statusLegend } = PD.ui;
    const dept = PD.app.state.myDept;
    const ps = PD.app.inDept(PD.app.state.processes);
    const lost = ps.reduce((s, p) => s + PD.hoursPerYear(p, PD.currentMinutes(p)), 0);
    const saved = ps.filter((p) => p.status === 'umgesetzt').reduce((s, p) => s + PD.savedHours(p, PD.leadProposal(p)), 0);
    const prios = PD.priorities(ps);
    const top = ps.filter((p) => prios[p.id] && p.status !== 'umgesetzt').sort((a, b) => prios[b.id].score - prios[a.id].score).slice(0, 3);
    const recent = ps.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4);

    return `
      <section class="hero" aria-labelledby="hero-title">
        <p class="eyebrow">${icon('hand')}Hallo, ${esc(displayName(me()))}</p>
        <h1 id="hero-title">Was hält dich heute von der eigentlichen Arbeit ab?</h1>
        <p class="lead">Prozess-Detox macht umständliche Abläufe sichtbar – und hilft euch, sie gemeinsam zu verbessern.</p>
        <div class="hero-actions">
          <a class="btn btn-accent btn-lg" href="#/report/neu">${icon('megaphone')}Prozess melden</a>
          <a class="btn btn-outline-light btn-lg" href="#/meine">${icon('folder-heart')}Meine Prozesse</a>
        </div>
        <div class="hero-principles">
          <span>${icon('shield-check')}100 % anonym</span>
          <span>${icon('users')}Fachbereichsübergreifend</span>
          <span>${icon('timer')}Ersparnis messbar</span>
        </div>
      </section>

      <section class="section" aria-labelledby="dept-title">
        ${sectionHead({ title: dept ? `Dein Fachbereich: ${dept}` : 'Alle Fachbereiche', ico: 'building-2', sub: 'Wähle einen Fachbereich, um nur dessen Prozesse zu sehen. Die Auswahl gilt auch für die Meldungen.', bar: true, mod: 'overview' }).replace('<h2>', '<h2 id="dept-title">')}
        ${deptChips()}
        <div class="kpis" style="margin-top:16px">
          ${kpi({ ico: 'megaphone', value: ps.length, label: 'gemeldete Prozesse' })}
          ${kpi({ ico: 'clock', value: hours(lost), label: 'Aufwand pro Jahr sichtbar gemacht' })}
          ${kpi({ ico: 'lightbulb', value: ps.reduce((s, p) => s + p.proposals.length, 0), label: 'Verbesserungsvorschläge' })}
          ${kpi({ ico: 'trending-up', value: hours(saved), label: 'pro Jahr bereits eingespart', highlight: true })}
        </div>
      </section>

      <section class="section grid grid-2">
        <div class="card" data-mod="report">
          ${sectionHead({ title: 'Aktivität im Team', ico: 'activity', sub: 'Was Kolleg:innen gerade tun – anonym.', mod: 'report' })}
          ${activityFeed(ps, 7)}
        </div>
        <div class="card" data-mod="report">
          ${sectionHead({ title: 'Neu im Forum', ico: 'messages-square', action: `<a class="small" href="#/report">Alle ansehen</a>`, mod: 'report' })}
          ${recent.length ? `<ul class="thread">${recent.map((p) => `
            <li class="mini-thread">
              <div>
                ${author(p)}
                <a href="#/report/${p.id}" class="mini-title">${esc(p.title)}</a>
                <div class="row" style="margin-top:6px">${deptChip(p.department)}${statusChip(p.status)}</div>
              </div>
              ${thumbs(p, true)}
            </li>`).join('')}</ul>` : '<p class="muted">In diesem Fachbereich wurde noch nichts gemeldet.</p>'}
        </div>
      </section>

      <section class="section" aria-labelledby="how-title">
        ${sectionHead({ title: 'So funktioniert Prozess-Detox', ico: 'compass', sub: 'Vier Werkzeuge – ein Ziel: weniger Bürokratie.', bar: true, mod: 'overview' }).replace('<h2>', '<h2 id="how-title">')}
        <div class="grid grid-4">${FEATURES.map((f) => {
          const m = MODULES[f.id];
          return `<a class="card card--interactive feature${f.id === 'report' ? ' feature--featured' : ''}" data-mod="${f.id}" href="${f.href}">
            ${f.id === 'report' ? '<span class="feature-flag">Hier starten</span>' : ''}
            <span class="feature-icon" aria-hidden="true">${icon(m.icon)}</span>
            <h3>${esc(m.title)}</h3>
            <dl><div><dt>Was du tust</dt><dd>${esc(f.does)}</dd></div><div><dt>Was du bekommst</dt><dd>${esc(f.gets)}</dd></div></dl>
            <span class="go">${esc(f.cta)}${icon('arrow-right')}</span>
          </a>`;
        }).join('')}</div>
      </section>

      <section class="section" aria-labelledby="road-title">
        ${sectionHead({ title: 'Roadmap: Vom Ärgernis zur Wirkung', ico: 'route', sub: 'Jeder gemeldete Prozess durchläuft diese Phasen. Farbig = dort sind gerade Prozesse unterwegs.', bar: true, mod: 'mapping' }).replace('<h2>', '<h2 id="road-title">')}
        <div class="card">${roadmap(ps)}${statusLegend(true)}</div>
      </section>

      <section class="section">
        <div class="card" data-mod="impact">
          ${sectionHead({ title: 'Top-Prioritäten', ico: 'trophy', action: `<a class="small" href="#/impact">Impact Tracker</a>`, mod: 'impact' })}
          ${top.length ? `<ol class="thread" style="list-style:none">${top.map((p, i) => `
            <li class="row" style="align-items:flex-start;flex-wrap:nowrap">
              <span class="rank" aria-hidden="true">${i + 1}</span>
              <div><a href="#/impact/${p.id}" style="font-weight:700;color:var(--c-dark);text-decoration:none">${esc(p.title)}</a>
                <div class="small muted">Score ${prios[p.id].score} · spart ca. ${hours(prios[p.id].saved)} pro Jahr</div></div>
            </li>`).join('')}</ol>`
            : '<p class="muted">Sobald es Verbesserungsvorschläge gibt, erscheinen hier die wichtigsten.</p>'}
        </div>
      </section>`;
  };
})();
