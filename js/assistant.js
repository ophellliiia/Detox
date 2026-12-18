/*
 * Prozess-Detox – KI-Assistent  (Chat-Widget unten rechts).
 *
 * ┌──────────────────────────────────────────────────────────────────────┐
 * │  KI-ANBINDUNG – VORBEREITET, ABER AUSGESCHALTET                      │
 * │                                                                      │
 * │  Aktuell antwortet der Assistent lokal mit festen Regeln (offline). │
 * │  Für echte KI-Antworten:                                             │
 * │   1. Einen kleinen eigenen Server ("Proxy") bauen, der die KI-API    │
 * │      aufruft. Der API-Schlüssel liegt NUR dort – niemals hier im     │
 * │      Browser-Code und niemals im Git-Repository.                     │
 * │   2. Unten AI_CONFIG.enabled = true und endpoint setzen.             │
 * │   3. Der Proxy bekommt { question, history, context } als JSON und   │
 * │      antwortet mit { answer: "..." }.                                │
 * │  Fällt die KI aus oder ist das Limit erreicht: lokale Antworten.   │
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

  // ---------- Signet des Assistenten (schlicht, im Stil der App) ----------
  function pet(cls) {
    return `<svg class="${cls || ''}" viewBox="0 0 40 40" role="img" aria-label="Detox-Assistent">
      <defs><linearGradient id="ai-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#00338d"/><stop offset="1" stop-color="#7213ea"/></linearGradient></defs>
      <rect width="40" height="40" rx="12" fill="url(#ai-g)"/>
      <path d="M20 9l2.6 6.9L29.5 18.5l-6.9 2.6L20 28l-2.6-6.9L10.5 18.5l6.9-2.6z" fill="#fff"/>
      <circle cx="29" cy="29" r="2.6" fill="#00b8f5"/>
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
      const tmt = st.processes.find((p) => p.reference && p.reference.podcastId === 'tmt-talk');
      return 'TMT Talk ist der KPMG-Podcast für Entscheider:innen aus Technologie, Medien und Telekommunikation (Host: Katja Modder).\n' +
        (tmt ? processSummary(tmt) + '\n' : '') + `Alle Folgen findest du unter ${link('#/podcasts', 'KPMG Podcasts')}.`;
    }
    if (/meine|eigene|eingereicht/.test(t)) {
      return `Alles, was du eingereicht hast, findest du unter ${link('#/meine', 'Meine Prozesse')} – mit Status, Daumen und neuesten Updates.`;
    }
    if (/daumen|bewert|like/.test(t)) {
      return 'Bei jeder Meldung kannst du Daumen hoch („betrifft mich auch“) oder Daumen runter geben. Daumen hoch zählen in die Priorisierung, Daumen runter ziehen ab.';
    }
    if (/fachbereich|abteilung|bereich/.test(t)) {
      return 'Oben in der Leiste wählst du deinen Fachbereich. Dann zeigen Übersicht, Meldungen, Mapping, Lab und Impact nur dessen Prozesse.';
    }
    if (/anonym|datenschutz|name|sieht wer|wer sieht/.test(t)) {
      return 'Alles ist anonym möglich: Ohne Namen erscheinst du mit einem zufälligen Tier-Avatar (z. B. „Anonymer Panda“). ' +
        'Deine Anmeldedaten werden im Prototyp nicht gespeichert. Bitte nenne in Beiträgen keine Namen von Kolleg:innen – es geht um Abläufe, nicht um Personen.';
    }
    if (hit) return processSummary(hit);
    if (/meld|report|einreich|problem/.test(t)) {
      return `Einen Prozess meldest du in zwei Minuten: Titel, Fachbereich, Themengebiet, Art des Problems und größtes Problem auswählen, kurz beschreiben und Zeit schätzen. Bei Marketing Communications kannst du zusätzlich einen Kanal (z. B. Podcast oder Website) verknüpfen.\n→ ${link('#/report/neu', 'Jetzt Prozess melden')}`;
    }
    if (/mapping|kartier|schritt|markier|hotspot/.test(t)) {
      return `Im Process Mapping zerlegt ihr den Ablauf in Schritte und markiert Probleme: Engpass, Wartezeit, Doppelarbeit, Unklar oder Überflüssig. Der Schritt mit den meisten Markierungen wird als Hotspot angezeigt.\n→ ${link('#/mapping', 'Zum Mapping')}`;
    }
    if (/wie verbesser|methode|tipp/.test(t)) {
      return `Gute Fragen für jeden Schritt: Können wir ihn weglassen? Zusammenlegen? Daten nur einmal erfassen? Digitalisieren oder automatisieren? Freigaben erst ab einer Schwelle? Im ${link('#/lab', 'Process Lab')} findest du dazu einen Werkzeugkasten mit Beispielen und einer Checkliste.`;
    }
    if (/lab|vorschlag|verbesser|idee/.test(t)) {
      return `Im Process Lab startest du mit einer Kopie des Ist-Ablaufs, streichst oder änderst Schritte – und siehst live, wie viele Stunden pro Jahr das spart. Andere können deinen Vorschlag unterstützen und weiterentwickeln.\n→ ${link('#/lab', 'Zum Lab')}`;
    }
    if (/priori|score|ranking|reihenfolge|impact|umsetz|status/.test(t)) {
      const top = topPriority();
      return 'Der Score (0–100) setzt sich zusammen aus Nutzen (max. 50 Punkte, eingesparte Stunden), Zustimmung (max. 30, Daumen hoch minus runter) und Aufwand (max. 20, je niedriger desto mehr Punkte).' +
        (top ? `\nAktuell auf Platz 1: „${PD.ui.esc(top.title)}“.` : '') + `\n→ ${link('#/impact', 'Zum Impact Tracker')}`;
    }
    if (/wie viel|wieviel|zahlen|statistik|stunden|gespart/.test(t)) {
      const lost = st.processes.reduce((s, p) => s + PD.hoursPerYear(p, PD.currentMinutes(p)), 0);
      const saved = st.processes.filter((p) => p.status === 'umgesetzt').reduce((s, p) => s + PD.savedHours(p, PD.leadProposal(p)), 0);
      return `Bisher sind ${st.processes.length} Prozesse gemeldet. Sie kosten zusammen ca. ${hours(lost)} pro Jahr. Umgesetzte Ideen sparen bereits ca. ${hours(saved)} pro Jahr.`;
    }
    if (/wer bist|was bist|ki|künstlich|chatgpt|claude|api/.test(t)) {
      return 'Ich bin der Detox-Assistent. Im Moment antworte ich mit festen Regeln (Demo-Modus). Die Anbindung an eine echte KI ist im Code vorbereitet – dafür braucht es noch einen eigenen Server mit API-Schlüssel.';
    }
    if (/hallo|hi\b|hey|moin|servus|guten/.test(t)) {
      return 'Hallo! Schön, dass du da bist. Frag mich zum Beispiel, wie du einen Prozess meldest, wie priorisiert wird oder wie du einen Ablauf verbessern kannst.';
    }
    if (/danke/.test(t)) return 'Gern geschehen!';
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
  const SUGGESTIONS = ['Wie melde ich einen Prozess?', 'Ist das wirklich anonym?', 'Wie wird priorisiert?', 'Wie verbessere ich einen Ablauf?'];

  function mount(root) {
    const { icon, esc } = PD.ui;
    root.innerHTML = `
      <button type="button" class="assistant-fab" id="dexi-fab" aria-expanded="false" aria-controls="dexi-panel" aria-label="KI-Assistent öffnen">
        ${pet()}<span class="fab-label">Fragen?<small>Assistent</small></span>
      </button>
      <section class="assistant-panel" id="dexi-panel" role="dialog" aria-modal="false" aria-labelledby="dexi-title" hidden>
        <header class="assistant-head">
          ${pet('pet')}
          <div><strong id="dexi-title">Detox-Assistent</strong>
            <span class="ai-badge">${icon('sparkles')}${AI_CONFIG.enabled ? 'KI aktiv' : 'Demo-Modus · KI vorbereitet'}</span></div>
          <button type="button" class="btn btn-ghost btn-icon" id="dexi-close" aria-label="Assistent schließen">${icon('x')}</button>
        </header>
        <div class="assistant-log" id="dexi-log" aria-live="polite"></div>
        <div class="assistant-suggest">${SUGGESTIONS.map((s) => `<button type="button" data-suggest="${esc(s)}">${esc(s)}</button>`).join('')}</div>
        <form class="assistant-form" id="dexi-form">
          <label class="sr-only" for="dexi-input">Frage an den Assistenten</label>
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
      fab.setAttribute('aria-label', state ? 'KI-Assistent schließen' : 'KI-Assistent öffnen');
      if (state) {
        if (!log.children.length) add('bot', 'Hallo! Ich bin der Detox-Assistent. Ich beantworte Fragen zu Prozess-Detox und zu gemeldeten Prozessen.');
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
      const typing = add('bot', 'Einen Moment …');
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
