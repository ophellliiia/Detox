/*
 * Prozess-Detox – Daten, Beispieldaten, Berechnungen und Speicherung.
 * Alle Daten liegen nur im localStorage dieses Browsers (kein Server).
 * Die Beispieldaten sind komplett ausgedacht.
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'prozess-detox-v3';

  const FREQUENCIES = {
    taeglich: { label: 'Täglich', perYear: 220 },
    woechentlich: { label: 'Wöchentlich', perYear: 48 },
    monatlich: { label: 'Monatlich', perYear: 12 },
    quartalsweise: { label: 'Quartalsweise', perYear: 4 },
    jaehrlich: { label: 'Jährlich', perYear: 1 },
  };

  // Fachbereiche – angelehnt an kpmg.com (Leistungsbereiche) plus interne Funktionen
  const DEPARTMENTS = [
    'Audit', 'Tax', 'Consulting', 'Deal Advisory', 'Legal',
    'Marketing Communications', 'Human Resources', 'IT', 'Finance',
    'Property & Facility Management', 'Risk Management & Compliance',
  ];
  const DEPARTMENT_ICONS = {
    'Audit': 'file-check', 'Tax': 'receipt', 'Consulting': 'presentation', 'Deal Advisory': 'handshake', 'Legal': 'scale',
    'Marketing Communications': 'radio-tower', 'Human Resources': 'users', 'IT': 'monitor', 'Finance': 'wallet',
    'Property & Facility Management': 'building', 'Risk Management & Compliance': 'shield-check',
  };

  // Betroffenes Themengebiet – abhängig vom Fachbereich
  const TOPICS = {
    'Audit': ['Mandatsannahme', 'Prüfungsplanung', 'Prüfungsdokumentation', 'Qualitätssicherung', 'Mandantenkommunikation'],
    'Tax': ['Steuererklärungen', 'Fristenmanagement', 'Mandantenkommunikation', 'Dokumentation', 'Tools & Vorlagen'],
    'Consulting': ['Angebotserstellung', 'Projektstaffing', 'Projektmanagement', 'Wissensmanagement', 'Reporting'],
    'Deal Advisory': ['Due Diligence', 'Datenräume', 'Reporting', 'Mandantenkommunikation'],
    'Legal': ['Verträge', 'Freigaben', 'Compliance-Prüfung', 'Vorlagen'],
    'Marketing Communications': ['Podcast', 'Website', 'Social Media', 'Whitepaper', 'Studien', 'Redaktion', 'Grafik', 'Events'],
    'Human Resources': ['Recruiting', 'Onboarding', 'Urlaub & Abwesenheit', 'Weiterbildung', 'Personalentwicklung', 'Offboarding'],
    'IT': ['Zugänge & Berechtigungen', 'Hardware', 'Software & Lizenzen', 'Support-Tickets', 'Datenschutz & Sicherheit'],
    'Finance': ['Reisekosten', 'Rechnungen & Freigaben', 'Budget & Controlling', 'Zeiterfassung'],
    'Property & Facility Management': ['Raumbuchung', 'Arbeitsplätze', 'Büromaterial', 'Gebäude & Technik'],
    'Risk Management & Compliance': ['Unabhängigkeitsprüfung', 'Pflichtschulungen', 'Richtlinien', 'Meldewege'],
  };
  const topicsFor = (dept) => (TOPICS[dept] || []).concat('Andere');

  // Art des Problems (Kategorie)
  const PROBLEM_TYPES = [
    'Freigaben & Genehmigungen', 'Medienbrüche (Papier, Excel, E-Mail)', 'Doppelte Datenerfassung',
    'Abstimmung & Kommunikation', 'Unklare Zuständigkeit', 'Tools & Systeme', 'Informationen schwer zu finden', 'Andere',
  ];
  // Größtes Problem (Wirkung)
  const PAINS = ['Zu umständlich', 'Ineffektiv', 'Zu langsam', 'Unübersichtlich', 'Fehleranfällig', 'Zu viele Beteiligte', 'Nicht nachvollziehbar'];

  // Bezug zu einem KPMG-Kanal (nur bei Marketing Communications)
  const REFERENCES = {
    podcast: { label: 'KPMG-Podcast', icon: 'podcast' },
    website: { label: 'kpmg.com Website', icon: 'globe' },
    social: { label: 'Social Media (z. B. LinkedIn)', icon: 'share-2' },
    publication: { label: 'Studie / Publikation', icon: 'book-open' },
    intranet: { label: 'Intranet', icon: 'network' },
  };

  // Anonyme Avatare: Tier-Icon (Lucide) + Farbe. "art" = passende Form von „Anonym…“.
  const ANIMALS = [
    { key: 'panda', icon: 'panda', name: 'Panda', art: 'Anonymer' },
    { key: 'hase', icon: 'rabbit', name: 'Hase', art: 'Anonymer' },
    { key: 'eichhoernchen', icon: 'squirrel', name: 'Eichhörnchen', art: 'Anonymes' },
    { key: 'schildkroete', icon: 'turtle', name: 'Schildkröte', art: 'Anonyme' },
    { key: 'vogel', icon: 'bird', name: 'Vogel', art: 'Anonymer' },
    { key: 'katze', icon: 'cat', name: 'Katze', art: 'Anonyme' },
    { key: 'hund', icon: 'dog', name: 'Hund', art: 'Anonymer' },
    { key: 'fisch', icon: 'fish', name: 'Fisch', art: 'Anonymer' },
    { key: 'schnecke', icon: 'snail', name: 'Schnecke', art: 'Anonyme' },
    { key: 'kaefer', icon: 'bug', name: 'Käfer', art: 'Anonymer' },
  ];
  const AVATAR_COLORS = ['#1e49e2', '#7213ea', '#00338d', '#00728f', '#a4127a', '#0f7b4f', '#8f5200', '#483698'];

  // Forum-Reaktionen auf Kommentare
  const REACTIONS = {
    like: { label: 'Hilfreich', icon: 'thumbs-up' },
    idea: { label: 'Gute Idee', icon: 'lightbulb' },
    agree: { label: 'Geht mir auch so', icon: 'heart' },
  };

  /*
   * Echte KPMG-Podcasts (Stand: Dezember 2026, Quelle: kpmg.com/de/de/medien/podcasts.html).
   * Episoden-IDs stammen von den Spotify-Links auf der TMT-Talk-Seite.
   */
  const PODCASTS = [
    {
      id: 'tmt-talk',
      short: 'TMT Talk',
      title: 'TMT Talk – der Podcast für Entscheider:innen',
      host: 'Katja Modder, Head of TMT bei KPMG in Deutschland',
      description: 'Expert:innen aus Technologie, Medien und Telekommunikation diskutieren innovative Trends, technologische Entwicklungen und neue Marktanforderungen.',
      page: 'https://kpmg.com/de/de/medien/podcasts/tmt-talk-podcast.html',
      spotify: 'https://open.spotify.com/show/1h3m2941mU0VUSSpH48laL',
      apple: 'https://podcasts.apple.com/us/podcast/kpmg-klardenker-on-air/id1477996467',
      episodes: [
        { title: 'Edge-Rechenzentren: Warum Nähe zum neuen Standortvorteil wird', date: '2026-11-23', spotifyId: '6vzeddE8gKHTUakWS1zA8M' },
        { title: 'Vom Netzbetrieb zum Plattformgeschäft: Die Telekommunikationsbranche im Umbruch', date: '2026-08-04', spotifyId: '579jMcXMT5L15jHafC3ubi' },
        { title: 'Chips im Wandel: Innovationen, Geopolitik und Zukunft der Halbleiterindustrie', date: '2026-07-07', spotifyId: '5pjw0vNtmimwXHwFsX4di3' },
        { title: 'Resilient und nachhaltig durch KI: Einsichten vom osapiens Mitgründer', date: '2026-05-22', spotifyId: '6k9M2nwnvi6zV1jdzsY5yJ' },
        { title: 'Aufmerksamkeit ist Macht: Wie Medienregulierung im Plattformzeitalter gelingen kann', date: '2026-04-14', spotifyId: '76goMqHlWn6J853B5djM14' },
      ],
    },
    { id: 'vat-to-go', short: 'VAT to go', title: 'VAT to go', description: 'Aktuelle Themen rund um die Umsatzsteuer – kompakt und auf den Punkt.', page: 'https://kpmg.com/de/de/medien/podcasts/podcast-serie-vat-to-go.html', episodes: [] },
    { id: 'gms-to-go', short: 'GMS to go', title: 'Global-Mobility-Podcast: GMS to go', description: 'Aktuelle Themen und Rechtslagen rund um internationale Personaleinsätze.', page: 'https://kpmg.com/de/de/medien/podcasts/podcast-gms-to-go.html', episodes: [] },
    { id: 'international-business-talk', short: 'Int. Business', title: 'International Business Talk', description: 'Aktuelle wirtschaftliche und geopolitische Trends – meinungsstark, analytisch, präzise.', page: 'https://kpmg.com/de/de/medien/podcasts/international-business-talk-podcast.html', episodes: [] },
    { id: 'geopolitical-insiders', short: 'Geopolitics', title: 'Meet the Geopolitical Insiders', description: 'Wie geopolitische Entwicklungen Wirtschaft und Unternehmen verändern.', page: 'https://kpmg.com/de/de/medien/podcasts/meet-the-geopolitical-insiders.html', episodes: [] },
    { id: 'familienunternehmen', short: 'Familienunt.', title: 'Fokus Familienunternehmen', description: 'Praxisnahe Lösungen für Nachfolgeplanung und Wachstum.', page: 'https://kpmg.com/de/de/medien/podcasts/fokus-familienunternehmen.html', episodes: [] },
    { id: 'on-air-tax', short: 'Tax on air', title: 'KPMG on air Tax – der Steuerpodcast', description: 'Klare Antworten und Erklärungen zu aktuellen Steuerthemen.', page: 'https://kpmg.com/de/de/medien/podcasts/kpmg-on-air-tax-der-steuer-podcast.html', episodes: [] },
  ];

  // Reihenfolge = Ablauf im Tool. "stage" = welcher der 4 Bereiche gerade dran ist.
  // Status eines Prozesses. stage = welcher der 4 Bereiche gerade dran ist. desc = Text für die Legende.
  const STATUSES = [
    { id: 'gemeldet', label: 'Gemeldet', stage: 0, icon: 'inbox', area: 'Process Report', desc: 'Neu eingereicht. Andere können zustimmen und mitdiskutieren.' },
    { id: 'analyse', label: 'In Analyse', stage: 1, icon: 'search', area: 'Process Mapping', desc: 'Der Ablauf wird Schritt für Schritt erfasst, Problemstellen werden markiert.' },
    { id: 'lab', label: 'Im Lab', stage: 2, icon: 'flask-conical', area: 'Process Lab', desc: 'Es entstehen Verbesserungsvorschläge, die alle unterstützen können.' },
    { id: 'priorisiert', label: 'Priorisiert', stage: 3, icon: 'list-ordered', area: 'Impact Tracker', desc: 'Ein Vorschlag ist ausgewählt und für die Umsetzung eingeplant.' },
    { id: 'umsetzung', label: 'In Umsetzung', stage: 3, icon: 'loader', area: 'Impact Tracker', desc: 'Die Verbesserung wird eingeführt, z. B. als Pilot in einem Team.' },
    { id: 'umgesetzt', label: 'Umgesetzt', stage: 4, icon: 'circle-check', area: 'Impact Tracker', desc: 'Fertig: Der neue Ablauf gilt, die Zeitersparnis zählt.' },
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
  // Beispiel-Kommentar mit ein paar Reaktionen (Zahlen aus der Textlänge, damit sie stabil sind)
  function comment(text, days, author) {
    const n = text.length;
    return {
      id: uid(), author: author || 'Anonym', animal: ANIMALS[n % ANIMALS.length].key, text, createdAt: daysAgo(days),
      reactions: { like: n % 7, idea: n % 3, agree: n % 5 },
    };
  }

  // ---------- Beispieldaten (ausgedacht, keine echten Personen) ----------
  function seed() {
    const reise = {
      id: uid(),
      title: 'Reisekostenabrechnung',
      topic: 'Reisekosten', problemType: 'Medienbrüche (Papier, Excel, E-Mail)', pain: 'Zu umständlich', down: 2,
      department: 'Finance',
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
        comment('Bei uns im Consulting ist das jede Woche Thema.', 36),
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
      impact: { chosenProposalId: null, owner: 'Finance', dueDate: '', updates: [] },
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
      owner: 'Finance',
      dueDate: '2027-03-31',
      updates: [
        { id: uid(), text: 'Vorschlag von der Geschäftsführung freigegeben.', status: 'priorisiert', createdAt: daysAgo(20) },
        { id: uid(), text: 'Pilot mit einem Consulting-Team gestartet. Erste 30 Abrechnungen laufen über die App.', status: 'umsetzung', createdAt: daysAgo(6) },
      ],
    };

    const urlaub = {
      id: uid(),
      title: 'Urlaubsantrag auf Papier',
      topic: 'Urlaub & Abwesenheit', problemType: 'Medienbrüche (Papier, Excel, E-Mail)', pain: 'Zu langsam', down: 1,
      department: 'Human Resources',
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
      owner: 'Human Resources',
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
      topic: 'Büromaterial', problemType: 'Freigaben & Genehmigungen', pain: 'Zu umständlich', down: 3,
      department: 'Property & Facility Management',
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
      impact: { chosenProposalId: null, owner: 'Property & Facility Management', dueDate: '', updates: [] },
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
      topic: 'Rechnungen & Freigaben', problemType: 'Unklare Zuständigkeit', pain: 'Nicht nachvollziehbar', down: 1,
      department: 'Finance',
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
      impact: { chosenProposalId: null, owner: 'Finance', dueDate: '2027-02-28', updates: [] },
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
      topic: 'Zugänge & Berechtigungen', problemType: 'Tools & Systeme', pain: 'Zu langsam', down: 0,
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
      topic: 'Raumbuchung', problemType: 'Tools & Systeme', pain: 'Unübersichtlich', down: 2,
      department: 'Property & Facility Management',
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
      impact: { chosenProposalId: null, owner: 'Property & Facility Management', dueDate: '', updates: [] },
    };

    const report = {
      id: uid(),
      title: 'Monatsreport Business Development',
      topic: 'Redaktion', problemType: 'Doppelte Datenerfassung', pain: 'Ineffektiv', down: 1,
      department: 'Marketing Communications',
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
      impact: { chosenProposalId: null, owner: 'Marketing Communications', dueDate: '', updates: [] },
    };

    // Prozess, den Ophelia verbessern möchte. Die Schritte sind ANNAHMEN als Startpunkt
    // für das Mapping – bitte mit echten Erfahrungen aus dem TMT-Talk-Team ersetzen.
    const tmt = {
      id: uid(),
      title: 'Produktion einer TMT-Talk-Folge',
      topic: 'Podcast', problemType: 'Abstimmung & Kommunikation', pain: 'Zu viele Beteiligte', down: 1,
      reference: { type: 'podcast', podcastId: 'tmt-talk', url: '' },
      department: 'Marketing Communications',
      description: 'Von der Themenidee bis zur veröffentlichten Folge vergehen viele Wochen. Gäste-Termine, Freigaben und die Abstimmung zwischen Fachbereich und Kommunikation laufen über viele E-Mails. (Beispielmeldung – Schritte sind Annahmen und sollen im Mapping gemeinsam geprüft werden.)',
      frequency: 'monatlich',
      estimatedMinutes: 600,
      affected: 6,
      author: 'Anonym',
      animal: 'panda',
      createdAt: daysAgo(2),
      votes: 9,
      status: 'analyse',
      comments: [
        comment('Die Freigabeschleife am Ende kostet oft mehr Zeit als die Aufnahme selbst.', 1),
      ],
      steps: [
        step('Thema und Gast festlegen', 'TMT-Team', 60, { unklar: 2 }),
        step('Gast anfragen und Termin finden', 'TMT-Team', 90, { wartezeit: 4 }),
        step('Leitfaden und Fragen abstimmen', 'TMT-Team, Kommunikation', 120, { doppelarbeit: 3 }),
        step('Aufnahme', 'Host & Gast', 60),
        step('Schnitt und Shownotes', 'Produktion', 120),
        step('Freigabe durch Gast, Fachbereich und Kommunikation', 'mehrere', 90, { wartezeit: 5, engpass: 3 }),
        step('Veröffentlichung und Verbreitung', 'Kommunikation', 60),
      ],
      proposals: [],
      impact: { chosenProposalId: null, owner: 'Marketing Communications', dueDate: '', updates: [] },
    };

    return {
      version: 1,
      role: 'mitarbeitende',
      mine: { votes: {}, marks: {}, reactions: {}, reports: [tmt.id], proposals: [], comments: [] },
      // Was andere (anonym) zuletzt getan haben – für den Feed „Aktivität im Team“
      activity: [
        { id: uid(), type: 'up', animal: 'hase', processId: tmt.id, createdAt: daysAgo(0.1) },
        { id: uid(), type: 'mark', animal: 'katze', processId: tmt.id, createdAt: daysAgo(0.3) },
        { id: uid(), type: 'up', animal: 'vogel', processId: reise.id, createdAt: daysAgo(0.6) },
        { id: uid(), type: 'down', animal: 'fisch', processId: raum.id, createdAt: daysAgo(0.9) },
        { id: uid(), type: 'up', animal: 'hund', processId: material.id, createdAt: daysAgo(1.2) },
        { id: uid(), type: 'support', animal: 'eichhoernchen', processId: material.id, createdAt: daysAgo(1.5) },
        { id: uid(), type: 'up', animal: 'schnecke', processId: it.id, createdAt: daysAgo(2.2) },
        { id: uid(), type: 'mark', animal: 'kaefer', processId: it.id, createdAt: daysAgo(3) },
      ],
      processes: [tmt, reise, material, rechnung, it, raum, report, urlaub],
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
    const votesOf = (p) => Math.max(0, p.votes - (p.down || 0)) + (leadProposal(p) ? Math.max(0, leadProposal(p).votes - (leadProposal(p).down || 0)) : 0);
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

  // Kommentar überall finden (Meldungen, Schritt-Notizen, Vorschläge)
  function findComment(state, id) {
    for (const p of state.processes) {
      const lists = [p.comments, ...p.steps.map((s) => s.notes), ...p.proposals.map((v) => v.comments)];
      for (const list of lists) {
        const c = list.find((x) => x.id === id);
        if (c) return c;
      }
    }
    return null;
  }
  const podcast = (id) => PODCASTS.find((x) => x.id === id) || null;

  window.PD = {
    FREQUENCIES, DEPARTMENTS, DEPARTMENT_ICONS, TOPICS, topicsFor, PROBLEM_TYPES, PAINS, REFERENCES,
    STATUSES, MARK_TYPES, EFFORTS, ANIMALS, AVATAR_COLORS, REACTIONS, PODCASTS,
    findComment, podcast,
    uid, emptyMarks, load, save, reset,
    status, sumMinutes, currentMinutes, hoursPerYear, savedHours,
    markTotal, hotspot, leadProposal, priorities,
  };
})();
