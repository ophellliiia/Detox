/*
 * Prozess-Detox – wiederverwendbare UI-Bausteine.
 * Jede Funktion gibt HTML als Text zurück. Benutzer-Text wird IMMER mit esc() maskiert.
 * Zugriff auf den aktuellen Zustand über PD.app.state (wird in app.js gesetzt).
 */
(function () {
  'use strict';

  const PD = window.PD;

  // ---------- Bereiche der App (Navigation, Farben, Icons) ----------
  const MODULES = {
    overview: { title: 'Übersicht', icon: 'layout-dashboard' },
    report: { title: 'Process Report', icon: 'megaphone', verb: 'Melden', milestone: 'Problem ist sichtbar' },
    mapping: { title: 'Process Mapping', icon: 'workflow', verb: 'Kartieren', milestone: 'Ablauf & Hotspots bekannt' },
    lab: { title: 'Process Lab', icon: 'flask-conical', verb: 'Verbessern', milestone: 'Besserer Ablauf liegt vor' },
    impact: { title: 'Impact Tracker', icon: 'trending-up', verb: 'Umsetzen', milestone: 'Zeitersparnis erreicht' },
    podcasts: { title: 'KPMG Podcasts', icon: 'podcast' },
    meine: { title: 'Meine Prozesse', icon: 'folder-heart' },
  };
  const FLOW = ['report', 'mapping', 'lab', 'impact'];

  // ---------- Text & Zahlen ----------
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

  // ---------- Icons (Lucide) ----------
  // Platzhalter einfügen; hydrate() wandelt sie nach jedem Rendern in SVGs um.
  const icon = (name, cls) => `<i data-lucide="${name}"${cls ? ` class="${cls}"` : ''} aria-hidden="true"></i>`;
  function hydrate() {
    if (window.lucide) window.lucide.createIcons({ icons: window.lucide.icons, attrs: { 'aria-hidden': 'true' } });
  }

  // ---------- Anonyme Avatare ----------
  function hash(str) {
    let h = 0;
    for (const ch of String(str)) h = (h * 31 + ch.charCodeAt(0)) | 0;
    return Math.abs(h);
  }
  const isNamed = (item) => item.author && item.author !== 'Anonym';
  function animalOf(item) {
    return PD.ANIMALS.find((a) => a.key === item.animal) || PD.ANIMALS[hash(item.id || 'x') % PD.ANIMALS.length];
  }
  function displayName(item) {
    if (isNamed(item)) return item.author;
    const a = animalOf(item);
    return `${a.art} ${a.name}`;
  }
  function avatar(item, size) {
    const seed = isNamed(item) ? item.author : animalOf(item).key;
    const color = PD.AVATAR_COLORS[hash(seed) % PD.AVATAR_COLORS.length];
    const inner = isNamed(item)
      ? esc(item.author.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase())
      : icon(animalOf(item).icon);
    return `<span class="avatar${size ? ' avatar-' + size : ''}" style="--av:${color}" role="img" aria-label="${esc(displayName(item))}">${inner}</span>`;
  }
  function author(item, extra) {
    return `<div class="author">${avatar(item)}<div><strong>${esc(displayName(item))}</strong><span>${extra != null ? extra : relDate(item.createdAt)}</span></div></div>`;
  }
  // Die angemeldete Person – immer anonym mit ihrem Sitzungs-Tier
  const me = () => ({ id: 'me', author: 'Anonym', animal: (PD.auth.current() || {}).animal });

  // ---------- Chips ----------
  const statusChip = (id) => `<span class="chip chip-dot status-${id}">${esc(PD.status(id).label)}</span>`;
  const deptChip = (d) => `<span class="chip chip-dept">${icon((PD.DEPARTMENT_ICONS || {})[d] || 'building-2')}${esc(d)}</span>`;
  const topicChip = (t) => (t ? `<span class="chip chip-topic">${icon('tag')}${esc(t)}</span>` : '');
  const painChip = (t) => (t ? `<span class="chip chip-pain">${icon('triangle-alert')}${esc(t)}</span>` : '');
  // Bezug zu einem KPMG-Kanal (Podcast, Website …)
  function refChip(ref) {
    if (!ref || !PD.REFERENCES[ref.type]) return '';
    const r = PD.REFERENCES[ref.type];
    const pod = ref.type === 'podcast' && PD.podcast(ref.podcastId);
    return `<span class="chip chip-podcast">${icon(r.icon)}${esc(pod ? pod.short : r.label)}</span>`;
  }
  const markChip = (type, count) => `<span class="chip mark-${type}" title="${esc(PD.MARK_TYPES[type].hint)}">${icon(MARK_ICONS[type])}${esc(PD.MARK_TYPES[type].label)}${count != null ? ` · ${count}` : ''}</span>`;
  const effortChip = (e) => `<span class="chip">${icon('gauge')}Aufwand: ${esc((PD.EFFORTS[e] || PD.EFFORTS.mittel).label)}</span>`;
  const MARK_ICONS = { engpass: 'traffic-cone', wartezeit: 'hourglass', doppelarbeit: 'copy', unklar: 'circle-help', ueberfluessig: 'ban' };

  // ---------- Abstimmen & Reaktionen ----------
  function voteBtn(key, count, label) {
    const on = !!PD.app.state.mine.votes[key];
    return `<button type="button" class="vote-btn${on ? ' on' : ''}" data-action="vote" data-key="${key}" data-label="${esc(label)}" aria-pressed="${on}" aria-label="${esc(label)}: ${count}">
      ${icon('arrow-big-up')}<span class="count">${count}</span><span>${esc(label)}</span></button>`;
  }
  function reactions(c) {
    const mine = PD.app.state.mine.reactions || {};
    return `<div class="reactions">${Object.entries(PD.REACTIONS).map(([k, r]) => {
      const on = !!mine[c.id + ':' + k];
      const n = (c.reactions && c.reactions[k]) || 0;
      return `<button type="button" class="reaction${on ? ' on' : ''}" data-action="react" data-comment="${c.id}" data-reaction="${k}" aria-pressed="${on}" aria-label="${esc(r.label)}: ${n}" title="${esc(r.label)}">${icon(r.icon)}<span>${n}</span></button>`;
    }).join('')}</div>`;
  }

  // ---------- Daumen hoch / runter für Prozesse ----------
  // mine.votes['p:ID'] = 'up' | 'down'. Zeigt, wie Kolleg:innen den Prozess bewerten.
  function thumbs(p, vertical) {
    const my = PD.app.state.mine.votes['p:' + p.id];
    const down = p.down || 0;
    const btn = (dir, n, ico, label) => `<button type="button" class="thumb thumb-${dir}${my === dir ? ' on' : ''}" data-action="thumb" data-process="${p.id}" data-dir="${dir}"
      aria-pressed="${my === dir}" aria-label="${label}: ${n}" title="${label}">${icon(ico)}<span>${n}</span></button>`;
    return `<div class="thumbs${vertical ? ' thumbs--vertical' : ''}" role="group" aria-label="Bewertung">
      ${btn('up', p.votes, 'thumbs-up', 'Betrifft mich auch')}${btn('down', down, 'thumbs-down', 'Sehe ich nicht so')}</div>`;
  }
  // Stimmungsbalken: Anteil Daumen hoch
  function mood(p) {
    const up = p.votes, down = p.down || 0, total = up + down;
    const pct = total ? Math.round((up / total) * 100) : 0;
    return `<div class="mood" aria-label="${pct} % Zustimmung bei ${total} Bewertungen">
      <div class="mood-bar"><span style="width:${pct}%"></span></div>
      <span class="small muted">${pct} % Zustimmung · ${total} ${total === 1 ? 'Bewertung' : 'Bewertungen'}</span></div>`;
  }
  // Wer hat mitgemacht? Kleine Avatar-Reihe (anonym)
  function participants(p, max) {
    const seen = new Map();
    const add = (x) => { const a = animalOf(x); if (!isNamed(x) && !seen.has(a.key)) seen.set(a.key, x); };
    add(p);
    p.comments.forEach(add);
    p.proposals.forEach((v) => { add(v); v.comments.forEach(add); });
    (PD.app.state.activity || []).filter((a) => a.processId === p.id).forEach((a) => add({ animal: a.animal, author: 'Anonym' }));
    const all = [...seen.values()];
    const m = max || 5;
    if (all.length < 2) return '';
    return `<span class="avatar-stack" title="${all.length} Kolleg:innen beteiligt">${all.slice(0, m).map((x) => avatar(x, 'sm')).join('')}${all.length > m ? `<span class="more">+${all.length - m}</span>` : ''}<span class="small muted">${all.length} beteiligt</span></span>`;
  }

  // ---------- Aktivität im Team (anonymer Feed) ----------
  const ACT = {
    up: { ico: 'thumbs-up', text: 'gibt Daumen hoch für' },
    down: { ico: 'thumbs-down', text: 'gibt Daumen runter für' },
    mark: { ico: 'map-pin', text: 'markiert einen Hotspot bei' },
    support: { ico: 'lightbulb', text: 'unterstützt einen Vorschlag zu' },
    comment: { ico: 'message-circle', text: 'kommentiert' },
    report: { ico: 'megaphone', text: 'meldet' },
    proposal: { ico: 'flask-conical', text: 'schlägt eine Verbesserung vor für' },
  };
  function activityItems(ps, limit) {
    const ids = new Set(ps.map((p) => p.id));
    const items = (PD.app.state.activity || []).filter((a) => ids.has(a.processId)).map((a) => Object.assign({ author: 'Anonym' }, a));
    ps.forEach((p) => {
      items.push(Object.assign({}, p, { type: 'report', processId: p.id, id: 'r' + p.id }));
      p.comments.forEach((c) => items.push(Object.assign({}, c, { type: 'comment', processId: p.id })));
      p.proposals.forEach((v) => items.push(Object.assign({}, v, { type: 'proposal', processId: p.id })));
    });
    return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit || 8);
  }
  function activityFeed(ps, limit) {
    const list = activityItems(ps, limit);
    if (!list.length) return `<p class="muted small">Noch keine Aktivität in diesem Fachbereich.</p>`;
    return `<ul class="activity">${list.map((a) => {
      const p = PD.app.find(a.processId);
      const t = ACT[a.type] || ACT.comment;
      return `<li>${avatar(a, 'sm')}
        <div><strong>${esc(displayName(a))}</strong> ${esc(t.text)} <a href="#/report/${p.id}">${esc(p.title)}</a>
          <span class="when">${icon(t.ico)}${relDate(a.createdAt)}</span></div></li>`;
    }).join('')}</ul>`;
  }

  // ---------- Legende: Was bedeuten die Status? ----------
  function statusLegend(open) {
    return `<details class="legend"${open ? ' open' : ''}>
      <summary>${icon('info')}Legende: Was bedeuten die Status?</summary>
      <ul class="legend-list">${PD.STATUSES.map((st) => `
        <li><span class="chip chip-dot status-${st.id}">${esc(st.label)}</span>
          <span>${esc(st.desc)} <em>${icon(st.icon)}${esc(st.area)}</em></span></li>`).join('')}
      </ul></details>`;
  }

  // Hinweis auf aktiven Fachbereichs-Filter + Legende (oben auf den Listen-Seiten)
  function listIntro() {
    const d = PD.app.state.myDept;
    return `${d ? `<div class="notice notice--filter">${icon('filter')}<p>Gefiltert nach <strong>${esc(d)}</strong>.</p>
      <button type="button" class="btn btn-sm btn-secondary" data-action="set-dept" data-dept="">Alle Fachbereiche zeigen</button></div>` : ''}${statusLegend()}`;
  }

  // ---------- Forum-Thread mit Eingabefeld ----------
  function comments(list, target, placeholder) {
    const user = me();
    return `
      ${list.length ? `<ul class="thread">${list.map((c) => `
        <li class="post">${avatar(c)}
          <div class="post-body">
            <div class="post-head"><strong>${esc(displayName(c))}</strong><span>${relDate(c.createdAt)}</span></div>
            <p>${esc(c.text)}</p>
            ${reactions(c)}
          </div></li>`).join('')}</ul>`
        : `<p class="muted small">${icon('message-circle')} Noch keine Beiträge – starte die Diskussion.</p>`}
      <form class="composer" data-form="comment" data-target="${target}" novalidate>
        ${avatar(user)}
        <div class="field">
          <label class="sr-only" for="c-${target}">Beitrag schreiben</label>
          <textarea id="c-${target}" name="text" maxlength="1000" placeholder="${esc(placeholder || 'Teile deine Erfahrung …')}"></textarea>
          <div class="composer-foot">
            <input type="text" name="author" maxlength="40" placeholder="Anonym als ${esc(displayName(user))}" aria-label="Name (optional, leer lassen für anonym)">
            <button class="btn btn-primary" type="submit">${icon('send')}Posten</button>
          </div>
        </div>
      </form>`;
  }

  // ---------- Seiten- und Abschnittsköpfe ----------
  function pageHeader({ mod, eyebrow, title, lead, actions }) {
    const m = MODULES[mod] || MODULES.overview;
    return `<header class="page-header" data-mod="${mod}">
      <div class="page-icon" aria-hidden="true">${icon(m.icon)}</div>
      <div class="page-header__text">
        ${eyebrow ? `<p class="eyebrow">${esc(eyebrow)}</p>` : ''}
        <h1>${esc(title)}</h1>
        ${lead ? `<p class="lead">${esc(lead)}</p>` : ''}
      </div>
      ${actions ? `<div class="page-header__actions">${actions}</div>` : ''}
    </header>`;
  }
  function sectionHead({ title, ico, sub, action, mod, bar }) {
    return `<div class="section-head${bar ? ' section-head--bar' : ''}"${mod ? ` data-mod="${mod}"` : ''}>
      <div><h2>${ico ? icon(ico) : ''}${esc(title)}</h2>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}</div>
      ${action || ''}</div>`;
  }
  function empty({ ico, title, text, action }) {
    return `<div class="empty"><div class="empty-icon" aria-hidden="true">${icon(ico || 'inbox')}</div>
      <h3>${esc(title)}</h3>${text ? `<p class="muted">${esc(text)}</p>` : ''}${action || ''}</div>`;
  }
  function kpi({ ico, value, label, highlight }) {
    return `<div class="kpi${highlight ? ' kpi--highlight' : ''}"><div class="kpi-icon" aria-hidden="true">${icon(ico)}</div>
      <div><strong>${value}</strong><span>${esc(label)}</span></div></div>`;
  }
  function backLink(href, label) {
    return `<a class="back" href="${href}">${icon('arrow-left')}${esc(label)}</a>`;
  }
  function notFound() {
    return empty({ ico: 'search-x', title: 'Seite nicht gefunden', text: 'Diesen Prozess gibt es nicht (mehr).',
      action: `<a class="btn btn-primary" href="#/">${icon('house')}Zur Übersicht</a>` });
  }

  // ---------- Zeitstrahl eines Prozesses ----------
  function journey(p, here) {
    const stage = PD.status(p.status).stage;
    const sub = [
      relDate(p.createdAt),
      p.steps.length ? `${p.steps.length} Schritte` : 'offen',
      p.proposals.length ? `${p.proposals.length} Vorschläge` : 'offen',
      PD.status(p.status).label,
    ];
    return `<ol class="journey" aria-label="Stationen dieses Prozesses" data-mod="${here}">${FLOW.map((id, i) => {
      const m = MODULES[id];
      const state = stage > i ? 'done' : stage === i ? 'current' : '';
      const nodeIcon = state === 'done' ? 'check' : m.icon;
      return `<li class="${state}${id === here ? ' here' : ''}">
        <a href="#/${id}/${p.id}"${id === here ? ' aria-current="step"' : ''}>
          <span class="node">${icon(nodeIcon)}</span>
          <strong>${esc(m.verb)}</strong><span class="sub">${esc(sub[i])}</span>
          <span class="sr-only">${state === 'done' ? '(erledigt)' : state === 'current' ? '(aktuell)' : '(offen)'}</span>
        </a></li>`;
    }).join('')}</ol>`;
  }

  // ---------- Podcast-Karte ----------
  function podcastCard(pod, opts) {
    const o = opts || {};
    const eps = (pod.episodes || []).slice(0, o.episodes != null ? o.episodes : 5);
    return `<article class="card podcast" data-mod="podcasts">
      <div class="podcast-cover" aria-hidden="true">${icon('podcast')}<b>${esc(pod.short)}</b></div>
      <div>
        <p class="eyebrow">${icon('headphones')}KPMG Podcast</p>
        <h3>${esc(pod.title)}</h3>
        ${pod.host ? `<p class="small muted" style="margin:0 0 6px">mit ${esc(pod.host)}</p>` : ''}
        <p class="desc">${esc(pod.description)}</p>
        <div class="podcast-links">
          <a class="btn btn-sm btn-secondary" href="${esc(pod.page)}" target="_blank" rel="noopener">${icon('external-link')}KPMG-Seite</a>
          ${pod.spotify ? `<a class="btn btn-sm btn-secondary" href="${esc(pod.spotify)}" target="_blank" rel="noopener">${icon('music')}Spotify</a>` : ''}
          ${pod.apple ? `<a class="btn btn-sm btn-secondary" href="${esc(pod.apple)}" target="_blank" rel="noopener">${icon('mic')}Apple Podcasts</a>` : ''}
        </div>
      </div>
      ${eps.length ? `<ul class="episodes">${eps.map((ep) => `
        <li class="episode">
          <button type="button" class="play" data-action="play-episode" data-episode="${esc(ep.spotifyId)}" data-title="${esc(ep.title)}" aria-label="Folge abspielen: ${esc(ep.title)}">${icon('play')}</button>
          <div><strong>${esc(ep.title)}</strong><span>${dateLabel(ep.date)} · Spotify</span></div>
        </li>`).join('')}</ul>
        <p class="xsmall muted" style="grid-column:1/-1;margin:0">${icon('shield')} Erst beim Klick auf Play wird der Spotify-Player geladen und Daten an Spotify übertragen.</p>` : ''}
    </article>`;
  }

  // ---------- Kurze Rückmeldung ----------
  let toastTimer;
  function toast(msg, ico) {
    const el = document.getElementById('toast');
    el.innerHTML = `${icon(ico || 'circle-check')}<span>${esc(msg)}</span>`;
    hydrate();
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
  }

  // ---------- Logo (Wort-Bild-Marke von Prozess-Detox) ----------
  // dark = für helle Hintergründe (blaue Fläche), sonst für dunkle Hintergründe
  PD.logo = (dark) => `<svg class="brand-mark" viewBox="0 0 40 40" aria-hidden="true">
    <rect width="40" height="40" rx="10" fill="${dark ? '#00338d' : '#ffffff'}" fill-opacity="${dark ? '1' : '.14'}"/>
    <path d="M8 26c5 0 5.5-12 12-12s7 12 12 12" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <circle cx="32" cy="26" r="3.2" fill="#00b8f5"/></svg>`;

  PD.ui = {
    MODULES, FLOW, esc, fmt, hours, relDate, dateLabel, icon, hydrate,
    avatar, author, displayName, animalOf, me,
    statusChip, deptChip, topicChip, painChip, refChip, markChip, effortChip, MARK_ICONS,
    thumbs, mood, participants, activityFeed, statusLegend, listIntro, isNamed,
    voteBtn, reactions, comments, pageHeader, sectionHead, empty, kpi, backLink, notFound, journey, podcastCard, toast,
  };
})();
