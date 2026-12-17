/*
 * Prozess-Detox – KI-Assistent „Dexi“ (Chat-Widget unten rechts).
 *
 * ┌──────────────────────────────────────────────────────────────────────┐
 * │  KI-ANBINDUNG – VORBEREITET, ABER AUSGESCHALTET                      │
 * │                                                                      │
 * │  Aktuell antwortet Dexi lokal mit festen Regeln (kostenlos, offline).│
 * │  Für echte KI-Antworten:                                             │
 * │   1. Einen kleinen eigenen Server ("Proxy") bauen, der die KI-API    │
 * │      aufruft. Der API-Schlüssel liegt NUR dort – niemals hier im     │
 * │      Browser-Code und niemals im Git-Repository.                     │
 * │   2. Unten AI_CONFIG.enabled = true und endpoint setzen.             │
 * │   3. Der Proxy bekommt { question, history, context } als JSON und   │
 * │      antwortet mit { answer: "..." }.                                │
 * │  Fällt die KI aus oder ist das Limit erreicht, antwortet Dexi lokal. │
 * └──────────────────────────────────────────────────────────────────────┘
 */
(function () {
  'use strict';

  const PD = window.PD;

  const AI_CONFIG = {
    enabled: false,          // ← auf true setzen, sobald der Proxy läuft
    endpoint: '',            // z. B. 'https://dein-proxy.example.com/api/dexi'
    timeoutMs: 15000,        // Abbruch nach 15 Sekunden → lokale Antwort
    maxQuestionLength: 500,  // lange Eingaben werden gekürzt (spart Kosten)
    maxRequestsPerSession: 20, // einfache Kostenbremse pro Browser-Sitzung
    // Das monatliche Kostenlimit (Vorschlag aus dem Brief: 5 €) wird im Proxy durchgesetzt.
  };

  let requestsUsed = 0;
  const history = []; // { role: 'user' | 'assistant', text }

  // ---------- Dexi als SVG (kleiner Otter) ----------
  function pet(cls) {
    return `<svg class="${cls || ''}" viewBox="0 0 64 64" role="img" aria-label="Dexi, der Detox-Otter">
      <circle cx="14" cy="18" r="6.5" fill="#8a6548"/><circle cx="50" cy="18" r="6.5" fill="#8a6548"/>
      <circle cx="14" cy="18" r="3.2" fill="#f3c6a6"/><circle cx="50" cy="18" r="3.2" fill="#f3c6a6"/>
      <circle cx="32" cy="34" r="23" fill="#8a6548"/>
      <ellipse cx="32" cy="42" rx="14.5" ry="10.5" fill="#f4e1cc"/>
      <circle cx="23" cy="31" r="4.3" fill="#0c233c"/><circle cx="41" cy="31" r="4.3" fill="#0c233c"/>
      <circle cx="24.6" cy="29.4" r="1.5" fill="#fff"/><circle cx="42.6" cy="29.4" r="1.5" fill="#fff"/>
      <circle cx="16.5" cy="40" r="3.6" fill="#ff8fb1" opacity=".55"/><circle cx="47.5" cy="40" r="3.6" fill="#ff8fb1" opacity=".55"/>
      <ellipse cx="32" cy="38" rx="3.8" ry="2.7" fill="#0c233c"/>
      <path d="M28 42.5q4 3.8 8 0" stroke="#0c233c" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <path d="M20 41h-7M20 44l-6 2M44 41h7M44 44l6 2" stroke="#6b4c35" stroke-width="1" stroke-linecap="round"/>
      <path d="M23 53l9 3.5-9 3.5zM41 53l-9 3.5 9 3.5z" fill="#7213ea"/><circle cx="32" cy="56.5" r="2.4" fill="#5b0fc0"/>
    </svg>`;
  }

  // ---------- Lokale Antworten (ohne KI) ----------
  const link = (href, label) => `<a href="${href}" data-close-assistant>${PD.ui.esc(label)}</a>`;

  function topPriority() {
    const st = PD.app.state;
    const prios = PD.priorities(st.processes);
    return st.processes.filter((p) => prios[p.id] && p.status !== 'umgesetzt')
      .sort((a, b) => prios[b.id].score - prios[a.id].score)[0];
  }

  function processSummary(p) {
    const { esc, hours } = PD.ui;
    const hot = PD.hotspot(p);
    const lead = PD.leadProposal(p);
    return `„${esc(p.title)}“ (${esc(p.department)}) ist gerade im Status ${esc(PD.status(p.status).label)}.\n` +
      `Aufwand heute: ca. ${hours(PD.hoursPerYear(p, PD.currentMinutes(p)))} pro Jahr, ${p.steps.length} kartierte Schritte.` +
      (hot ? `\nGrößter Hotspot: „${esc(hot.label)}“ (${PD.markTotal(hot)} Markierungen).` : '') +
      (lead ? `\nBester Vorschlag: „${esc(lead.title)}“ – spart ca. ${hours(PD.savedHours(p, lead))} pro Jahr.` : '\nEs gibt noch keinen Verbesserungsvorschlag.') +
      `\n→ ${link('#/report/' + p.id, 'Zur Meldung')} · ${link('#/mapping/' + p.id, 'Mapping')} · ${link('#/lab/' + p.id, 'Lab')}`;
  }

  function answerLocally(q) {
    const t = q.toLowerCase();
    const st = PD.app.state;
    const { hours } = PD.ui;

    // 1) Frage nach einem konkreten Prozess?
    const hit = st.processes.find((p) => p.title.toLowerCase().split(/[\s-]+/).some((w) => w.length > 5 && t.includes(w)));
    if (/tmt|podcast/.test(t)) {
      const tmt = st.processes.find((p) => p.podcastId === 'tmt-talk');
      return 'TMT Talk ist der KPMG-Podcast für Entscheider:innen aus Technologie, Medien und Telekommunikation (Host: Katja Modder).\n' +
        (tmt ? processSummary(tmt) + '\n' : '') + `Alle Folgen findest du unter ${link('#/podcasts', 'KPMG Podcasts')}.`;
    }
    if (/anonym|datenschutz|name|sieht wer|wer sieht/.test(t)) {
      return 'Alles ist anonym möglich: Ohne Namen erscheinst du mit einem zufälligen Tier-Avatar (z. B. „Anonymer Panda“). ' +
        'Deine Anmeldedaten werden im Prototyp nicht gespeichert. Bitte nenne in Beiträgen keine Namen von Kolleg:innen – es geht um Abläufe, nicht um Personen.';
    }
    if (hit) return processSummary(hit);
    if (/meld|report|einreich|problem/.test(t)) {
      return `Einen Prozess meldest du in zwei Minuten: Titel, Abteilung, kurze Beschreibung, wie oft er vorkommt und wie lange er dauert. Optional kannst du einen KPMG-Podcast verknüpfen.\n→ ${link('#/report/neu', 'Jetzt Prozess melden')}`;
    }
    if (/mapping|kartier|schritt|markier|hotspot/.test(t)) {
      return `Im Process Mapping zerlegt ihr den Ablauf in Schritte und markiert Probleme: Engpass, Wartezeit, Doppelarbeit, Unklar oder Überflüssig. Der Schritt mit den meisten Markierungen wird als Hotspot angezeigt.\n→ ${link('#/mapping', 'Zum Mapping')}`;
    }
    if (/lab|vorschlag|verbesser|idee/.test(t)) {
      return `Im Process Lab startest du mit einer Kopie des Ist-Ablaufs, streichst oder änderst Schritte – und siehst live, wie viele Stunden pro Jahr das spart. Andere können deinen Vorschlag unterstützen und weiterentwickeln.\n→ ${link('#/lab', 'Zum Lab')}`;
    }
    if (/priori|score|ranking|reihenfolge|impact|umsetz|status/.test(t)) {
      const top = topPriority();
      return 'Der Score (0–100) setzt sich zusammen aus Nutzen (max. 50 Punkte, eingesparte Stunden), Zustimmung (max. 30, Stimmen) und Aufwand (max. 20, je niedriger desto mehr Punkte).' +
        (top ? `\nAktuell auf Platz 1: „${PD.ui.esc(top.title)}“.` : '') + `\n→ ${link('#/impact', 'Zum Impact Tracker')}`;
    }
    if (/wie viel|wieviel|zahlen|statistik|stunden|gespart/.test(t)) {
      const lost = st.processes.reduce((s, p) => s + PD.hoursPerYear(p, PD.currentMinutes(p)), 0);
      const saved = st.processes.filter((p) => p.status === 'umgesetzt').reduce((s, p) => s + PD.savedHours(p, PD.leadProposal(p)), 0);
      return `Bisher sind ${st.processes.length} Prozesse gemeldet. Sie kosten zusammen ca. ${hours(lost)} pro Jahr. Umgesetzte Ideen sparen bereits ca. ${hours(saved)} pro Jahr.`;
    }
    if (/wer bist|was bist|ki|künstlich|chatgpt|claude|api/.test(t)) {
      return 'Ich bin Dexi, der Detox-Otter. Im Moment antworte ich mit festen Regeln (Demo-Modus). Die Anbindung an eine echte KI ist im Code vorbereitet – dafür braucht es noch einen eigenen Server mit API-Schlüssel.';
    }
    if (/hallo|hi\b|hey|moin|servus|guten/.test(t)) {
      return 'Hallo! Schön, dass du da bist. Frag mich zum Beispiel, wie du einen Prozess meldest, wie priorisiert wird oder wie es um den TMT-Talk-Prozess steht.';
    }
    if (/danke/.test(t)) return 'Gern geschehen! 🦦';
    return 'Da bin ich mir nicht sicher. Ich kann dir erklären, wie Melden, Mapping, Lab und Impact Tracker funktionieren, wie anonym alles ist oder wie es um einen bestimmten Prozess steht – nenn einfach seinen Namen.';
  }

  // ---------- Echte KI über eigenen Proxy (vorbereitet) ----------
  async function askRemote(question) {
    if (!AI_CONFIG.enabled || !AI_CONFIG.endpoint) return null;
    if (requestsUsed >= AI_CONFIG.maxRequestsPerSession) return null; // Kostenbremse
    requestsUsed += 1;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), AI_CONFIG.timeoutMs);
    try {
      const st = PD.app.state;
      const res = await fetch(AI_CONFIG.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl.signal,
        body: JSON.stringify({
          question: question.slice(0, AI_CONFIG.maxQuestionLength),
          history: history.slice(-6),
          // Nur nicht-persönliche Kontextdaten mitsenden
          context: st.processes.map((p) => ({ title: p.title, department: p.department, status: p.status, steps: p.steps.map((s) => s.label) })),
        }),
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      return typeof data.answer === 'string' ? PD.ui.esc(data.answer) : null;
    } catch (e) {
      console.warn('KI nicht erreichbar, nutze lokale Antwort.', e);
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  // ---------- Oberfläche ----------
  const SUGGESTIONS = ['Wie melde ich einen Prozess?', 'Ist das wirklich anonym?', 'Wie wird priorisiert?', 'Wie steht es um TMT Talk?'];

  function mount(root) {
    const { icon, esc } = PD.ui;
    root.innerHTML = `
      <button type="button" class="assistant-fab" id="dexi-fab" aria-expanded="false" aria-controls="dexi-panel" aria-label="KI-Assistent Dexi öffnen">
        ${pet()}<span class="bubble" aria-hidden="true">Fragen? Ich helfe!</span>
      </button>
      <section class="assistant-panel" id="dexi-panel" role="dialog" aria-modal="false" aria-labelledby="dexi-title" hidden>
        <header class="assistant-head">
          ${pet('pet')}
          <div><strong id="dexi-title">Dexi · dein Detox-Assistent</strong>
            <span class="ai-badge">${icon('sparkles')}${AI_CONFIG.enabled ? 'KI aktiv' : 'Demo-Modus · KI vorbereitet'}</span></div>
          <button type="button" class="btn btn-ghost btn-icon" id="dexi-close" aria-label="Assistent schließen">${icon('x')}</button>
        </header>
        <div class="assistant-log" id="dexi-log" aria-live="polite"></div>
        <div class="assistant-suggest">${SUGGESTIONS.map((s) => `<button type="button" data-suggest="${esc(s)}">${esc(s)}</button>`).join('')}</div>
        <form class="assistant-form" id="dexi-form">
          <label class="sr-only" for="dexi-input">Frage an Dexi</label>
          <input id="dexi-input" type="text" maxlength="${AI_CONFIG.maxQuestionLength}" placeholder="Frag mich etwas …" autocomplete="off">
          <button class="btn btn-primary btn-icon" type="submit" aria-label="Senden">${icon('send')}</button>
        </form>
      </section>`;

    const fab = root.querySelector('#dexi-fab');
    const panel = root.querySelector('#dexi-panel');
    const log = root.querySelector('#dexi-log');
    const input = root.querySelector('#dexi-input');

    function add(role, html) {
      const div = document.createElement('div');
      div.className = 'msg ' + (role === 'user' ? 'msg-user' : 'msg-bot');
      div.innerHTML = html;
      log.appendChild(div);
      log.scrollTop = log.scrollHeight;
      return div;
    }
    function open(state) {
      panel.hidden = !state;
      fab.setAttribute('aria-expanded', String(state));
      fab.setAttribute('aria-label', state ? 'KI-Assistent Dexi schließen' : 'KI-Assistent Dexi öffnen');
      if (state) {
        if (!log.children.length) add('bot', 'Hallo, ich bin Dexi! 🦦 Ich beantworte Fragen zu Prozess-Detox und zu gemeldeten Prozessen.');
        input.focus();
      } else {
        fab.focus();
      }
    }
    async function ask(question) {
      const q = question.trim();
      if (!q) return;
      add('user', esc(q));
      history.push({ role: 'user', text: q });
      const typing = add('bot', 'Dexi denkt nach …');
      typing.classList.add('msg-typing');
      const remote = await askRemote(q);
      const answer = remote || answerLocally(q);
      await new Promise((r) => setTimeout(r, remote ? 0 : 350)); // kurze "Denkpause"
      typing.classList.remove('msg-typing');
      typing.innerHTML = answer;
      history.push({ role: 'assistant', text: typing.textContent });
      log.scrollTop = log.scrollHeight;
    }

    fab.addEventListener('click', () => open(panel.hidden));
    root.querySelector('#dexi-close').addEventListener('click', () => open(false));
    root.querySelector('#dexi-form').addEventListener('submit', (e) => { e.preventDefault(); const q = input.value; input.value = ''; ask(q); });
    root.addEventListener('click', (e) => {
      const s = e.target.closest('[data-suggest]');
      if (s) ask(s.dataset.suggest);
      if (e.target.closest('[data-close-assistant]') && window.matchMedia('(max-width: 720px)').matches) open(false);
    });
    panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') open(false); });
    PD.ui.hydrate();
  }

  PD.assistant = { mount, pet, answerLocally, AI_CONFIG };
})();
