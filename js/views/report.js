/* Prozess-Detox – 01 Process Report: Forum der Meldungen, Meldeformular, Detailseite */
(function () {
  'use strict';

  const PD = window.PD;
  PD.views = PD.views || {};

  const lostOf = (p) => PD.hoursPerYear(p, PD.currentMinutes(p));

  // ---------- Ergebnisliste (wird beim Filtern einzeln neu gezeichnet) ----------
  function results() {
    const { esc, icon, hours, author, deptChip, statusChip, podcastChip, voteBtn, empty } = PD.ui;
    const f = PD.app.ui.filters;
    const q = f.q.trim().toLowerCase();
    const list = PD.app.state.processes.filter((p) =>
      (!f.dept || p.department === f.dept) &&
      (!f.status || p.status === f.status) &&
      (!q || (p.title + ' ' + p.description).toLowerCase().includes(q)));
    list.sort((a, b) => f.sort === 'stimmen' ? b.votes - a.votes
      : f.sort === 'zeit' ? lostOf(b) - lostOf(a)
        : b.createdAt.localeCompare(a.createdAt));

    if (!list.length) {
      return empty({ ico: 'search', title: 'Keine Meldungen gefunden', text: 'Passe die Filter an – oder melde den Prozess als Erste:r.',
        action: `<a class="btn btn-accent" href="#/report/neu">${icon('plus')}Prozess melden</a>` });
    }
    return `<p class="muted small" role="status">${list.length} ${list.length === 1 ? 'Meldung' : 'Meldungen'}</p>
      <div class="threads">${list.map((p) => `
        <article class="card thread-card">
          <div class="thread-score">${voteBtn('p:' + p.id, p.votes, 'Betrifft mich')}</div>
          <div>
            <div class="row">${author(p)}<span class="spacer"></span>${statusChip(p.status)}</div>
            <h3><a href="#/report/${p.id}">${esc(p.title)}</a></h3>
            <p class="clamp">${esc(p.description)}</p>
            <div class="thread-meta">
              ${deptChip(p.department)}${podcastChip(p.podcastId)}
              <span>${icon('repeat')}${esc(PD.FREQUENCIES[p.frequency].label)}</span>
              <span>${icon('clock')}≈ ${hours(lostOf(p))}/Jahr</span>
              <span>${icon('message-circle')}${p.comments.length} Beiträge</span>
            </div>
          </div>
        </article>`).join('')}</div>`;
  }

  // ---------- Liste ----------
  function list() {
    const { icon, esc, pageHeader } = PD.ui;
    const f = PD.app.ui.filters;
    return `
      ${pageHeader({ mod: 'report', eyebrow: 'Der wichtigste Schritt', title: 'Process Report',
        lead: 'Das Forum für alles, was im Arbeitsalltag unnötig Zeit kostet. Stimme zu, diskutiere mit – alles anonym.',
        actions: `<a class="btn btn-accent btn-lg" href="#/report/neu">${icon('plus')}Prozess melden</a>` })}
      <div class="filters" role="search" aria-label="Meldungen filtern">
        <div class="input-icon search-wrap">${icon('search')}<input type="search" data-filter="q" value="${esc(f.q)}" placeholder="Suchen, z. B. „Freigabe“" aria-label="Meldungen durchsuchen"></div>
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
          <option value="stimmen" ${f.sort === 'stimmen' ? 'selected' : ''}>Meiste Zustimmung</option>
          <option value="zeit" ${f.sort === 'zeit' ? 'selected' : ''}>Größter Zeitverlust</option>
        </select>
      </div>
      <div id="report-results">${results()}</div>`;
  }

  // ---------- Formular ----------
  function form() {
    const { icon, esc, pageHeader, backLink, displayName, me, avatar } = PD.ui;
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
              <input id="r-title" name="title" type="text" maxlength="100" placeholder="z. B. Reisekostenabrechnung" required aria-required="true">
            </div>
            <div class="field">
              <label for="r-dept">Verantwortlicher Bereich <span class="req" aria-hidden="true">*</span></label>
              <select id="r-dept" name="department" required aria-required="true">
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
              <label for="r-desc">Was ist das Problem? <span class="req" aria-hidden="true">*</span></label>
              <textarea id="r-desc" name="description" maxlength="2000" placeholder="Was läuft ab, was nervt, wo geht Zeit verloren?" required aria-required="true"></textarea>
            </div>
          </div>

          <div class="form-section">
            <h3>${icon('timer')}Wie viel Zeit kostet das?</h3>
            <div class="form-grid">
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

          <div class="form-section" data-mod="podcasts">
            <h3>${icon('podcast')}Bezug zu einem KPMG-Podcast <span class="muted small" style="font-weight:400">(optional)</span></h3>
            <div class="field">
              <label for="r-pod">Betrifft die Meldung die Produktion eines Podcasts?</label>
              <select id="r-pod" name="podcastId" data-podcast-select>
                <option value="">Kein Podcast-Bezug</option>
                ${PD.PODCASTS.map((p) => `<option value="${p.id}">${esc(p.title)}</option>`).join('')}
              </select>
            </div>
            <div id="podcast-preview" style="margin-top:12px"></div>
          </div>

          <div class="form-section">
            <h3>${icon('shield-check')}Anonymität</h3>
            <div class="field">
              <label for="r-author">Dein Name (optional)</label>
              <input id="r-author" name="author" type="text" maxlength="40" placeholder="Leer lassen = anonym als ${esc(displayName(me()))}">
            </div>
          </div>

          <div class="form-actions">
            <a class="btn btn-ghost" href="#/report">Abbrechen</a>
            <button class="btn btn-accent btn-lg" type="submit">${icon('send')}Meldung absenden</button>
          </div>
        </form>
        <aside class="stack">
          <div class="card">
            <div class="row" style="flex-wrap:nowrap">${avatar(me(), 'lg')}<div><strong>Du postest als ${esc(displayName(me()))}</strong>
              <div class="small muted">Ohne Namen sieht niemand, wer du bist.</div></div></div>
          </div>
          <div class="notice notice--purple">${icon('lightbulb')}<div><strong>Tipps für eine gute Meldung</strong>
            <ul class="tips" style="color:inherit"><li>Konkret: Welcher Schritt nervt?</li><li>Ehrlich schätzen: Wie lange dauert es?</li><li>Keine Namen von Kolleg:innen nennen.</li></ul></div></div>
        </aside>
      </div>`;
  }

  // ---------- Detail ----------
  function detail(id) {
    const { icon, esc, fmt, hours, journey, author, deptChip, statusChip, podcastChip, voteBtn, comments, backLink, notFound, podcastCard } = PD.ui;
    const p = PD.app.find(id);
    if (!p) return notFound();
    const stage = PD.status(p.status).stage;
    const next = stage <= 1
      ? { mod: 'mapping', ico: 'workflow', title: 'Nächster Schritt: Kartieren', text: 'Zerlegt den Prozess in Schritte und markiert, wo es hakt.', href: `#/mapping/${p.id}`, label: 'Zum Process Mapping' }
      : stage === 2
        ? { mod: 'lab', ico: 'flask-conical', title: 'Gerade im Lab', text: 'Hier entstehen Verbesserungen. Mach mit!', href: `#/lab/${p.id}`, label: 'Zum Process Lab' }
        : { mod: 'impact', ico: 'trending-up', title: 'In der Umsetzung', text: 'Sieh dir an, wie weit die Umsetzung ist.', href: `#/impact/${p.id}`, label: 'Zum Impact Tracker' };
    const pod = PD.podcast(p.podcastId);

    return `
      ${backLink('#/report', 'Alle Meldungen')}
      ${journey(p, 'report')}
      <div class="layout-side" data-mod="report">
        <div>
          <article class="card">
            <div class="row">${author(p, `hat ${PD.ui.relDate(p.createdAt)} gemeldet`)}<span class="spacer"></span>${statusChip(p.status)}</div>
            <h1 class="post-title">${esc(p.title)}</h1>
            <div class="row">${deptChip(p.department)}${podcastChip(p.podcastId)}</div>
            <p style="margin-top:16px">${esc(p.description)}</p>
            <div class="facts">
              <div class="fact">${icon('repeat')}<div><span>Häufigkeit</span><strong>${esc(PD.FREQUENCIES[p.frequency].label)}</strong></div></div>
              <div class="fact">${icon('timer')}<div><span>Pro Durchlauf</span><strong>${fmt(PD.currentMinutes(p))} Min.</strong></div></div>
              <div class="fact">${icon('users')}<div><span>Betroffene</span><strong>ca. ${fmt(p.affected)}</strong></div></div>
              <div class="fact">${icon('clock')}<div><span>Aufwand/Jahr</span><strong>≈ ${hours(lostOf(p))}</strong></div></div>
            </div>
            ${voteBtn('p:' + p.id, p.votes, 'Betrifft mich auch')}
          </article>
          ${pod ? `<div style="margin-top:16px">${podcastCard(pod, { episodes: 1 })}</div>` : ''}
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

  PD.views.report = { list, form, detail, results };
})();
