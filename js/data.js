/*
 * Prozess-Detox – Daten, Beispieldaten, Berechnungen und Speicherung.
 * Alle Daten liegen nur im localStorage dieses Browsers (kein Server).
 * Die Beispieldaten sind komplett ausgedacht.
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'prozess-detox-v1';

  const FREQUENCIES = {
    taeglich: { label: 'Täglich', perYear: 220 },
    woechentlich: { label: 'Wöchentlich', perYear: 48 },
    monatlich: { label: 'Monatlich', perYear: 12 },
    quartalsweise: { label: 'Quartalsweise', perYear: 4 },
    jaehrlich: { label: 'Jährlich', perYear: 1 },
  };

  const DEPARTMENTS = [
    'Personal (HR)', 'Finanzen', 'Einkauf', 'IT', 'Vertrieb',
    'Marketing', 'Produktion', 'Verwaltung',
  ];

  // Reihenfolge = Ablauf im Tool. "stage" = welcher der 4 Bereiche gerade dran ist.
  const STATUSES = [
    { id: 'gemeldet', label: 'Gemeldet', stage: 0 },
    { id: 'analyse', label: 'In Analyse', stage: 1 },
    { id: 'lab', label: 'Im Lab', stage: 2 },
    { id: 'priorisiert', label: 'Priorisiert', stage: 3 },
    { id: 'umsetzung', label: 'In Umsetzung', stage: 3 },
    { id: 'umgesetzt', label: 'Umgesetzt', stage: 4 },
  ];

  const MARK_TYPES = {
    engpass: { label: 'Engpass', hint: 'Hier staut sich die Arbeit' },
    wartezeit: { label: 'Wartezeit', hint: 'Man wartet auf andere' },
    doppelarbeit: { label: 'Doppelarbeit', hint: 'Daten werden mehrfach erfasst' },
    unklar: { label: 'Unklar', hint: 'Niemand weiß genau, wie es geht' },
    ueberfluessig: { label: 'Überflüssig', hint: 'Schritt bringt keinen Nutzen' },
  };

  const EFFORTS = {
    niedrig: { label: 'Niedrig', points: 20 },
    mittel: { label: 'Mittel', points: 12 },
    hoch: { label: 'Hoch', points: 5 },
  };

  // ---------- Hilfen ----------
  let counter = 0;
  function uid() {
    counter += 1;
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + counter;
  }
  function daysAgo(n) {
    return new Date(Date.now() - n * 86400000).toISOString();
  }
  function emptyMarks() {
    return { engpass: 0, wartezeit: 0, doppelarbeit: 0, unklar: 0, ueberfluessig: 0 };
  }
  function step(label, role, minutes, marks) {
    return { id: uid(), label, role, minutes, marks: Object.assign(emptyMarks(), marks || {}), notes: [] };
  }
  function comment(text, days, author) {
    return { id: uid(), author: author || 'Anonym', text, createdAt: daysAgo(days) };
  }

  // ---------- Beispieldaten (fiktive "Nordlicht GmbH") ----------
  function seed() {
    const reise = {
      id: uid(),
      title: 'Reisekostenabrechnung',
      department: 'Finanzen',
      description: 'Für jede Dienstreise muss ein Excel-Formular ausgefüllt, ausgedruckt, von zwei Führungskräften unterschrieben und per Hauspost an die Buchhaltung geschickt werden. Dort wird alles noch einmal abgetippt. Bis das Geld da ist, vergehen oft 6 Wochen.',
      frequency: 'monatlich',
      estimatedMinutes: 120,
      affected: 80,
      author: 'Anonym',
      createdAt: daysAgo(41),
      votes: 23,
      status: 'umsetzung',
      comments: [
        comment('Ich habe letztes Jahr eine Abrechnung dreimal ausdrucken müssen, weil eine Unterschrift fehlte.', 39),
        comment('Bei uns im Vertrieb ist das jede Woche Thema.', 36),
      ],
      steps: [
        step('Belege sammeln und scannen', 'Mitarbeitende', 15),
        step('Excel-Formular ausfüllen', 'Mitarbeitende', 25, { unklar: 6, doppelarbeit: 4 }),
        step('Ausdrucken und unterschreiben', 'Mitarbeitende', 5, { ueberfluessig: 9 }),
        step('Unterschrift Teamleitung', 'Teamleitung', 10, { wartezeit: 7 }),
        step('Unterschrift Abteilungsleitung', 'Abteilungsleitung', 10, { wartezeit: 8, ueberfluessig: 5 }),
        step('Per Hauspost an Buchhaltung', 'Mitarbeitende', 10, { ueberfluessig: 6 }),
        step('Daten manuell ins ERP übertragen', 'Buchhaltung', 20, { doppelarbeit: 11 }),
        step('Rückfragen per E-Mail klären', 'Buchhaltung', 15, { engpass: 4 }),
      ],
      proposals: [],
      impact: { chosenProposalId: null, owner: 'Finanzen', dueDate: '', updates: [] },
    };
    reise.steps[6].notes.push(comment('Das ERP hat eigentlich eine Import-Funktion – die nutzt nur niemand.', 30));
    const reiseA = {
      id: uid(),
      title: 'Digitale Abrechnung per App',
      description: 'Belege werden mit dem Handy fotografiert, das Formular füllt sich teilweise selbst aus. Nur noch eine digitale Freigabe durch die Teamleitung, danach automatischer Import ins ERP.',
      effort: 'mittel',
      author: 'Anonym',
      createdAt: daysAgo(30),
      votes: 17,
      comments: [comment('Unbedingt mit Stichproben statt Vollprüfung kombinieren.', 28)],
      steps: [
        step('Belege per Handy fotografieren', 'Mitarbeitende', 5),
        step('Formular in der App ausfüllen (vorausgefüllt)', 'Mitarbeitende', 10),
        step('Digitale Freigabe Teamleitung', 'Teamleitung', 3),
        step('Automatischer Import ins ERP', 'System', 0),
        step('Stichprobenprüfung Buchhaltung', 'Buchhaltung', 5),
      ],
    };
    const reiseB = {
      id: uid(),
      title: 'Nur noch eine Unterschrift',
      description: 'Schnelle Zwischenlösung: Die zweite Unterschrift der Abteilungsleitung entfällt bis 500 €. Formular wird als PDF per E-Mail geschickt statt per Hauspost.',
      effort: 'niedrig',
      author: 'Anonym',
      createdAt: daysAgo(27),
      votes: 9,
      comments: [],
      steps: [
        step('Belege sammeln und scannen', 'Mitarbeitende', 15),
        step('Excel-Formular ausfüllen', 'Mitarbeitende', 25),
        step('Unterschrift Teamleitung (digital)', 'Teamleitung', 5),
        step('PDF per E-Mail an Buchhaltung', 'Mitarbeitende', 2),
        step('Daten manuell ins ERP übertragen', 'Buchhaltung', 20),
        step('Rückfragen per E-Mail klären', 'Buchhaltung', 10),
      ],
    };
    reise.proposals = [reiseA, reiseB];
    reise.impact = {
      chosenProposalId: reiseA.id,
      owner: 'Finanzen',
      dueDate: '2027-03-31',
      updates: [
        { id: uid(), text: 'Vorschlag von der Geschäftsführung freigegeben.', status: 'priorisiert', createdAt: daysAgo(20) },
        { id: uid(), text: 'Pilot mit dem Vertriebsteam gestartet. Erste 30 Abrechnungen laufen über die App.', status: 'umsetzung', createdAt: daysAgo(6) },
      ],
    };

    const urlaub = {
      id: uid(),
      title: 'Urlaubsantrag auf Papier',
      department: 'Personal (HR)',
      description: 'Urlaub wird per Papierformular beantragt. Wie viele Tage man noch hat, muss man per E-Mail bei HR erfragen. HR trägt alles zusätzlich in eine Excel-Liste ein.',
      frequency: 'monatlich',
      estimatedMinutes: 35,
      affected: 250,
      author: 'Anonym',
      createdAt: daysAgo(120),
      votes: 31,
      status: 'umgesetzt',
      comments: [comment('Endlich! Das neue Portal ist super.', 10)],
      steps: [
        step('Resturlaub per E-Mail bei HR erfragen', 'Mitarbeitende', 10, { wartezeit: 12 }),
        step('Papierformular ausfüllen', 'Mitarbeitende', 5, { ueberfluessig: 8 }),
        step('Unterschrift Vorgesetzte', 'Teamleitung', 5, { wartezeit: 6 }),
        step('Formular an HR weitergeben', 'Mitarbeitende', 5, { ueberfluessig: 7 }),
        step('HR überträgt in Excel-Liste', 'HR', 5, { doppelarbeit: 10 }),
        step('Bestätigung per Hauspost', 'HR', 5, { ueberfluessig: 4 }),
      ],
      proposals: [],
      impact: null,
    };
    const urlaubA = {
      id: uid(),
      title: 'Self-Service im HR-Portal',
      description: 'Resturlaub ist im bestehenden HR-Portal sichtbar. Antrag und Freigabe laufen mit zwei Klicks digital.',
      effort: 'niedrig',
      author: 'Anonym',
      createdAt: daysAgo(100),
      votes: 26,
      comments: [],
      steps: [
        step('Antrag im HR-Portal stellen (Resturlaub sichtbar)', 'Mitarbeitende', 3),
        step('Digitale Freigabe Vorgesetzte', 'Teamleitung', 2),
      ],
    };
    urlaub.proposals = [urlaubA];
    urlaub.impact = {
      chosenProposalId: urlaubA.id,
      owner: 'Personal (HR)',
      dueDate: '2026-11-30',
      updates: [
        { id: uid(), text: 'Freigegeben, Funktion im Portal war schon vorhanden.', status: 'priorisiert', createdAt: daysAgo(90) },
        { id: uid(), text: 'Portal-Funktion für alle Abteilungen freigeschaltet.', status: 'umsetzung', createdAt: daysAgo(60) },
        { id: uid(), text: 'Papierformular abgeschafft.', status: 'umgesetzt', createdAt: daysAgo(14) },
      ],
    };

    const material = {
      id: uid(),
      title: 'Büromaterial unter 50 € bestellen',
      department: 'Einkauf',
      description: 'Auch für Kleinstbeträge braucht man drei Vergleichsangebote und eine Bestellanforderung im System. Für einen Packen Post-its dauert das eine Woche.',
      frequency: 'woechentlich',
      estimatedMinutes: 45,
      affected: 40,
      author: 'Anonym',
      createdAt: daysAgo(18),
      votes: 14,
      status: 'lab',
      comments: [comment('Die drei Angebote machen bei 12 € echt keinen Sinn.', 16)],
      steps: [
        step('Drei Vergleichsangebote einholen', 'Mitarbeitende', 20, { ueberfluessig: 9 }),
        step('Bestellanforderung im System anlegen', 'Mitarbeitende', 10, { unklar: 5 }),
        step('Freigabe durch Einkauf', 'Einkauf', 5, { wartezeit: 6, engpass: 3 }),
        step('Bestellung auslösen', 'Einkauf', 5),
        step('Wareneingang buchen', 'Lager', 5, { doppelarbeit: 2 }),
      ],
      proposals: [],
      impact: { chosenProposalId: null, owner: 'Einkauf', dueDate: '', updates: [] },
    };
    material.proposals = [{
      id: uid(),
      title: 'Team-Budget mit Firmenkarte',
      description: 'Jedes Team bekommt ein Monatsbudget von 150 € für Kleinmaterial und bestellt direkt beim Rahmenlieferanten.',
      effort: 'niedrig',
      author: 'Anonym',
      createdAt: daysAgo(9),
      votes: 11,
      comments: [comment('Rahmenvertrag mit einem Lieferanten gibt es schon.', 8)],
      steps: [
        step('Direkt beim Rahmenlieferanten bestellen', 'Mitarbeitende', 5),
        step('Beleg monatlich gesammelt abrechnen', 'Teamleitung', 2),
      ],
    }];

    const rechnung = {
      id: uid(),
      title: 'Rechnungsfreigabe',
      department: 'Finanzen',
      description: 'Eingangsrechnungen gehen per E-Mail im Kreis, weil unklar ist, wer freigeben darf. Skonto verfällt regelmäßig.',
      frequency: 'woechentlich',
      estimatedMinutes: 40,
      affected: 25,
      author: 'Anonym',
      createdAt: daysAgo(25),
      votes: 12,
      status: 'priorisiert',
      comments: [],
      steps: [
        step('Rechnung kommt im Sammelpostfach an', 'Buchhaltung', 5),
        step('Zuständige Person suchen', 'Buchhaltung', 15, { unklar: 9, engpass: 4 }),
        step('Rechnung per E-Mail weiterleiten', 'Buchhaltung', 5, { wartezeit: 5 }),
        step('Fachliche Prüfung', 'Fachabteilung', 10),
        step('Rückmeldung per E-Mail', 'Fachabteilung', 5, { doppelarbeit: 3 }),
      ],
      proposals: [],
      impact: { chosenProposalId: null, owner: 'Finanzen', dueDate: '2027-02-28', updates: [] },
    };
    const rechnungA = {
      id: uid(),
      title: 'Freigabe-Matrix nach Kostenstelle',
      description: 'Eine einfache Tabelle legt pro Kostenstelle fest, wer freigibt. Die Rechnung geht direkt an diese Person.',
      effort: 'niedrig',
      author: 'Anonym',
      createdAt: daysAgo(15),
      votes: 8,
      comments: [],
      steps: [
        step('Rechnung kommt im Sammelpostfach an', 'Buchhaltung', 5),
        step('Direkt an Freigebende laut Matrix senden', 'Buchhaltung', 2),
        step('Fachliche Prüfung und Freigabe', 'Fachabteilung', 10),
      ],
    };
    rechnung.proposals = [rechnungA];
    rechnung.impact.chosenProposalId = rechnungA.id;
    rechnung.impact.updates.push({ id: uid(), text: 'Als nächstes Projekt im Finanz-Team eingeplant.', status: 'priorisiert', createdAt: daysAgo(5) });

    const it = {
      id: uid(),
      title: 'IT-Zugänge für neue Mitarbeitende',
      department: 'IT',
      description: 'Neue Kolleg:innen sitzen am ersten Tag oft ohne Laptop und Zugänge da. Jeder Zugang (E-Mail, ERP, Laufwerke) muss einzeln per Ticket beantragt werden.',
      frequency: 'monatlich',
      estimatedMinutes: 90,
      affected: 15,
      author: 'Anonym',
      createdAt: daysAgo(12),
      votes: 10,
      status: 'analyse',
      comments: [comment('Mein erster Tag bestand aus Warten.', 11)],
      steps: [
        step('HR informiert Teamleitung über Start', 'HR', 5),
        step('Teamleitung erstellt Ticket pro Zugang', 'Teamleitung', 30, { doppelarbeit: 6, unklar: 3 }),
        step('IT bearbeitet Tickets einzeln', 'IT', 40, { engpass: 7, wartezeit: 4 }),
        step('Laptop einrichten', 'IT', 15, { wartezeit: 2 }),
      ],
      proposals: [],
      impact: { chosenProposalId: null, owner: 'IT', dueDate: '', updates: [] },
    };

    const raum = {
      id: uid(),
      title: 'Meetingraum buchen',
      department: 'Verwaltung',
      description: 'Räume werden über eine Excel-Liste auf dem Laufwerk gebucht. Oft ist die Datei gesperrt oder Räume sind doppelt belegt.',
      frequency: 'taeglich',
      estimatedMinutes: 6,
      affected: 60,
      author: 'Anonym',
      createdAt: daysAgo(3),
      votes: 7,
      status: 'gemeldet',
      comments: [],
      steps: [],
      proposals: [],
      impact: { chosenProposalId: null, owner: 'Verwaltung', dueDate: '', updates: [] },
    };

    const report = {
      id: uid(),
      title: 'Monatsreport im Vertrieb',
      department: 'Vertrieb',
      description: 'Zahlen werden jeden Monat aus dem CRM in Excel kopiert und dann in eine PowerPoint übertragen. Dauert einen halben Tag.',
      frequency: 'monatlich',
      estimatedMinutes: 240,
      affected: 12,
      author: 'Anonym',
      createdAt: daysAgo(1),
      votes: 4,
      status: 'gemeldet',
      comments: [],
      steps: [],
      proposals: [],
      impact: { chosenProposalId: null, owner: 'Vertrieb', dueDate: '', updates: [] },
    };

    return {
      version: 1,
      role: 'mitarbeitende',
      mine: { votes: {}, marks: {} },
      processes: [reise, material, rechnung, it, raum, report, urlaub],
    };
  }

  // ---------- Speichern / Laden ----------
  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (data && Array.isArray(data.processes)) return data;
      }
    } catch (e) {
      console.warn('Gespeicherte Daten konnten nicht gelesen werden, lade Demo-Daten.', e);
    }
    return seed();
  }
  function save(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      console.error('Speichern fehlgeschlagen', e);
      return false;
    }
  }
  function reset() {
    localStorage.removeItem(STORAGE_KEY);
    return seed();
  }

  // ---------- Berechnungen ----------
  function status(id) {
    return STATUSES.find((s) => s.id === id) || STATUSES[0];
  }
  function sumMinutes(steps) {
    return steps.reduce((sum, s) => sum + (Number(s.minutes) || 0), 0);
  }
  // Minuten pro Durchlauf: aus dem Mapping, sonst die Schätzung aus der Meldung.
  function currentMinutes(p) {
    return p.steps.length ? sumMinutes(p.steps) : Number(p.estimatedMinutes) || 0;
  }
  // Stunden pro Jahr für alle Betroffenen zusammen.
  function hoursPerYear(p, minutes) {
    const freq = FREQUENCIES[p.frequency] || FREQUENCIES.monatlich;
    return (minutes * freq.perYear * (Number(p.affected) || 1)) / 60;
  }
  function savedHours(p, proposal) {
    if (!proposal) return 0;
    return Math.max(0, hoursPerYear(p, currentMinutes(p) - sumMinutes(proposal.steps)));
  }
  function markTotal(s) {
    return Object.values(s.marks).reduce((a, b) => a + b, 0);
  }
  function hotspot(p) {
    let best = null;
    p.steps.forEach((s) => {
      if (markTotal(s) > 0 && (!best || markTotal(s) > markTotal(best))) best = s;
    });
    return best;
  }
  // Der ausgewählte Vorschlag, sonst der mit der größten Einsparung.
  function leadProposal(p) {
    if (!p.proposals.length) return null;
    const chosen = p.impact && p.proposals.find((x) => x.id === p.impact.chosenProposalId);
    if (chosen) return chosen;
    return p.proposals.slice().sort((a, b) => savedHours(p, b) - savedHours(p, a))[0];
  }

  /*
   * Priorität (0–100), bewusst einfach und nachvollziehbar:
   *  - Nutzen 50 Punkte: eingesparte Stunden/Jahr im Verhältnis zum besten Kandidaten
   *  - Zustimmung 30 Punkte: Stimmen (Meldung + Vorschlag) im Verhältnis zum Spitzenreiter
   *  - Aufwand 20 Punkte: niedrig 20, mittel 12, hoch 5
   */
  function priorities(processes) {
    const candidates = processes.filter((p) => p.proposals.length);
    const votesOf = (p) => p.votes + (leadProposal(p) ? leadProposal(p).votes : 0);
    const maxSaved = Math.max(1, ...candidates.map((p) => savedHours(p, leadProposal(p))));
    const maxVotes = Math.max(1, ...candidates.map(votesOf));
    const result = {};
    candidates.forEach((p) => {
      const lead = leadProposal(p);
      const nutzen = (50 * savedHours(p, lead)) / maxSaved;
      const zustimmung = (30 * votesOf(p)) / maxVotes;
      const aufwand = (EFFORTS[lead.effort] || EFFORTS.mittel).points;
      const score = Math.round(nutzen + zustimmung + aufwand);
      result[p.id] = {
        score,
        nutzen: Math.round(nutzen),
        zustimmung: Math.round(zustimmung),
        aufwand,
        votes: votesOf(p),
        saved: savedHours(p, lead),
        lead,
        level: score >= 70 ? 'hoch' : score >= 45 ? 'mittel' : 'niedrig',
      };
    });
    return result;
  }

  window.PD = {
    FREQUENCIES, DEPARTMENTS, STATUSES, MARK_TYPES, EFFORTS,
    uid, emptyMarks, load, save, reset,
    status, sumMinutes, currentMinutes, hoursPerYear, savedHours,
    markTotal, hotspot, leadProposal, priorities,
  };
})();
