/* Prozess-Detox – Process Report: Forum der Meldungen, Meldeformular, Detailseite */
(function () {
  'use strict';

  const PD = window.PD;
  PD.views = PD.views || {};

  const lostOf = (p) => PD.hoursPerYear(p, PD.currentMinutes(p));
  const net = (p) => p.votes - (p.down || 0);

  // ---------- Ergebnisliste (wird beim Filtern einzeln neu gezeichnet) ----------
  function results() {
    const { esc, icon, hours, author, deptChip, topicChip, painChip, refChip, statusChip, thumbs, participants, empty } = PD.ui;
    const f = PD.app.ui.filters;
    const q = f.q.trim().toLowerCase();
    const list = PD.app.state.processes.filter((p) =>
      (!f.dept || p.department === f.dept) &&
      (!f.status || p.status === f.status) &&
      (!f.problem || p.problemType === f.problem) &&
      (!q || [p.title, p.description, p.topic, p.problemType, p.pain].join(' ').toLowerCase().includes(q)));
    list.sort((a, b) => f.sort === 'stimmen' ? net(b) - net(a)
      : f.sort === 'zeit' ? lostOf(b) - lostOf(a)
        : b.createdAt.localeCompare(a.createdAt));

    if (!list.length) {
      return empty({ ico: 'search', title: 'Keine Meldungen gefunden', text: 'Passe die Filter an – oder melde den Prozess als Erste:r.',
        action: `<a class="btn btn-accent" href="#/report/neu">${icon('plus')}Prozess melden</a>` });
    }
    return `<p class="muted small" role="status">${list.length} ${list.length === 1 ? 'Meldung' : 'Meldungen'}${f.dept ? ` in ${esc(f.dept)}` : ''}</p>
      <div class="threads">${list.map((p) => `
        <article class="card thread-card">
          <div class="thread-score">${thumbs(p, true)}</div>
          <div>
            <div class="row">${author(p)}<span class="spacer"></span>${statusChip(p.status)}</div>
            <h3><a href="#/report/${p.id}">${esc(p.title)}</a></h3>
            <div class="row tags">${deptChip(p.department)}${topicChip(p.topic)}${painChip(p.pain)}${refChip(p.reference)}</div>
            <p class="clamp">${esc(p.description)}</p>
            <div class="thread-meta">
              ${participants(p, 4)}
              <span>${icon('repeat')}${esc(PD.FREQUENCIES[p.frequency].label)}</span>
              <span>${icon('clock')}≈ ${hours(lostOf(p))}/Jahr</span>
              <span>${icon('message-circle')}${p.comments.length} Beiträge</span>
            </div>
          </div>
        </article>`).join('')}</div>`;
  }

  // ---------- Liste ----------
  function list() {
    const { icon, esc, pageHeader, statusLegend } = PD.ui;
    const f = PD.app.ui.filters;
    return `
      ${pageHeader({ mod: 'report', eyebrow: 'Hier starten', title: 'Process Report',
        lead: 'Das Forum für alles, was im Arbeitsalltag unnötig Zeit kostet. Daumen hoch, wenn es dich auch betrifft – alles anonym.',
        actions: `<a class="btn btn-accent btn-lg" href="#/report/neu">${icon('plus')}Prozess melden</a>` })}
      <div class="filters" role="search" aria-label="Meldungen filtern">
        <div class="input-icon search-wrap">${icon('search')}<input type="search" data-filter="q" value="${esc(f.q)}" placeholder="Suchen, z. B. „Freigabe“" aria-label="Meldungen durchsuchen"></div>
        <select data-filter="dept" aria-label="Nach Fachbereich filtern">
          <option value="">Alle Fachbereiche</option>
          ${PD.DEPARTMENTS.map((d) => `<option ${f.dept === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}
        </select>
        <select data-filter="problem" aria-label="Nach Art des Problems filtern">
          <option value="">Alle Problemarten</option>
          ${PD.PROBLEM_TYPES.map((d) => `<option ${f.problem === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}
        </select>
        <select data-filter="status" aria-label="Nach Status filtern">
          <option value="">Alle Status</option>
          ${PD.STATUSES.map((s) => `<option value="${s.id}" ${f.status === s.id ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
        </select>
        <select data-filter="sort" aria-label="Sortierung">
          <option value="neu" ${f.sort === 'neu' ? 'selected' : ''}>Neueste zuerst</option>
          <option value="stimmen" ${f.sort === 'stimmen' ? 'selected' : ''}>Meiste Daumen hoch</option>
          <option value="zeit" ${f.sort === 'zeit' ? 'selected' : ''}>Größter Zeitverlust</option>
        </select>
      </div>
      ${statusLegend()}
      <div id="report-results">${results()}</div>`;
  }

  // ---------- Formular: Teile, die sich je nach Fachbereich ändern ----------
  function topicOptions(dept) {
    const { esc } = PD.ui;
    if (!dept) return '<option value="">Erst Fachbereich wählen</option>';
    return '<option value="">Bitte wählen</option>' + PD.topicsFor(dept).map((t) => `<option>${esc(t)}</option>`).join('');
  }
  // Bezug zu einem KPMG-Kanal – nur bei Marketing Communications
  function referenceFields(type) {
    const { esc, icon } = PD.ui;
    if (type === 'podcast') {
      return `<div class="field"><label for="r-pod">Welcher Podcast?</label>
        <select id="r-pod" name="podcastId" data-podcast-select>
          <option value="">Bitte wählen</option>
          ${PD.PODCASTS.map((p) => `<option value="${p.id}">${esc(p.title)}</option>`).join('')}
        </select></div>
        <div id="podcast-preview" style="margin-top:12px"></div>`;
    }
    if (type) {
      const r = PD.REFERENCES[type];
      return `<div class="field"><label for="r-refurl">${icon(r.icon)} Welche Seite / welcher Beitrag? <span class="muted small">(optional)</span></label>
        <input id="r-refurl" name="refUrl" type="text" maxlength="200" placeholder="${type === 'website' ? 'z. B. kpmg.com/de/de/…' : 'Name oder Link'}"></div>`;
    }
    return '';
  }
  function referenceSection(dept) {
    const { esc, icon } = PD.ui;
    if (dept !== 'Marketing Communications') return '';
    return `<div class="form-section" data-mod="podcasts">
      <h3>${icon('radio-tower')}Bezug zu einem KPMG-Kanal <span class="muted small" style="font-weight:400">(optional)</span></h3>
      <div class="field">
        <label for="r-ref">Betrifft die Meldung einen bestimmten Kanal?</label>
        <select id="r-ref" name="refType" data-ref-select>
          <option value="">Kein bestimmter Kanal</option>
          ${Object.entries(PD.REFERENCES).map(([k, r]) => `<option value="${k}">${esc(r.label)}</option>`).join('')}
        </select>
      </div>
      <div id="ref-fields" style="margin-top:12px"></div>
    </div>`;
  }

  // Textbausteine für die Problembeschreibung
  const PROMPTS = [
    { label: 'Was passiert heute?', text: 'Heute läuft es so: ' },
    { label: 'Wo hakt es?', text: 'Am meisten Zeit verlieren wir bei: ' },
    { label: 'Wer ist beteiligt?', text: 'Beteiligt sind: ' },
    { label: 'Was wäre besser?', text: 'Besser wäre: ' },
  ];

  // ---------- Formular ----------
  function form() {
    const { icon, esc, pageHeader, backLink, displayName, me, avatar } = PD.ui;
    const dept = PD.app.state.myDept;
    const sel = (id, name, label, opts, req, hint) => `<div class="field">
        <label for="${id}">${label}${req ? ' <span class="req" aria-hidden="true">*</span>' : ''}</label>
        <select id="${id}" name="${name}"${req ? ' required aria-required="true"' : ''}${hint ? ` aria-describedby="${id}-hint"` : ''}>${opts}</select>
        ${hint ? `<span class="hint" id="${id}-hint">${hint}</span>` : ''}</div>`;
    const list = (arr) => '<option value="">Bitte wählen</option>' + arr.map((x) => `<option>${esc(x)}</option>`).join('');
    return `
      ${backLink('#/report', 'Alle Meldungen')}
      ${pageHeader({ mod: 'report', eyebrow: 'Process Report', title: 'Prozess melden',
        lead: 'Zwei Minuten reichen. Schätzungen genügen – es geht darum, das Problem sichtbar zu machen.' })}
      <div class="layout-side" data-mod="report">
        <form class="card" data-form="report" novalidate>
          <h3 class="card-title" style="color:var(--m-report)">${icon('file-pen-line')}Worum geht es?</h3>
          <div class="form-grid">
            <div class="field field-full">
              <label for="r-title">Welcher Prozess? <span class="req" aria-hidden="true">*</span></label>
              <input id="r-title" name="title" type="text" maxlength="100" placeholder="z. B. Freigabe von Social-Media-Posts" required aria-required="true">
            </div>
            ${sel('r-dept', 'department', 'Fachbereich', `<option value="">Bitte wählen</option>${PD.DEPARTMENTS.map((d) => `<option ${d === dept ? 'selected' : ''}>${esc(d)}</option>`).join('')}`, true)}
            <div class="field">
              <label for="r-topic">Betroffenes Themengebiet <span class="req" aria-hidden="true">*</span></label>
              <select id="r-topic" name="topic" required aria-required="true"${dept ? '' : ' disabled'}>${topicOptions(dept)}</select>
            </div>
          </div>

          <div class="form-section">
            <h3>${icon('triangle-alert')}Was ist das Problem?</h3>
            <div class="form-grid">
              ${sel('r-ptype', 'problemType', 'Art des Problems', list(PD.PROBLEM_TYPES), true, 'Wo liegt die Ursache?')}
              ${sel('r-pain', 'pain', 'Größtes Problem', list(PD.PAINS), true, 'Wie wirkt es sich aus?')}
              <div class="field field-full">
                <label for="r-desc">Beschreibung <span class="req" aria-hidden="true">*</span></label>
                <div class="prompt-chips" aria-label="Textbausteine einfügen">${PROMPTS.map((pr) =>
                  `<button type="button" class="chip chip-btn" data-action="insert-prompt" data-text="${esc(pr.text)}">${icon('plus')}${esc(pr.label)}</button>`).join('')}</div>
                <textarea id="r-desc" name="description" maxlength="2000" placeholder="Was läuft ab, was nervt, wo geht Zeit verloren?" required aria-required="true"></textarea>
              </div>
            </div>
          </div>

          <div class="form-section">
            <h3>${icon('timer')}Wie viel Zeit kostet das?</h3>
            <div class="form-grid form-grid-3">
              ${sel('r-freq', 'frequency', 'Wie oft?', Object.entries(PD.FREQUENCIES).map(([k, v]) => `<option value="${k}" ${k === 'monatlich' ? 'selected' : ''}>${esc(v.label)}</option>`).join(''))}
              <div class="field">
                <label for="r-min">Minuten pro Durchlauf</label>
                <input id="r-min" name="minutes" type="number" min="1" max="10000" step="1" value="30" inputmode="numeric" aria-describedby="r-min-hint">
                <span class="hint" id="r-min-hint">Grobe Schätzung reicht.</span>
              </div>
              <div class="field">
                <label for="r-aff">Betroffene Personen</label>
                <input id="r-aff" name="affected" type="number" min="1" max="100000" step="1" value="10" inputmode="numeric" aria-describedby="r-aff-hint">
                <span class="hint" id="r-aff-hint">Ungefähr, im ganzen Unternehmen.</span>
              </div>
            </div>
          </div>

          <div id="ref-section">${referenceSection(dept)}</div>

          <div class="form-actions">
            <a class="btn btn-ghost" href="#/report">Abbrechen</a>
            <button class="btn btn-accent btn-lg" type="submit">${icon('send')}Meldung absenden</button>
          </div>
        </form>
        <aside class="stack">
          <div class="card">
            <div class="row" style="flex-wrap:nowrap">${avatar(me(), 'lg')}<div><strong>Du meldest als ${esc(displayName(me()))}</strong>
              <div class="small muted">Deine Meldung ist immer anonym. Du findest sie später unter „Meine Prozesse“.</div></div></div>
          </div>
          <div class="notice notice--purple">${icon('lightbulb')}<div><strong>Tipps für eine gute Meldung</strong>
            <ul class="tips" style="color:inherit"><li>Konkret: Welcher Schritt nervt?</li><li>Ehrlich schätzen: Wie lange dauert es?</li><li>Keine Namen von Kolleg:innen oder Mandanten nennen.</li></ul></div></div>
        </aside>
      </div>`;
  }

  // ---------- Detail ----------
  function detail(id) {
    const { icon, esc, fmt, hours, journey, author, deptChip, topicChip, painChip, refChip, statusChip, thumbs, mood, participants, comments, backLink, notFound, podcastCard } = PD.ui;
    const p = PD.app.find(id);
    if (!p) return notFound();
    const stage = PD.status(p.status).stage;
    const next = stage <= 1
      ? { mod: 'mapping', ico: 'workflow', title: 'Nächster Schritt: Kartieren', text: 'Zerlegt den Prozess in Schritte und markiert, wo es hakt.', href: `#/mapping/${p.id}`, label: 'Zum Process Mapping' }
      : stage === 2
        ? { mod: 'lab', ico: 'flask-conical', title: 'Gerade im Lab', text: 'Hier entstehen Verbesserungen. Mach mit!', href: `#/lab/${p.id}`, label: 'Zum Process Lab' }
        : { mod: 'impact', ico: 'trending-up', title: 'In der Umsetzung', text: 'Sieh dir an, wie weit die Umsetzung ist.', href: `#/impact/${p.id}`, label: 'Zum Impact Tracker' };
    const ref = p.reference;
    const pod = ref && ref.type === 'podcast' && PD.podcast(ref.podcastId);
    const isMine = PD.app.state.mine.reports.includes(p.id);

    return `
      ${backLink('#/report', 'Alle Meldungen')}
      ${journey(p, 'report')}
      <div class="layout-side" data-mod="report">
        <div>
          <article class="card">
            <div class="row">${author(p, `hat ${PD.ui.relDate(p.createdAt)} gemeldet`)}${isMine ? `<span class="chip chip-mine">${icon('folder-heart')}Deine Meldung</span>` : ''}<span class="spacer"></span>${statusChip(p.status)}</div>
            <h1 class="post-title">${esc(p.title)}</h1>
            <div class="row tags">${deptChip(p.department)}${topicChip(p.topic)}${refChip(ref)}</div>
            ${p.problemType || p.pain ? `<div class="problem-box">
              ${p.problemType ? `<div><span>Art des Problems</span><strong>${esc(p.problemType)}</strong></div>` : ''}
              ${p.pain ? `<div><span>Größtes Problem</span><strong>${esc(p.pain)}</strong></div>` : ''}</div>` : ''}
            <p style="margin-top:16px;white-space:pre-line">${esc(p.description)}</p>
            <div class="facts">
              <div class="fact">${icon('repeat')}<div><span>Häufigkeit</span><strong>${esc(PD.FREQUENCIES[p.frequency].label)}</strong></div></div>
              <div class="fact">${icon('timer')}<div><span>Pro Durchlauf</span><strong>${fmt(PD.currentMinutes(p))} Min.</strong></div></div>
              <div class="fact">${icon('users')}<div><span>Betroffene</span><strong>ca. ${fmt(p.affected)}</strong></div></div>
              <div class="fact">${icon('clock')}<div><span>Aufwand/Jahr</span><strong>≈ ${hours(lostOf(p))}</strong></div></div>
            </div>
            <div class="vote-row">
              <div><strong class="small">Betrifft dich das auch?</strong>${thumbs(p)}</div>
              <div class="vote-row-side">${mood(p)}${participants(p, 6)}</div>
            </div>
          </article>
          ${ref && !pod && ref.url ? `<div class="notice" style="margin-top:16px">${icon(PD.REFERENCES[ref.type].icon)}<div><strong>Bezug: ${esc(PD.REFERENCES[ref.type].label)}</strong><div class="small">${esc(ref.url)}</div></div></div>` : ''}
          ${pod ? `<div style="margin-top:16px">${podcastCard(pod, { episodes: 1 })}
            <p class="small" style="margin-top:8px"><a href="#/podcasts">${icon('library')} Alle KPMG-Podcasts ansehen</a></p></div>` : ''}
          <section class="card" aria-labelledby="disc-title">
            <h2 id="disc-title" class="card-title">${icon('messages-square')}Diskussion <span class="chip">${p.comments.length}</span></h2>
            ${comments(p.comments, 'p:' + p.id, 'Kennst du das Problem? Was ist deine Erfahrung?')}
          </section>
        </div>
        <aside class="next-step" data-mod="${next.mod}">
          <h3>${icon(next.ico)}${esc(next.title)}</h3>
          <p>${esc(next.text)}</p>
          <a class="btn btn-light" href="${next.href}">${esc(next.label)}${icon('arrow-right')}</a>
        </aside>
      </div>`;
  }

  PD.views.report = { list, form, detail, results, topicOptions, referenceSection, referenceFields };
})();
