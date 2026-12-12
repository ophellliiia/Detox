/*
 * Prozess-Detox – Oberfläche.
 * Eine kleine Single-Page-App ohne Frameworks:
 *  - Die Adresse nach dem "#" bestimmt die Seite (z. B. #/mapping/abc123).
 *  - Jede Seite ist eine Funktion view...(), die HTML als Text zurückgibt.
 *  - Klicks und Formulare werden zentral über data-action / data-form behandelt.
 */
(function () {
  'use strict';

  const PD = window.PD;
  const app = document.getElementById('app');
  const roleSelect = document.getElementById('role-select');

  let state = PD.load();
  const ui = {
    filters: { q: '', dept: '', status: '', sort: 'neu' },
    selectedStep: null, // im Mapping ausgewählter Schritt
    draft: null,        // Vorschlag, der gerade im Lab bearbeitet wird
  };

  const MODULES = [
    { id: 'report', nr: '01', title: 'Process Report', verb: 'Melden',
      desc: 'Mitarbeitende reichen einen problematischen Prozess ein – anonym und in zwei Minuten.' },
    { id: 'mapping', nr: '02', title: 'Process Mapping', verb: 'Kartieren',
      desc: 'Der bestehende Ablauf wird Schritt für Schritt sichtbar. Problemstellen werden markiert.' },
    { id: 'lab', nr: '03', title: 'Process Lab', verb: 'Verbessern',
      desc: 'Gemeinsam einen schlankeren Ablauf entwickeln und Vorschläge direkt vergleichen.' },
    { id: 'impact', nr: '04', title: 'Impact Tracker', verb: 'Umsetzen',
      desc: 'Vorschläge werden nachvollziehbar priorisiert und ihre Umsetzung verfolgt.' },
  ];

  // ---------- Hilfsfunktionen ----------
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Math.round(n).toLocaleString('de-DE');
  const hours = (h) => `${fmt(h)} h`;

  function relDate(iso) {
    const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
    if (d <= 0) return 'heute';
    if (d === 1) return 'gestern';
    if (d < 30) return `vor ${d} Tagen`;
    return new Date(iso).toLocaleDateString('de-DE');
  }
  function dateLabel(value) {
    if (!value) return '–';
    const d = new Date(value);
    return isNaN(d) ? '–' : d.toLocaleDateString('de-DE');
  }
  const isLead = () => state.role === 'verantwortliche';
  const findProcess = (id) => state.processes.find((p) => p.id === id);
  const stageOf = (p) => PD.status(p.status).stage;
  const authorFrom = (fd) => String(fd.get('author') || '').trim().slice(0, 40) || 'Anonym';
  const text = (fd, name) => String(fd.get(name) || '').trim();

  function save() {
    if (!PD.save(state)) toast('Speichern nicht möglich – ist der Browser-Speicher voll oder gesperrt?');
  }
  function commit() { save(); render(); }

  let toastTimer;
  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
  }

  // ---------- Kleine Bausteine ----------
  const statusChip = (id) => `<span class="chip status status-${id}">${esc(PD.status(id).label)}</span>`;
  const deptChip = (d) => `<span class="chip chip-dept">${esc(d)}</span>`;
  const markChip = (type, count) => `<span class="chip mark mark-${type}" title="${esc(PD.MARK_TYPES[type].hint)}"><span class="dot"></span>${esc(PD.MARK_TYPES[type].label)}${count != null ? ` ${count}` : ''}</span>`;
  const effortChip = (e) => `<span class="chip">Aufwand: ${esc((PD.EFFORTS[e] || PD.EFFORTS.mittel).label)}</span>`;

  function voteBtn(key, count, label) {
    const on = !!state.mine.votes[key];
    return `<button class="vote-btn ${on ? 'voted' : ''}" data-action="vote" data-key="${key}" data-label="${esc(label)}" aria-pressed="${on}">
      <span aria-hidden="true">▲</span> <span class="count">${count}</span> ${esc(label)}</button>`;
  }

  function stepMarks(s) {
    return Object.keys(PD.MARK_TYPES).filter((t) => s.marks[t] > 0).map((t) => markChip(t, s.marks[t])).join('');
  }

  function journey(p, here) {
    const stage = stageOf(p);
    const sub = [
      `Gemeldet ${relDate(p.createdAt)}`,
      p.steps.length ? `${p.steps.length} Schritte` : 'Noch nicht kartiert',
      p.proposals.length ? `${p.proposals.length} Vorschläge` : 'Noch keine Vorschläge',
      PD.status(p.status).label,
    ];
    return `<nav class="journey" aria-label="Stationen dieses Prozesses">${MODULES.map((m, i) => {
      const cls = [stage > i ? 'done' : '', stage === i ? 'current-stage' : '', m.id === here ? 'here' : ''].join(' ');
      return `<a class="${cls}" href="#/${m.id}/${p.id}" ${m.id === here ? 'aria-current="page"' : ''}>
        <strong>${m.nr} ${esc(m.verb)}</strong><span>${esc(sub[i])}</span></a>`;
    }).join('')}</nav>`;
  }

  function comments(list, target) {
    return `
      ${list.length ? `<ul class="comments">${list.map((c) => `
        <li><div class="who">${esc(c.author)} · ${relDate(c.createdAt)}</div>${esc(c.text)}</li>`).join('')}</ul>`
        : '<p class="muted small">Noch keine Kommentare.</p>'}
      <form class="comment-form stack" data-form="comment" data-target="${target}" novalidate>
        <div class="field">
          <label for="c-${target}">Kommentar schreiben</label>
          <textarea id="c-${target}" name="text" maxlength="1000" placeholder="Was ist deine Erfahrung damit?"></textarea>
        </div>
        <div class="row">
          <input type="text" name="author" maxlength="40" placeholder="Name (optional – leer = anonym)" aria-label="Name, optional" style="flex:1;min-width:180px">
          <button class="btn btn-secondary" type="submit">Senden</button>
        </div>
      </form>`;
  }

  function notFound() {
    return `<div class="empty"><h3>Seite nicht gefunden</h3>
      <p class="muted">Dieser Prozess existiert nicht (mehr).</p><a class="btn btn-primary" href="#/">Zur Startseite</a></div>`;
  }

  // =========================================================
  // Startseite
  // =========================================================
  function viewOverview() {
    const ps = state.processes;
    const lost = ps.reduce((s, p) => s + PD.hoursPerYear(p, PD.currentMinutes(p)), 0);
    const saved = ps.filter((p) => p.status === 'umgesetzt').reduce((s, p) => s + PD.savedHours(p, PD.leadProposal(p)), 0);
    const prios = PD.priorities(ps);
    const top = ps.filter((p) => prios[p.id] && p.status !== 'umgesetzt')
      .sort((a, b) => prios[b.id].score - prios[a.id].score).slice(0, 3);
    const recent = ps.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4);
    const meta = {
      report: `${ps.length} Meldungen`,
      mapping: `${ps.filter((p) => p.steps.length).length} Abläufe kartiert`,
      lab: `${ps.reduce((s, p) => s + p.proposals.length, 0)} Vorschläge`,
      impact: `${ps.filter((p) => ['umsetzung', 'umgesetzt'].includes(p.status)).length} in Umsetzung oder umgesetzt`,
    };

    return `
      <section class="hero">
        <div>
          <p class="eyebrow">Innovationswerkzeug · Nordlicht GmbH</p>
          <h1>Weniger Bürokratie.<br>Mehr Zeit für echte Arbeit.</h1>
          <p class="lead">Melde anonym, was dich ausbremst. Macht Abläufe gemeinsam sichtbar, entwickelt bessere Wege über Abteilungsgrenzen hinweg – und verfolgt, was sich wirklich verändert.</p>
          <div class="hero-actions">
            <a class="btn btn-light" href="#/report/neu">Prozess melden</a>
            <a class="btn btn-outline-light" href="#/impact">Was schon passiert</a>
          </div>
        </div>
        <div class="hero-stats">
          <div class="hero-stat"><strong>${ps.length}</strong><span>gemeldete Prozesse</span></div>
          <div class="hero-stat"><strong>${hours(lost)}</strong><span>Zeitaufwand pro Jahr sichtbar gemacht</span></div>
          <div class="hero-stat"><strong>${hours(saved)}</strong><span>pro Jahr eingespart durch umgesetzte Ideen</span></div>
        </div>
      </section>

      <section class="section">
        <div class="section-head"><div><h2>In vier Schritten zum besseren Prozess</h2>
          <p class="muted">Jeder gemeldete Prozess durchläuft diese Stationen.</p></div></div>
        <div class="grid grid-4">${MODULES.map((m) => `
          <a class="card card-link module-card" href="#/${m.id}">
            <span class="module-nr">${m.nr} · ${esc(m.verb)}</span>
            <h3>${esc(m.title)}</h3>
            <p>${esc(m.desc)}</p>
            <span class="module-meta">${esc(meta[m.id])} →</span>
          </a>`).join('')}
        </div>
      </section>

      <section class="section grid grid-2">
        <div class="card">
          <div class="section-head"><h2>Zuletzt gemeldet</h2><a href="#/report" class="small">Alle ansehen</a></div>
          <ul class="list">${recent.map((p) => `
            <li><a href="#/report/${p.id}">${esc(p.title)}</a>
              <div class="row small muted" style="margin-top:4px">${deptChip(p.department)} ${statusChip(p.status)} · ${relDate(p.createdAt)}</div></li>`).join('')}
          </ul>
        </div>
        <div class="card">
          <div class="section-head"><h2>Top-Prioritäten</h2><a href="#/impact" class="small">Zum Impact Tracker</a></div>
          ${top.length ? `<ul class="list">${top.map((p, i) => `
            <li><a href="#/impact/${p.id}">${i + 1}. ${esc(p.title)}</a>
              <div class="small muted" style="margin-top:4px">Score ${prios[p.id].score} · spart ca. ${hours(prios[p.id].saved)} pro Jahr</div></li>`).join('')}</ul>`
            : '<p class="muted">Sobald es Verbesserungsvorschläge gibt, erscheinen hier die wichtigsten.</p>'}
        </div>
      </section>`;
  }

  // =========================================================
  // 01 Process Report
  // =========================================================
  function viewReportList() {
    const f = ui.filters;
    return `
      <div class="module-intro">
        <div><p class="eyebrow">01 · Process Report</p><h1>Gemeldete Prozesse</h1>
          <p>Hier landen alle Abläufe, die Zeit kosten oder unnötig kompliziert sind. Stimme mit „Betrifft mich auch“ ab, damit sichtbar wird, was viele bremst.</p></div>
        <a class="btn btn-primary" href="#/report/neu">+ Prozess melden</a>
      </div>
      <div class="filters" role="search">
        <input class="search" type="search" data-filter="q" value="${esc(f.q)}" placeholder="Suchen, z. B. „Rechnung“" aria-label="Meldungen durchsuchen">
        <select data-filter="dept" aria-label="Nach Abteilung filtern">
          <option value="">Alle Abteilungen</option>
          ${PD.DEPARTMENTS.map((d) => `<option ${f.dept === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}
        </select>
        <select data-filter="status" aria-label="Nach Status filtern">
          <option value="">Alle Status</option>
          ${PD.STATUSES.map((s) => `<option value="${s.id}" ${f.status === s.id ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
        </select>
        <select data-filter="sort" aria-label="Sortierung">
          <option value="neu" ${f.sort === 'neu' ? 'selected' : ''}>Neueste zuerst</option>
          <option value="stimmen" ${f.sort === 'stimmen' ? 'selected' : ''}>Meiste Stimmen</option>
          <option value="zeit" ${f.sort === 'zeit' ? 'selected' : ''}>Größter Zeitverlust</option>
        </select>
      </div>
      <div id="report-results">${reportResults()}</div>`;
  }

  function reportResults() {
    const f = ui.filters;
    const q = f.q.trim().toLowerCase();
    const list = state.processes.filter((p) =>
      (!f.dept || p.department === f.dept) &&
      (!f.status || p.status === f.status) &&
      (!q || (p.title + ' ' + p.description).toLowerCase().includes(q)));
    const lostOf = (p) => PD.hoursPerYear(p, PD.currentMinutes(p));
    list.sort((a, b) => f.sort === 'stimmen' ? b.votes - a.votes
      : f.sort === 'zeit' ? lostOf(b) - lostOf(a)
        : b.createdAt.localeCompare(a.createdAt));
    if (!list.length) {
      return `<div class="empty"><h3>Keine Meldungen gefunden</h3>
        <p class="muted">Passe die Filter an – oder melde den Prozess als Erste:r.</p>
        <a class="btn btn-primary" href="#/report/neu">Prozess melden</a></div>`;
    }
    return `<p class="muted small">${list.length} ${list.length === 1 ? 'Meldung' : 'Meldungen'}</p>
      <div class="grid grid-3">${list.map((p) => `
      <article class="card report-card">
        <div class="row">${deptChip(p.department)} ${statusChip(p.status)}</div>
        <h3><a href="#/report/${p.id}">${esc(p.title)}</a></h3>
        <p class="clamp">${esc(p.description)}</p>
        <div class="meta">
          <span>${esc(PD.FREQUENCIES[p.frequency].label)}</span>
          <span>≈ ${hours(lostOf(p))} Aufwand/Jahr</span>
          <span>${p.comments.length} Kommentare</span>
        </div>
        <div class="row">${voteBtn('p:' + p.id, p.votes, 'Betrifft mich auch')}
          <span class="spacer"></span><span class="small muted">${esc(p.author)} · ${relDate(p.createdAt)}</span></div>
      </article>`).join('')}</div>`;
  }

  function viewReportNew() {
    return `
      <a class="back" href="#/report">← Zurück zu allen Meldungen</a>
      <div class="module-intro"><div><p class="eyebrow">01 · Process Report</p><h1>Prozess melden</h1>
        <p>Beschreibe kurz, was dich ausbremst. Schätzungen reichen völlig – es geht darum, das Problem sichtbar zu machen.</p></div></div>
      <form class="card" data-form="report" novalidate>
        <div class="form-grid">
          <div class="field field-full">
            <label for="r-title">Welcher Prozess? <span class="req">*</span></label>
            <input id="r-title" name="title" type="text" maxlength="100" placeholder="z. B. Reisekostenabrechnung" required>
          </div>
          <div class="field">
            <label for="r-dept">Abteilung, die den Prozess verantwortet <span class="req">*</span></label>
            <select id="r-dept" name="department" required>
              <option value="">Bitte wählen</option>
              ${PD.DEPARTMENTS.map((d) => `<option>${esc(d)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="r-freq">Wie oft kommt er vor?</label>
            <select id="r-freq" name="frequency">
              ${Object.entries(PD.FREQUENCIES).map(([k, v]) => `<option value="${k}" ${k === 'monatlich' ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}
            </select>
          </div>
          <div class="field field-full">
            <label for="r-desc">Was ist das Problem? <span class="req">*</span></label>
            <textarea id="r-desc" name="description" maxlength="2000" placeholder="Was läuft ab, was nervt, wo geht Zeit verloren?" required></textarea>
          </div>
          <div class="field">
            <label for="r-min">Zeitaufwand pro Durchlauf (Minuten)</label>
            <input id="r-min" name="minutes" type="number" min="1" max="10000" step="1" value="30" inputmode="numeric">
            <span class="hint">Grobe Schätzung reicht.</span>
          </div>
          <div class="field">
            <label for="r-aff">Wie viele Personen machen das?</label>
            <input id="r-aff" name="affected" type="number" min="1" max="100000" step="1" value="10" inputmode="numeric">
            <span class="hint">Ungefähr, im ganzen Unternehmen.</span>
          </div>
          <div class="field field-full">
            <label for="r-author">Dein Name (optional)</label>
            <input id="r-author" name="author" type="text" maxlength="40" placeholder="Leer lassen, um anonym zu melden">
            <div class="anon-hint"><span aria-hidden="true">🔒</span><span>Ohne Namen erscheint deine Meldung als „Anonym“. Bitte nenne keine Namen von Kolleg:innen – es geht um Abläufe, nicht um Personen.</span></div>
          </div>
        </div>
        <div class="form-actions">
          <a class="btn btn-ghost" href="#/report">Abbrechen</a>
          <button class="btn btn-primary" type="submit">Meldung absenden</button>
        </div>
      </form>`;
  }

  function viewReportDetail(id) {
    const p = findProcess(id);
    if (!p) return notFound();
    const freq = PD.FREQUENCIES[p.frequency];
    const stage = stageOf(p);
    const next = stage <= 1
      ? { title: 'Nächster Schritt: Ablauf kartieren', text: 'Zerlegt den Prozess in einzelne Schritte und markiert, wo es hakt.', href: `#/mapping/${p.id}`, label: 'Zum Process Mapping' }
      : stage === 2
        ? { title: 'Im Process Lab', text: 'Für diesen Prozess werden gerade Verbesserungen entwickelt. Mach mit!', href: `#/lab/${p.id}`, label: 'Zum Process Lab' }
        : { title: 'Im Impact Tracker', text: 'Hier siehst du, wie weit die Umsetzung ist.', href: `#/impact/${p.id}`, label: 'Umsetzung ansehen' };

    return `
      <a class="back" href="#/report">← Alle Meldungen</a>
      ${journey(p, 'report')}
      <div class="layout-side">
        <div>
          <article class="card">
            <div class="row">${deptChip(p.department)} ${statusChip(p.status)}</div>
            <h1 style="margin-top:10px">${esc(p.title)}</h1>
            <p class="muted small">Gemeldet von ${esc(p.author)} · ${relDate(p.createdAt)}</p>
            <p>${esc(p.description)}</p>
            <div class="facts">
              <div class="fact"><span>Häufigkeit</span><strong>${esc(freq.label)}</strong></div>
              <div class="fact"><span>Zeit pro Durchlauf</span><strong>${fmt(PD.currentMinutes(p))} Min.</strong></div>
              <div class="fact"><span>Betroffene</span><strong>ca. ${fmt(p.affected)} Personen</strong></div>
              <div class="fact"><span>Aufwand pro Jahr</span><strong>≈ ${hours(PD.hoursPerYear(p, PD.currentMinutes(p)))}</strong></div>
            </div>
            ${voteBtn('p:' + p.id, p.votes, 'Betrifft mich auch')}
          </article>
          <section class="card">
            <h2>Kommentare (${p.comments.length})</h2>
            ${comments(p.comments, 'p:' + p.id)}
          </section>
        </div>
        <aside class="next-step">
          <h3>${esc(next.title)}</h3>
          <p>${esc(next.text)}</p>
          <a class="btn btn-light" href="${next.href}">${esc(next.label)} →</a>
        </aside>
      </div>`;
  }

  // =========================================================
  // 02 Process Mapping
  // =========================================================
  function viewMappingList() {
    const list = state.processes.slice().sort((a, b) => stageOf(a) - stageOf(b) || b.votes - a.votes);
    return `
      <div class="module-intro"><div><p class="eyebrow">02 · Process Mapping</p><h1>Abläufe sichtbar machen</h1>
        <p>Wähle einen Prozess. Beschreibe Schritt für Schritt, wie er heute abläuft, und markiere, wo es Engpässe, Wartezeiten oder Doppelarbeit gibt.</p></div></div>
      <div class="grid grid-3">${list.map((p) => {
        const marks = p.steps.reduce((s, st) => s + PD.markTotal(st), 0);
        const hot = PD.hotspot(p);
        return `<a class="card card-link report-card" href="#/mapping/${p.id}">
          <div class="row">${deptChip(p.department)} ${statusChip(p.status)}</div>
          <h3>${esc(p.title)}</h3>
          <div class="meta">${p.steps.length
            ? `<span>${p.steps.length} Schritte</span><span>${fmt(PD.sumMinutes(p.steps))} Min.</span><span>${marks} Markierungen</span>`
            : '<span>Noch nicht kartiert – hilf mit!</span>'}</div>
          ${hot ? `<p class="small" style="margin:0">Hotspot: <strong>${esc(hot.label)}</strong></p>` : ''}
        </a>`;
      }).join('')}</div>`;
  }

  function viewMappingDetail(id) {
    const p = findProcess(id);
    if (!p) return notFound();
    const marks = p.steps.reduce((s, st) => s + PD.markTotal(st), 0);
    const hot = PD.hotspot(p);
    const selected = p.steps.find((s) => s.id === ui.selectedStep);

    const flow = p.steps.length ? `
      <div class="flow-wrap"><ol class="flow">
        <li class="flow-end">Start</li>
        ${p.steps.map((s, i) => {
          const total = PD.markTotal(s);
          const heat = total === 0 ? 0 : total < 5 ? 1 : total < 10 ? 2 : 3;
          return `<li class="flow-arrow" aria-hidden="true"></li>
          <li><button class="step heat-${heat} ${selected && selected.id === s.id ? 'selected' : ''}" data-action="select-step" data-step="${s.id}" aria-label="Schritt ${i + 1}: ${esc(s.label)} – auswählen zum Markieren">
            <span class="step-nr">SCHRITT ${i + 1}</span>
            <span class="step-label">${esc(s.label)}</span>
            <span class="step-meta">${esc(s.role || '–')} · ${fmt(s.minutes)} Min.</span>
            <span class="step-marks">${stepMarks(s)}</span>
          </button></li>`;
        }).join('')}
        <li class="flow-arrow" aria-hidden="true"></li>
        <li class="flow-end">Ende</li>
      </ol></div>`
      : `<div class="empty"><h3>Noch kein Ablauf erfasst</h3><p class="muted">Beschreibe unten den ersten Schritt – z. B. „Formular ausfüllen“.</p></div>`;

    return `
      <a class="back" href="#/mapping">← Alle Abläufe</a>
      ${journey(p, 'mapping')}
      <div class="page-head"><h1>${esc(p.title)}</h1><div class="row">${deptChip(p.department)} ${statusChip(p.status)}</div></div>
      <div class="stats">
        <div class="stat"><strong>${p.steps.length}</strong><span>Schritte</span></div>
        <div class="stat"><strong>${fmt(PD.currentMinutes(p))} Min.</strong><span>pro Durchlauf${p.steps.length ? '' : ' (Schätzung)'}</span></div>
        <div class="stat"><strong>${marks}</strong><span>Markierungen</span></div>
        <div class="stat highlight"><strong>${hours(PD.hoursPerYear(p, PD.currentMinutes(p)))}</strong><span>Aufwand pro Jahr</span></div>
      </div>
      ${hot ? `<div class="hotspot"><strong>Hotspot:</strong><span>„${esc(hot.label)}“ wurde ${PD.markTotal(hot)}-mal markiert.</span></div>` : ''}

      <section class="card">
        <div class="section-head"><div><h2>Ist-Ablauf</h2>
          <p class="muted small">${p.steps.length ? 'Klicke auf einen Schritt, um ihn zu markieren oder zu kommentieren. Alles anonym.' : ''}</p></div></div>
        <div class="legend">${Object.keys(PD.MARK_TYPES).map((t) => markChip(t)).join('')}</div>
        ${flow}
        ${selected ? stepPanel(p, selected) : ''}
      </section>

      <section class="card">
        <h2>Schritt hinzufügen</h2>
        <form data-form="add-step" data-process="${p.id}" novalidate>
          <div class="form-grid">
            <div class="field"><label for="s-label">Was passiert? <span class="req">*</span></label>
              <input id="s-label" name="label" type="text" maxlength="80" placeholder="z. B. Unterschrift einholen"></div>
            <div class="field"><label for="s-role">Wer macht das?</label>
              <input id="s-role" name="role" type="text" maxlength="40" placeholder="z. B. Teamleitung" list="roles"></div>
            <div class="field"><label for="s-min">Dauer (Minuten)</label>
              <input id="s-min" name="minutes" type="number" min="0" max="10000" step="1" value="10" inputmode="numeric"></div>
          </div>
          <datalist id="roles">${['Mitarbeitende', 'Teamleitung', 'Abteilungsleitung', 'HR', 'IT', 'Buchhaltung', 'Einkauf', 'System']
            .map((r) => `<option value="${r}">`).join('')}</datalist>
          <div class="form-actions"><button class="btn btn-primary" type="submit">Schritt anhängen</button></div>
        </form>
      </section>

      <div class="form-actions">
        <a class="btn btn-primary" href="#/lab/${p.id}">Weiter zum Process Lab →</a>
      </div>`;
  }

  function stepPanel(p, s) {
    const i = p.steps.indexOf(s);
    return `
      <div class="card step-panel" id="step-panel">
        <div class="row">
          <h3 style="margin:0">Schritt ${i + 1}: ${esc(s.label)}</h3>
          <span class="spacer"></span>
          <button class="btn btn-icon btn-ghost" data-action="move-step" data-dir="-1" data-step="${s.id}" ${i === 0 ? 'disabled' : ''} aria-label="Nach links verschieben">←</button>
          <button class="btn btn-icon btn-ghost" data-action="move-step" data-dir="1" data-step="${s.id}" ${i === p.steps.length - 1 ? 'disabled' : ''} aria-label="Nach rechts verschieben">→</button>
          <button class="btn btn-small btn-danger" data-action="remove-step" data-step="${s.id}">Entfernen</button>
          <button class="btn btn-small btn-ghost" data-action="select-step" data-step="${s.id}">Schließen</button>
        </div>
        <p class="muted small" style="margin-top:4px">${esc(s.role || '–')} · ${fmt(s.minutes)} Min.</p>
        <div class="label">Was ist hier das Problem? <span class="muted small">(Mehrfachauswahl, nochmal klicken nimmt zurück)</span></div>
        <div class="mark-buttons">${Object.entries(PD.MARK_TYPES).map(([t, m]) => {
          const on = !!state.mine.marks[s.id + ':' + t];
          return `<button class="mark-btn mark-${t} ${on ? 'on' : ''}" data-action="toggle-mark" data-step="${s.id}" data-type="${t}" aria-pressed="${on}" title="${esc(m.hint)}">
            <span class="dot"></span>${esc(m.label)} · ${s.marks[t]}</button>`;
        }).join('')}</div>
        <div class="label">Notizen zu diesem Schritt</div>
        ${comments(s.notes, 's:' + s.id)}
      </div>`;
  }

  // =========================================================
  // 03 Process Lab
  // =========================================================
  function viewLabList() {
    const list = state.processes.slice().sort((a, b) => (b.status === 'lab') - (a.status === 'lab') || stageOf(a) - stageOf(b));
    return `
      <div class="module-intro"><div><p class="eyebrow">03 · Process Lab</p><h1>Gemeinsam bessere Abläufe entwickeln</h1>
        <p>Nimm den Ist-Ablauf als Ausgangspunkt: Schritte streichen, zusammenlegen oder digitalisieren. Der Vorher-Nachher-Vergleich zeigt sofort, wie viel Zeit das spart.</p></div></div>
      <div class="grid grid-3">${list.map((p) => {
        const lead = PD.leadProposal(p);
        return `<a class="card card-link report-card" href="#/lab/${p.id}">
          <div class="row">${deptChip(p.department)} ${statusChip(p.status)}</div>
          <h3>${esc(p.title)}</h3>
          <div class="meta"><span>Ist: ${p.steps.length ? `${p.steps.length} Schritte · ` : ''}${fmt(PD.currentMinutes(p))} Min.</span>
            <span>${p.proposals.length} ${p.proposals.length === 1 ? 'Vorschlag' : 'Vorschläge'}</span></div>
          ${lead ? `<div class="saving">−${hours(PD.savedHours(p, lead))} <small>pro Jahr möglich</small></div>`
            : '<p class="small muted" style="margin:0">Noch keine Idee – entwickle den ersten Vorschlag.</p>'}
        </a>`;
      }).join('')}</div>`;
  }

  function miniFlow(steps) {
    if (!steps.length) return '<p class="muted small">Noch kein Ablauf kartiert.</p>';
    return `<div class="mini-flow">${steps.map((s, i) =>
      `${i ? '<span class="mini-sep" aria-hidden="true">→</span>' : ''}<span class="mini-step ${s.marks && PD.markTotal(s) >= 5 ? 'hot' : ''}">${esc(s.label)}</span>`).join('')}</div>`;
  }

  function viewLabDetail(id) {
    const p = findProcess(id);
    if (!p) return notFound();
    const chosenId = p.impact && p.impact.chosenProposalId;
    const props = p.proposals.slice().sort((a, b) => b.votes - a.votes);
    return `
      <a class="back" href="#/lab">← Alle Prozesse im Lab</a>
      ${journey(p, 'lab')}
      <div class="page-head"><h1>${esc(p.title)}</h1><div class="row">${deptChip(p.department)} ${statusChip(p.status)}</div></div>

      <section class="card">
        <div class="section-head"><h2>Ist-Ablauf</h2><a class="small" href="#/mapping/${p.id}">Im Mapping bearbeiten</a></div>
        ${miniFlow(p.steps)}
        <p class="muted small" style="margin:12px 0 0">${fmt(PD.currentMinutes(p))} Min. pro Durchlauf · ≈ ${hours(PD.hoursPerYear(p, PD.currentMinutes(p)))} Aufwand pro Jahr. Rot = häufig als Problem markiert.</p>
      </section>

      <section class="section">
        <div class="section-head">
          <h2>Verbesserungsvorschläge (${p.proposals.length})</h2>
          <a class="btn btn-primary" href="#/lab/${p.id}/neu">+ Neuen Vorschlag entwickeln</a>
        </div>
        ${props.length ? `<div class="grid grid-2">${props.map((v) => `
          <article class="card proposal-card">
            <div class="row">${effortChip(v.effort)} ${v.id === chosenId ? '<span class="chip prio-hoch">Zur Umsetzung ausgewählt</span>' : ''}</div>
            <h3 style="margin:0"><a href="#/lab/${p.id}/p/${v.id}" style="color:inherit;text-decoration:none">${esc(v.title)}</a></h3>
            <p class="clamp">${esc(v.description)}</p>
            <div class="saving">−${hours(PD.savedHours(p, v))} <small>pro Jahr</small></div>
            <div class="meta"><span>Schritte: ${p.steps.length || '?'} → ${v.steps.length}</span>
              <span>Minuten: ${fmt(PD.currentMinutes(p))} → ${fmt(PD.sumMinutes(v.steps))}</span>
              <span>${v.comments.length} Kommentare</span><span>${esc(v.author)}</span></div>
            <div class="row">${voteBtn('v:' + v.id, v.votes, 'Unterstützen')}<span class="spacer"></span>
              <a class="btn btn-small btn-secondary" href="#/lab/${p.id}/p/${v.id}">Vergleich & Diskussion</a></div>
          </article>`).join('')}</div>`
          : `<div class="empty"><h3>Noch keine Vorschläge</h3><p class="muted">Wie könnte der Ablauf einfacher gehen? Starte mit einer Kopie des Ist-Ablaufs.</p>
             <a class="btn btn-primary" href="#/lab/${p.id}/neu">Ersten Vorschlag entwickeln</a></div>`}
      </section>`;
  }

  function viewProposal(pid, vid) {
    const p = findProcess(pid);
    const v = p && p.proposals.find((x) => x.id === vid);
    if (!v) return notFound();
    const before = PD.currentMinutes(p);
    const after = PD.sumMinutes(v.steps);
    const pct = before ? Math.round(((before - after) / before) * 100) : 0;
    const chosen = p.impact && p.impact.chosenProposalId === v.id;

    return `
      <a class="back" href="#/lab/${p.id}">← Alle Vorschläge zu „${esc(p.title)}“</a>
      ${journey(p, 'lab')}
      <div class="page-head">
        <p class="eyebrow">Vorschlag für: ${esc(p.title)}</p>
        <h1>${esc(v.title)}</h1>
        <div class="row">${effortChip(v.effort)} ${chosen ? '<span class="chip prio-hoch">Zur Umsetzung ausgewählt</span>' : ''}
          <span class="muted small">von ${esc(v.author)} · ${relDate(v.createdAt)}</span></div>
      </div>
      <div class="stats">
        <div class="stat"><strong>${p.steps.length || '?'} → ${v.steps.length}</strong><span>Schritte</span></div>
        <div class="stat"><strong>${fmt(before)} → ${fmt(after)} Min.</strong><span>pro Durchlauf</span></div>
        <div class="stat"><strong>${pct > 0 ? '−' : ''}${Math.abs(pct)} %</strong><span>Zeit pro Durchlauf</span></div>
        <div class="stat highlight"><strong>${hours(PD.savedHours(p, v))}</strong><span>pro Jahr gespart</span></div>
      </div>
      <div class="compare">
        <div class="card compare-col"><h3>Vorher <span class="muted small">${fmt(before)} Min.</span></h3>
          ${p.steps.length ? `<ol>${p.steps.map((s) => `<li><strong>${esc(s.label)}</strong> <span class="muted small">· ${esc(s.role)} · ${fmt(s.minutes)} Min.</span>
            <div class="row" style="margin-top:4px">${stepMarks(s)}</div></li>`).join('')}</ol>`
            : '<p class="muted small">Nicht kartiert – Grundlage ist die Schätzung aus der Meldung.</p>'}
        </div>
        <div class="card compare-col after"><h3>Nachher <span class="muted small">${fmt(after)} Min.</span></h3>
          <ol>${v.steps.map((s) => `<li><strong>${esc(s.label)}</strong> <span class="muted small">· ${esc(s.role)} · ${fmt(s.minutes)} Min.</span></li>`).join('')}</ol>
        </div>
      </div>
      <div class="layout-side section">
        <section class="card">
          <h2>Idee</h2>
          <p>${esc(v.description)}</p>
          <div class="row">${voteBtn('v:' + v.id, v.votes, 'Unterstützen')}</div>
          <h2 style="margin-top:24px">Diskussion (${v.comments.length})</h2>
          ${comments(v.comments, 'v:' + v.id)}
        </section>
        <aside class="card stack">
          <h3>Gemeinsam weiterentwickeln</h3>
          <p class="muted small">Du hast eine bessere Idee? Nimm diesen Vorschlag als Basis und speichere eine neue Version.</p>
          <a class="btn btn-secondary" href="#/lab/${p.id}/neu/${v.id}">Als Basis nutzen</a>
          ${isLead() ? `<hr style="border:0;border-top:1px solid var(--border);width:100%">
            <h3>Für Verantwortliche</h3>
            ${chosen ? '<p class="small">Dieser Vorschlag ist ausgewählt.</p>'
              : `<button class="btn btn-primary" data-action="choose-proposal" data-process="${p.id}" data-proposal="${v.id}">Zur Umsetzung auswählen</button>`}
            <a class="small" href="#/impact/${p.id}">Im Impact Tracker ansehen</a>` : ''}
        </aside>
      </div>`;
  }

  // ---- Vorschlags-Editor ----
  function initDraft(p, base) {
    const key = p.id + '|' + (base ? base.id : '');
    if (ui.draft && ui.draft.key === key) return ui.draft;
    const source = base ? base.steps : p.steps;
    ui.draft = {
      key,
      processId: p.id,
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
    const d = ui.draft;
    const p = findProcess(d.processId);
    const before = PD.currentMinutes(p);
    const after = PD.sumMinutes(d.steps);
    const saved = PD.savedHours(p, { steps: d.steps });
    return `
      <h3>Live-Vergleich</h3>
      <div class="line"><span>Schritte</span><strong>${p.steps.length || '?'} → ${d.steps.length}</strong></div>
      <div class="line"><span>Minuten pro Durchlauf</span><strong>${fmt(before)} → ${fmt(after)}</strong></div>
      <div class="line"><span>Häufigkeit · Betroffene</span><strong>${esc(PD.FREQUENCIES[p.frequency].label)} · ${fmt(p.affected)}</strong></div>
      <div style="margin-top:12px" class="saving">−${hours(saved)} <small>pro Jahr</small></div>
      ${after > before ? '<p class="error-text" style="margin-top:8px">Der neue Ablauf dauert länger als der alte.</p>' : ''}`;
  }

  function viewProposalEditor(pid, baseId) {
    const p = findProcess(pid);
    if (!p) return notFound();
    const base = baseId ? p.proposals.find((x) => x.id === baseId) : null;
    const d = initDraft(p, base);
    const hot = p.steps.filter((s) => PD.markTotal(s) > 0).sort((a, b) => PD.markTotal(b) - PD.markTotal(a)).slice(0, 4);

    return `
      <a class="back" href="#/lab/${p.id}" data-action="discard-draft">← Abbrechen</a>
      <div class="module-intro"><div><p class="eyebrow">03 · Process Lab · ${esc(p.title)}</p>
        <h1>${base ? 'Vorschlag weiterentwickeln' : 'Neuen Ablauf entwickeln'}</h1>
        <p>${base ? `Basis: „${esc(base.title)}“.` : 'Startpunkt ist der heutige Ablauf.'} Streiche, ändere oder ergänze Schritte – rechts siehst du sofort die Wirkung.</p></div></div>
      <div class="editor-layout">
        <form class="card" data-form="proposal" novalidate>
          <div class="form-grid">
            <div class="field field-full"><label for="d-title">Titel der Idee <span class="req">*</span></label>
              <input id="d-title" type="text" maxlength="100" data-draft="title" value="${esc(d.title)}" placeholder="z. B. Digitale Freigabe statt Unterschrift"></div>
            <div class="field field-full"><label for="d-desc">Was ändert sich und warum? <span class="req">*</span></label>
              <textarea id="d-desc" maxlength="2000" data-draft="description" placeholder="Beschreibe die Idee in ein paar Sätzen.">${esc(d.description)}</textarea></div>
            <div class="field"><label for="d-effort">Geschätzter Umsetzungsaufwand</label>
              <select id="d-effort" data-draft="effort">${Object.entries(PD.EFFORTS).map(([k, e]) =>
                `<option value="${k}" ${d.effort === k ? 'selected' : ''}>${esc(e.label)}</option>`).join('')}</select></div>
            <div class="field"><label for="d-author">Dein Name (optional)</label>
              <input id="d-author" type="text" maxlength="40" data-draft="author" value="${esc(d.author)}" placeholder="Leer = anonym"></div>
          </div>

          <h3 style="margin-top:24px">Neuer Ablauf</h3>
          <ol class="step-editor">${d.steps.map((s, i) => `
            <li class="step-row">
              <span class="nr">${i + 1}</span>
              <input type="text" maxlength="80" data-draft="step" data-index="${i}" data-field="label" value="${esc(s.label)}" placeholder="Was passiert?" aria-label="Schritt ${i + 1}: Beschreibung">
              <input class="role-input" type="text" maxlength="40" data-draft="step" data-index="${i}" data-field="role" value="${esc(s.role)}" placeholder="Wer?" aria-label="Schritt ${i + 1}: Wer" list="roles-lab">
              <input class="min-input" type="number" min="0" max="10000" step="1" data-draft="step" data-index="${i}" data-field="minutes" value="${esc(s.minutes)}" aria-label="Schritt ${i + 1}: Minuten" inputmode="numeric">
              <span class="tools">
                <button type="button" class="btn btn-icon btn-ghost" data-action="draft-move" data-index="${i}" data-dir="-1" ${i === 0 ? 'disabled' : ''} aria-label="Nach oben">↑</button>
                <button type="button" class="btn btn-icon btn-ghost" data-action="draft-move" data-index="${i}" data-dir="1" ${i === d.steps.length - 1 ? 'disabled' : ''} aria-label="Nach unten">↓</button>
                <button type="button" class="btn btn-icon btn-danger" data-action="draft-remove" data-index="${i}" aria-label="Schritt entfernen">✕</button>
              </span>
            </li>`).join('')}
          </ol>
          <datalist id="roles-lab">${['Mitarbeitende', 'Teamleitung', 'Abteilungsleitung', 'HR', 'IT', 'Buchhaltung', 'Einkauf', 'System']
            .map((r) => `<option value="${r}">`).join('')}</datalist>
          <button type="button" class="btn btn-ghost btn-small" style="margin-top:12px" data-action="draft-add">+ Schritt hinzufügen</button>
          <div class="form-actions">
            <a class="btn btn-ghost" href="#/lab/${p.id}" data-action="discard-draft">Abbrechen</a>
            <button class="btn btn-primary" type="submit">Vorschlag speichern</button>
          </div>
        </form>
        <aside class="sticky stack">
          <div class="card compare-box" id="draft-compare">${draftCompare()}</div>
          <div class="card">
            <h3>Wo hakt es heute?</h3>
            ${hot.length ? `<ul class="list small">${hot.map((s) => `<li><strong>${esc(s.label)}</strong><div class="row" style="margin-top:4px">${stepMarks(s)}</div></li>`).join('')}</ul>`
              : '<p class="muted small">Noch keine Markierungen im Mapping.</p>'}
            <h3 style="margin-top:12px">Ideen-Anstöße</h3>
            <ul class="tips"><li>Schritt ganz streichen?</li><li>Zwei Schritte zusammenlegen?</li><li>Papier → digital?</li><li>Weniger Freigaben, z. B. erst ab Betrag X?</li><li>Daten nur einmal erfassen?</li></ul>
          </div>
        </aside>
      </div>`;
  }

  // =========================================================
  // 04 Impact Tracker
  // =========================================================
  function viewImpact() {
    const ps = state.processes;
    const prios = PD.priorities(ps);
    const ranked = ps.filter((p) => prios[p.id] && p.status !== 'umgesetzt').sort((a, b) => prios[b.id].score - prios[a.id].score);
    const done = ps.filter((p) => p.status === 'umgesetzt');
    const savedDone = done.reduce((s, p) => s + PD.savedHours(p, PD.leadProposal(p)), 0);
    const potential = ranked.reduce((s, p) => s + prios[p.id].saved, 0);

    return `
      <div class="module-intro"><div><p class="eyebrow">04 · Impact Tracker</p><h1>Priorisieren und umsetzen</h1>
        <p>Welche Ideen bringen am meisten? Die Reihenfolge ergibt sich aus eingesparter Zeit, Zustimmung und Aufwand – nicht aus Bauchgefühl.</p></div></div>
      ${isLead() ? '' : '<p class="notice">Status und Zuständigkeiten pflegen Verantwortliche. Wechsle oben rechts die Ansicht auf „Verantwortliche“, um das auszuprobieren.</p>'}
      <div class="stats section" style="margin-top:20px">
        <div class="stat"><strong>${ps.length}</strong><span>gemeldete Prozesse</span></div>
        <div class="stat"><strong>${ps.filter((p) => p.proposals.length).length}</strong><span>mit Verbesserungsvorschlag</span></div>
        <div class="stat"><strong>${ps.filter((p) => p.status === 'umsetzung').length}</strong><span>in Umsetzung</span></div>
        <div class="stat"><strong>${done.length}</strong><span>umgesetzt</span></div>
        <div class="stat"><strong>${hours(potential)}</strong><span>offenes Potenzial pro Jahr</span></div>
        <div class="stat highlight"><strong>${hours(savedDone)}</strong><span>pro Jahr bereits eingespart</span></div>
      </div>

      <section class="card">
        <h2>Prioritäten-Ranking</h2>
        ${ranked.length ? `<div class="table-wrap"><table>
          <thead><tr><th>#</th><th>Prozess</th><th>Bester Vorschlag</th><th class="num">Einsparung/Jahr</th><th class="num">Stimmen</th><th>Aufwand</th><th>Score</th><th>Priorität</th><th>Status</th></tr></thead>
          <tbody>${ranked.map((p, i) => {
            const r = prios[p.id];
            return `<tr class="clickable" data-href="#/impact/${p.id}">
              <td class="rank">${i + 1}</td>
              <td><a href="#/impact/${p.id}">${esc(p.title)}</a><div class="small muted">${esc(p.department)}</div></td>
              <td class="small">${esc(r.lead.title)}</td>
              <td class="num">${hours(r.saved)}</td>
              <td class="num">${r.votes}</td>
              <td>${esc(PD.EFFORTS[r.lead.effort].label)}</td>
              <td><div class="scorebar"><div class="bar"><span style="width:${r.score}%"></span></div><b>${r.score}</b></div></td>
              <td><span class="chip prio-${r.level}">${r.level[0].toUpperCase() + r.level.slice(1)}</span></td>
              <td>${statusChip(p.status)}</td></tr>`;
          }).join('')}</tbody></table></div>`
          : '<div class="empty"><h3>Noch nichts zu priorisieren</h3><p class="muted">Sobald im Process Lab Vorschläge entstehen, erscheinen sie hier.</p></div>'}
        <details class="explain"><summary>So wird der Score (0–100) berechnet</summary>
          <ul class="tips">
            <li><strong>Nutzen (max. 50):</strong> eingesparte Stunden pro Jahr im Vergleich zur besten Idee.</li>
            <li><strong>Zustimmung (max. 30):</strong> Stimmen für Meldung und Vorschlag im Vergleich zum Spitzenreiter.</li>
            <li><strong>Aufwand (max. 20):</strong> niedrig = 20, mittel = 12, hoch = 5 Punkte.</li>
            <li>Ab 70 Punkten: Priorität hoch, ab 45: mittel.</li>
          </ul></details>
      </section>

      <section class="section">
        <h2>Umsetzungs-Board</h2>
        <div class="board">${PD.STATUSES.map((s) => {
          const items = ps.filter((p) => p.status === s.id);
          return `<div class="column"><h4><span>${esc(s.label)}</span><span>${items.length}</span></h4>
            ${items.map((p) => `<a class="board-card" href="#/impact/${p.id}"><strong>${esc(p.title)}</strong>
              <span class="muted">${esc(p.department)}${prios[p.id] ? ` · Score ${prios[p.id].score}` : ''}</span></a>`).join('')}</div>`;
        }).join('')}</div>
      </section>`;
  }

  function viewImpactDetail(id) {
    const p = findProcess(id);
    if (!p) return notFound();
    const r = PD.priorities(state.processes)[p.id];
    const lead = PD.leadProposal(p);
    const imp = p.impact || { owner: p.department, dueDate: '', updates: [], chosenProposalId: null };
    const updates = imp.updates.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const bar = (label, val, max) => `<div class="line"><span>${label}</span><div class="bar"><span style="width:${(val / max) * 100}%"></span></div><strong class="num">${val}/${max}</strong></div>`;

    return `
      <a class="back" href="#/impact">← Zum Impact Tracker</a>
      ${journey(p, 'impact')}
      <div class="page-head"><h1>${esc(p.title)}</h1><div class="row">${deptChip(p.department)} ${statusChip(p.status)}
        ${r ? `<span class="chip prio-${r.level}">Priorität ${r.level}</span>` : ''}</div></div>
      <div class="layout-side">
        <div>
          ${r ? `<section class="card breakdown">
              <h2>Priorität: ${r.score} von 100</h2>
              ${bar('Nutzen', r.nutzen, 50)}${bar('Zustimmung', r.zustimmung, 30)}${bar('Aufwand', r.aufwand, 20)}
              <div class="line total"><span>Gesamt</span><span></span><strong class="num">${r.score}</strong></div>
            </section>
            <section class="card">
              <h2>${imp.chosenProposalId ? 'Ausgewählter Vorschlag' : 'Bester Vorschlag bisher'}</h2>
              <h3><a href="#/lab/${p.id}/p/${lead.id}">${esc(lead.title)}</a></h3>
              <p class="muted">${esc(lead.description)}</p>
              <div class="saving">−${hours(PD.savedHours(p, lead))} <small>pro Jahr · ${fmt(PD.currentMinutes(p))} → ${fmt(PD.sumMinutes(lead.steps))} Min. pro Durchlauf</small></div>
            </section>`
            : `<div class="empty"><h3>Noch kein Verbesserungsvorschlag</h3>
               <p class="muted">Die Priorität wird berechnet, sobald es im Process Lab einen Vorschlag gibt.</p>
               <a class="btn btn-primary" href="#/lab/${p.id}">Zum Process Lab</a></div>`}
          <section class="card">
            <h2>Verlauf</h2>
            ${updates.length ? `<ul class="timeline">${updates.map((u) => `
              <li><div class="when">${new Date(u.createdAt).toLocaleDateString('de-DE')} · ${statusChip(u.status)}</div>${esc(u.text)}</li>`).join('')}</ul>`
              : '<p class="muted small">Noch keine Updates.</p>'}
          </section>
        </div>
        <aside class="stack">
          <div class="card">
            <h3>Steckbrief</h3>
            <div class="facts" style="grid-template-columns:1fr 1fr">
              <div class="fact"><span>Verantwortlich</span><strong>${esc(imp.owner || '–')}</strong></div>
              <div class="fact"><span>Zieltermin</span><strong>${dateLabel(imp.dueDate)}</strong></div>
              <div class="fact"><span>Stimmen</span><strong>${p.votes}</strong></div>
              <div class="fact"><span>Vorschläge</span><strong>${p.proposals.length}</strong></div>
            </div>
          </div>
          ${isLead() ? impactForm(p, imp) : '<p class="notice">Den Status pflegen Verantwortliche. Wechsle oben rechts die Ansicht auf „Verantwortliche“, um das auszuprobieren.</p>'}
        </aside>
      </div>`;
  }

  function impactForm(p, imp) {
    return `
      <form class="card stack" data-form="impact" data-process="${p.id}" novalidate>
        <h3>Umsetzung pflegen</h3>
        <div class="field"><label for="i-status">Status</label>
          <select id="i-status" name="status">${PD.STATUSES.map((s) => `<option value="${s.id}" ${p.status === s.id ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}</select></div>
        ${p.proposals.length ? `<div class="field"><label for="i-prop">Umzusetzender Vorschlag</label>
          <select id="i-prop" name="proposal"><option value="">– noch offen –</option>
            ${p.proposals.map((v) => `<option value="${v.id}" ${imp.chosenProposalId === v.id ? 'selected' : ''}>${esc(v.title)}</option>`).join('')}</select></div>` : ''}
        <div class="field"><label for="i-owner">Verantwortliche Abteilung</label>
          <select id="i-owner" name="owner">${PD.DEPARTMENTS.map((d) => `<option ${imp.owner === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select></div>
        <div class="field"><label for="i-due">Zieltermin</label>
          <input id="i-due" name="dueDate" type="date" value="${esc(imp.dueDate)}"></div>
        <div class="field"><label for="i-text">Update für alle (optional)</label>
          <textarea id="i-text" name="text" maxlength="500" placeholder="z. B. Pilot im Vertrieb gestartet" style="min-height:70px"></textarea></div>
        <button class="btn btn-primary" type="submit">Speichern</button>
      </form>`;
  }

  // =========================================================
  // Router
  // =========================================================
  function route() {
    return location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  }

  function render() {
    const [mod, id, sub, subId] = route();
    document.querySelectorAll('[data-nav]').forEach((a) => {
      const on = a.dataset.nav === mod;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    roleSelect.value = state.role;

    // Entwurf verwerfen, wenn man den Editor verlässt
    if (!(mod === 'lab' && sub === 'neu')) ui.draft = null;
    if (mod !== 'mapping') ui.selectedStep = null;

    let html;
    if (!mod) html = viewOverview();
    else if (mod === 'report') html = id === 'neu' ? viewReportNew() : id ? viewReportDetail(id) : viewReportList();
    else if (mod === 'mapping') html = id ? viewMappingDetail(id) : viewMappingList();
    else if (mod === 'lab') {
      html = !id ? viewLabList()
        : sub === 'neu' ? viewProposalEditor(id, subId)
          : sub === 'p' ? viewProposal(id, subId) : viewLabDetail(id);
    } else if (mod === 'impact') html = id ? viewImpactDetail(id) : viewImpact();
    else html = notFound();

    app.innerHTML = html;
    const h1 = app.querySelector('h1');
    document.title = (h1 && mod ? h1.textContent + ' · ' : '') + 'Prozess-Detox';
  }

  // =========================================================
  // Aktionen
  // =========================================================
  function findStep(stepId) {
    for (const p of state.processes) {
      const s = p.steps.find((x) => x.id === stepId);
      if (s) return { p, s };
    }
    return {};
  }
  function findProposal(vid) {
    for (const p of state.processes) {
      const v = p.proposals.find((x) => x.id === vid);
      if (v) return { p, v };
    }
    return {};
  }
  function addUpdate(p, text) {
    if (!p.impact) p.impact = { chosenProposalId: null, owner: p.department, dueDate: '', updates: [] };
    p.impact.updates.push({ id: PD.uid(), text, status: p.status, createdAt: new Date().toISOString() });
  }

  const actions = {
    vote(el) {
      const key = el.dataset.key;
      const [kind, id] = key.split(':');
      const target = kind === 'p' ? findProcess(id) : findProposal(id).v;
      if (!target) return;
      if (state.mine.votes[key]) { delete state.mine.votes[key]; target.votes = Math.max(0, target.votes - 1); }
      else { state.mine.votes[key] = true; target.votes += 1; }
      save();
      // Nur den Knopf aktualisieren, damit die Seite nicht springt
      el.outerHTML = voteBtn(key, target.votes, el.dataset.label);
    },
    'select-step'(el) {
      ui.selectedStep = ui.selectedStep === el.dataset.step ? null : el.dataset.step;
      render();
      const panel = document.getElementById('step-panel');
      if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    },
    'toggle-mark'(el) {
      const { s } = findStep(el.dataset.step);
      if (!s) return;
      const key = s.id + ':' + el.dataset.type;
      if (state.mine.marks[key]) { delete state.mine.marks[key]; s.marks[el.dataset.type] = Math.max(0, s.marks[el.dataset.type] - 1); }
      else { state.mine.marks[key] = true; s.marks[el.dataset.type] += 1; }
      commit();
    },
    'move-step'(el) {
      const { p, s } = findStep(el.dataset.step);
      if (!s) return;
      const i = p.steps.indexOf(s);
      const j = i + Number(el.dataset.dir);
      if (j < 0 || j >= p.steps.length) return;
      p.steps.splice(i, 1);
      p.steps.splice(j, 0, s);
      commit();
    },
    'remove-step'(el) {
      const { p, s } = findStep(el.dataset.step);
      if (!s) return;
      if (!confirm(`Schritt „${s.label}“ wirklich entfernen? Markierungen und Notizen gehen verloren.`)) return;
      p.steps.splice(p.steps.indexOf(s), 1);
      ui.selectedStep = null;
      commit();
      toast('Schritt entfernt.');
    },
    'draft-add'() {
      ui.draft.steps.push({ label: '', role: '', minutes: 5 });
      render();
      const inputs = app.querySelectorAll('[data-field="label"]');
      inputs[inputs.length - 1].focus();
    },
    'draft-remove'(el) {
      if (ui.draft.steps.length <= 1) { toast('Ein Ablauf braucht mindestens einen Schritt.'); return; }
      ui.draft.steps.splice(Number(el.dataset.index), 1);
      render();
    },
    'draft-move'(el) {
      const i = Number(el.dataset.index);
      const j = i + Number(el.dataset.dir);
      const steps = ui.draft.steps;
      if (j < 0 || j >= steps.length) return;
      [steps[i], steps[j]] = [steps[j], steps[i]];
      render();
    },
    'discard-draft'() { ui.draft = null; },
    'choose-proposal'(el) {
      const p = findProcess(el.dataset.process);
      const v = p && p.proposals.find((x) => x.id === el.dataset.proposal);
      if (!v) return;
      if (!p.impact) p.impact = { chosenProposalId: null, owner: p.department, dueDate: '', updates: [] };
      p.impact.chosenProposalId = v.id;
      if (stageOf(p) < 3) p.status = 'priorisiert';
      addUpdate(p, `Vorschlag „${v.title}“ zur Umsetzung ausgewählt.`);
      commit();
      toast('Vorschlag ausgewählt.');
    },
    'reset-demo'() {
      if (!confirm('Alle Änderungen verwerfen und die Demo-Daten neu laden?')) return;
      state = PD.reset();
      ui.draft = null; ui.selectedStep = null;
      ui.filters = { q: '', dept: '', status: '', sort: 'neu' };
      save();
      if (location.hash && location.hash !== '#/') location.hash = '#/'; else render();
      toast('Demo-Daten wurden zurückgesetzt.');
    },
  };

  // ---------- Formulare ----------
  function showErrors(form, errors) {
    form.querySelectorAll('.has-error').forEach((f) => f.classList.remove('has-error'));
    form.querySelectorAll('.error-text').forEach((e) => e.remove());
    let first = null;
    Object.entries(errors).forEach(([name, msg]) => {
      const input = form.querySelector(`[name="${name}"], [data-draft="${name}"]`);
      if (!input) return;
      const field = input.closest('.field');
      field.classList.add('has-error');
      field.insertAdjacentHTML('beforeend', `<span class="error-text">${esc(msg)}</span>`);
      first = first || input;
    });
    if (first) first.focus();
    return !first;
  }
  function intIn(value, min, max) {
    const n = Number(value);
    return Number.isInteger(n) && n >= min && n <= max ? n : null;
  }

  const forms = {
    report(form, fd) {
      const data = {
        title: text(fd, 'title'), department: text(fd, 'department'), description: text(fd, 'description'),
        frequency: text(fd, 'frequency'), minutes: intIn(fd.get('minutes'), 1, 10000), affected: intIn(fd.get('affected'), 1, 100000),
      };
      const errors = {};
      if (data.title.length < 3) errors.title = 'Bitte gib dem Prozess einen Namen (mind. 3 Zeichen).';
      if (!data.department) errors.department = 'Bitte wähle eine Abteilung.';
      if (data.description.length < 10) errors.description = 'Beschreibe das Problem in ein, zwei Sätzen (mind. 10 Zeichen).';
      if (data.minutes === null) errors.minutes = 'Bitte eine ganze Zahl zwischen 1 und 10.000.';
      if (data.affected === null) errors.affected = 'Bitte eine ganze Zahl ab 1.';
      if (!PD.FREQUENCIES[data.frequency]) data.frequency = 'monatlich';
      if (!showErrors(form, errors)) return;

      const p = {
        id: PD.uid(), title: data.title, department: data.department, description: data.description,
        frequency: data.frequency, estimatedMinutes: data.minutes, affected: data.affected,
        author: authorFrom(fd), createdAt: new Date().toISOString(), votes: 1, status: 'gemeldet',
        comments: [], steps: [], proposals: [],
        impact: { chosenProposalId: null, owner: data.department, dueDate: '', updates: [] },
      };
      state.processes.unshift(p);
      state.mine.votes['p:' + p.id] = true;
      save();
      location.hash = `#/report/${p.id}`;
      toast('Danke! Deine Meldung ist eingegangen.');
    },

    comment(form, fd) {
      const body = text(fd, 'text');
      if (body.length < 2) { showErrors(form, { text: 'Bitte schreibe einen Kommentar.' }); return; }
      const [kind, id] = form.dataset.target.split(':');
      const target = kind === 'p' ? findProcess(id) : kind === 'v' ? findProposal(id).v : findStep(id).s;
      if (!target) return;
      const list = kind === 's' ? target.notes : target.comments;
      list.push({ id: PD.uid(), author: authorFrom(fd), text: body.slice(0, 1000), createdAt: new Date().toISOString() });
      commit();
      toast('Kommentar gespeichert.');
    },

    'add-step'(form, fd) {
      const p = findProcess(form.dataset.process);
      const label = text(fd, 'label');
      const minutes = intIn(fd.get('minutes'), 0, 10000);
      const errors = {};
      if (label.length < 2) errors.label = 'Bitte beschreibe den Schritt.';
      if (minutes === null) errors.minutes = 'Bitte eine ganze Zahl ab 0.';
      if (!showErrors(form, errors)) return;
      p.steps.push({ id: PD.uid(), label, role: text(fd, 'role') || 'Mitarbeitende', minutes, marks: PD.emptyMarks(), notes: [] });
      if (p.status === 'gemeldet') p.status = 'analyse';
      commit();
      toast('Schritt hinzugefügt.');
      const next = document.getElementById('s-label');
      if (next) next.focus({ preventScroll: true });
    },

    proposal(form) {
      const d = ui.draft;
      const p = findProcess(d.processId);
      const errors = {};
      if (d.title.trim().length < 3) errors.title = 'Bitte gib der Idee einen Titel (mind. 3 Zeichen).';
      if (d.description.trim().length < 10) errors.description = 'Beschreibe kurz, was sich ändert (mind. 10 Zeichen).';
      form.querySelectorAll('.step-row input').forEach((i) => i.style.borderColor = '');
      let stepError = false;
      d.steps.forEach((s, i) => {
        const bad = [];
        if (!String(s.label).trim()) bad.push('label');
        if (intIn(s.minutes, 0, 10000) === null) bad.push('minutes');
        bad.forEach((f) => {
          const input = form.querySelector(`[data-index="${i}"][data-field="${f}"]`);
          input.style.borderColor = 'var(--danger)';
        });
        if (bad.length) stepError = true;
      });
      const ok = showErrors(form, errors);
      if (stepError) toast('Bitte fülle bei jedem Schritt Beschreibung und Minuten (ganze Zahl) aus.');
      if (!ok || stepError) return;

      const v = {
        id: PD.uid(), title: d.title.trim(), description: d.description.trim(), effort: d.effort,
        author: d.author.trim() || 'Anonym', createdAt: new Date().toISOString(), votes: 1, comments: [],
        steps: d.steps.map((s) => ({ id: PD.uid(), label: s.label.trim(), role: String(s.role).trim() || 'Mitarbeitende', minutes: Number(s.minutes) })),
      };
      p.proposals.push(v);
      state.mine.votes['v:' + v.id] = true;
      if (stageOf(p) < 2) p.status = 'lab';
      ui.draft = null;
      save();
      location.hash = `#/lab/${p.id}/p/${v.id}`;
      toast('Vorschlag gespeichert. Jetzt können andere ihn unterstützen.');
    },

    impact(form, fd) {
      const p = findProcess(form.dataset.process);
      if (!p.impact) p.impact = { chosenProposalId: null, owner: p.department, dueDate: '', updates: [] };
      const newStatus = text(fd, 'status');
      const newProposal = fd.has('proposal') ? text(fd, 'proposal') || null : p.impact.chosenProposalId;
      const note = text(fd, 'text');
      if (['priorisiert', 'umsetzung', 'umgesetzt'].includes(newStatus) && !newProposal) {
        showErrors(form, { proposal: p.proposals.length ? 'Bitte wähle zuerst einen Vorschlag aus.' : '' });
        if (!p.proposals.length) toast('Dafür braucht es zuerst einen Vorschlag im Process Lab.');
        return;
      }
      const changes = [];
      if (newProposal !== p.impact.chosenProposalId) {
        const v = p.proposals.find((x) => x.id === newProposal);
        changes.push(v ? `Vorschlag „${v.title}“ ausgewählt.` : 'Vorschlagsauswahl zurückgenommen.');
        p.impact.chosenProposalId = newProposal;
      }
      if (newStatus !== p.status) {
        p.status = newStatus;
        changes.push(`Status geändert auf „${PD.status(newStatus).label}“.`);
      }
      p.impact.owner = text(fd, 'owner') || p.impact.owner;
      p.impact.dueDate = text(fd, 'dueDate');
      if (note || changes.length) addUpdate(p, [note, ...changes].filter(Boolean).join(' · '));
      commit();
      toast('Gespeichert.');
    },
  };

  // ---------- Ereignisse ----------
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (el && actions[el.dataset.action]) {
      if (el.tagName !== 'A') e.preventDefault();
      actions[el.dataset.action](el, e);
      return;
    }
    const row = e.target.closest('tr[data-href]');
    if (row && !e.target.closest('a')) location.hash = row.dataset.href;
  });

  document.addEventListener('submit', (e) => {
    const form = e.target.closest('form[data-form]');
    if (!form || !forms[form.dataset.form]) return;
    e.preventDefault();
    forms[form.dataset.form](form, new FormData(form));
  });

  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.filter) {
      ui.filters[el.dataset.filter] = el.value;
      const box = document.getElementById('report-results');
      if (box) box.innerHTML = reportResults();
      return;
    }
    if (el.dataset.draft && ui.draft) {
      if (el.dataset.draft === 'step') {
        const s = ui.draft.steps[Number(el.dataset.index)];
        s[el.dataset.field] = el.dataset.field === 'minutes' ? (el.value === '' ? '' : Number(el.value)) : el.value;
      } else {
        ui.draft[el.dataset.draft] = el.value;
      }
      const box = document.getElementById('draft-compare');
      if (box) box.innerHTML = draftCompare();
    }
  });

  roleSelect.addEventListener('change', () => {
    state.role = roleSelect.value;
    commit();
    toast(state.role === 'verantwortliche' ? 'Ansicht: Verantwortliche – du kannst jetzt Status pflegen.' : 'Ansicht: Mitarbeitende');
  });

  window.addEventListener('hashchange', () => {
    render();
    window.scrollTo(0, 0);
    app.focus({ preventScroll: true });
  });

  render();
})();
