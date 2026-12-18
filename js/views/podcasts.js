/* Prozess-Detox – KPMG Podcasts: echte Podcast-Reihen mit Links und Spotify-Player */
(function () {
  'use strict';

  const PD = window.PD;
  PD.views = PD.views || {};

  PD.views.podcasts = function () {
    const { icon, esc, pageHeader, podcastCard, sectionHead, statusChip } = PD.ui;
    const [tmt, ...others] = PD.PODCASTS;
    const linked = PD.app.state.processes.filter((p) => p.reference && PD.podcast(p.reference.podcastId));
    return `
      ${pageHeader({ mod: 'podcasts', eyebrow: 'Wissen & Inspiration', title: 'KPMG Podcasts',
        lead: 'Die Podcast-Reihen von KPMG in Deutschland. Prozesse rund um ihre Produktion kannst du direkt im Process Report melden.',
        actions: `<a class="btn btn-accent" href="#/report/neu">${icon('megaphone')}Podcast-Prozess melden</a>` })}

      ${linked.length ? `<section class="card" data-mod="podcasts" style="margin-bottom:24px">
        ${sectionHead({ title: 'Gemeldete Podcast-Prozesse', ico: 'link', mod: 'podcasts' })}
        <ul class="thread" style="list-style:none;margin:0">${linked.map((p) => `
          <li class="row"><a href="#/report/${p.id}" style="font-weight:700;color:var(--c-dark);text-decoration:none">${esc(p.title)}</a>
            ${statusChip(p.status)}<span class="chip chip-podcast">${icon('podcast')}${esc(PD.podcast(p.reference.podcastId).short)}</span>
            <span class="spacer"></span><a class="btn btn-secondary btn-sm" href="#/mapping/${p.id}">${icon('workflow')}Ablauf ansehen</a></li>`).join('')}</ul>
      </section>` : ''}

      ${podcastCard(tmt)}

      <section class="section" data-mod="podcasts">
        ${sectionHead({ title: 'Weitere Reihen', ico: 'library', bar: true, mod: 'podcasts' })}
        <div class="grid grid-2">${others.map((p) => podcastCard(p)).join('')}</div>
        <p class="xsmall muted" style="margin-top:16px">Quelle: kpmg.com/de/de/medien/podcasts.html (Stand Dezember 2026). Links führen zu externen Seiten.</p>
      </section>`;
  };
})();
