/*
 * Prozess-Detox – Login (nur Demo!).
 *
 * WICHTIG: Es gibt keinen Server. E-Mail und Passwort werden nur auf ein gültiges
 * Format geprüft und danach sofort verworfen – nichts wird gespeichert oder gesendet.
 * In der Sitzung (sessionStorage) liegt nur das zufällige anonyme Tier-Pseudonym.
 * Für einen echten Einsatz: Anmeldung über das Firmen-SSO (z. B. Microsoft Entra ID).
 */
(function () {
  'use strict';

  const PD = window.PD;
  const SESSION_KEY = 'pd-session';

  function current() {
    try { return JSON.parse(sessionStorage.getItem(SESSION_KEY)); } catch (e) { return null; }
  }
  function start() {
    const animal = PD.ANIMALS[Math.floor(Math.random() * PD.ANIMALS.length)].key;
    const session = { animal, since: new Date().toISOString() };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return session;
  }
  function logout() { sessionStorage.removeItem(SESSION_KEY); }

  function brandPanel() {
    const { icon } = PD.ui;
    return `<section class="login-brand" aria-label="Über Prozess-Detox">
      <div class="brand">${PD.logo()}<span class="brand-text">Prozess-Detox<small>Innovationswerkzeug</small></span></div>
      <div>
        <h1>Weniger Bürokratie. Mehr Zeit für das Wesentliche.</h1>
        <p class="lead">Melde umständliche Abläufe anonym, verbessere sie gemeinsam mit Kolleg:innen und verfolge, was sich wirklich ändert.</p>
      </div>
      <ul class="login-points">
        <li>${icon('shield-check')}<div><strong>Anonym</strong><span>Beiträge erscheinen mit Tier-Avatar statt Namen.</span></div></li>
        <li>${icon('users')}<div><strong>Abteilungsübergreifend</strong><span>Audit, Tax, Consulting & Co. lösen Probleme zusammen.</span></div></li>
        <li>${icon('trending-up')}<div><strong>Messbar</strong><span>Jede Idee zeigt, wie viele Stunden pro Jahr sie spart.</span></div></li>
      </ul>
    </section>`;
  }

  function loginForm() {
    const { icon } = PD.ui;
    return `
      <form class="login-form stack" data-login="signin" novalidate>
        <div>
          <h2>Anmelden</h2>
          <p class="muted small">Willkommen zurück! Melde dich an, um loszulegen.</p>
        </div>
        <div class="notice notice--warn" role="note">${icon('triangle-alert')}<p><strong>Prototyp:</strong> Bitte keine echten Zugangsdaten eingeben. Es wird nichts gespeichert oder übertragen – jede gültige E-Mail und ein Passwort ab 6 Zeichen funktionieren.</p></div>
        <div class="field">
          <label for="l-mail">E-Mail</label>
          <div class="input-icon">${icon('mail')}<input id="l-mail" name="email" type="email" autocomplete="off" placeholder="vorname.nachname@firma.de" required></div>
        </div>
        <div class="field">
          <label for="l-pw">Passwort</label>
          <div class="input-icon">${icon('lock')}<input id="l-pw" name="password" type="password" autocomplete="off" minlength="6" required>
            <button type="button" class="btn btn-ghost btn-icon toggle-pw" data-login="toggle-pw" aria-label="Passwort anzeigen" aria-pressed="false">${icon('eye')}</button></div>
        </div>
        <div class="row"><span class="spacer"></span><button type="button" class="btn btn-ghost btn-sm" data-login="forgot">${icon('key-round')}Passwort vergessen?</button></div>
        <button class="btn btn-primary btn-lg btn-block" type="submit">${icon('log-in')}Anmelden</button>
        <button class="btn btn-secondary btn-block" type="button" data-login="guest">${icon('eye')}Als Gast ansehen (Demo)</button>
        <p class="login-foot">Studienprojekt (HTW Berlin) – Konzeptprototyp für den Einsatz bei KPMG. Kein offizielles KPMG-Angebot.</p>
      </form>`;
  }

  function forgotForm() {
    const { icon } = PD.ui;
    return `
      <form class="login-form stack" data-login="reset" novalidate>
        <button type="button" class="back" data-login="back" style="border:0;background:none;padding:0;cursor:pointer">${icon('arrow-left')}Zurück zur Anmeldung</button>
        <div><h2>Passwort vergessen?</h2>
          <p class="muted small">Gib deine E-Mail ein. Im echten Betrieb bekommst du einen Link zum Zurücksetzen – bzw. du meldest dich direkt über das Firmen-SSO an.</p></div>
        <div class="field">
          <label for="r-mail">E-Mail</label>
          <div class="input-icon">${icon('mail')}<input id="r-mail" name="email" type="email" autocomplete="off" placeholder="vorname.nachname@firma.de"></div>
        </div>
        <div id="reset-msg" role="status" aria-live="polite"></div>
        <button class="btn btn-primary btn-block" type="submit">${icon('send')}Link anfordern</button>
      </form>`;
  }

  function showError(form, input, msg) {
    const field = input.closest('.field');
    field.classList.add('has-error');
    field.insertAdjacentHTML('beforeend', `<span class="error-text">${PD.ui.esc(msg)}</span>`);
  }
  function clearErrors(form) {
    form.querySelectorAll('.has-error').forEach((f) => f.classList.remove('has-error'));
    form.querySelectorAll('.error-text').forEach((e) => e.remove());
  }
  const validEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

  // Login-Bildschirm anzeigen; onSuccess wird nach erfolgreicher Anmeldung aufgerufen.
  function renderLogin(root, onSuccess) {
    root.innerHTML = `<div class="login">${brandPanel()}<main class="login-form-wrap" id="login-main">${loginForm()}</main></div>`;
    PD.ui.hydrate();
    document.title = 'Anmelden · Prozess-Detox';
    const main = root.querySelector('#login-main');
    const show = (html, focusSel) => { main.innerHTML = html; PD.ui.hydrate(); const f = main.querySelector(focusSel); if (f) f.focus(); };
    const done = () => { start(); root.innerHTML = ''; onSuccess(); };

    root.onclick = (e) => {
      const el = e.target.closest('[data-login]');
      if (!el || el.tagName === 'FORM') return;
      const a = el.dataset.login;
      if (a === 'forgot') show(forgotForm(), '#r-mail');
      if (a === 'back') show(loginForm(), '#l-mail');
      if (a === 'guest') done();
      if (a === 'toggle-pw') {
        const input = main.querySelector('#l-pw');
        const visible = input.type === 'text';
        input.type = visible ? 'password' : 'text';
        el.setAttribute('aria-pressed', String(!visible));
        el.setAttribute('aria-label', visible ? 'Passwort anzeigen' : 'Passwort verbergen');
      }
    };
    root.onsubmit = (e) => {
      const form = e.target.closest('form[data-login]');
      if (!form) return;
      e.preventDefault();
      clearErrors(form);
      const email = form.email.value.trim();
      if (form.dataset.login === 'reset') {
        if (!validEmail(email)) return showError(form, form.email, 'Bitte gib eine gültige E-Mail-Adresse ein.');
        form.email.value = '';
        main.querySelector('#reset-msg').innerHTML = `<div class="notice">${PD.ui.icon('mail-check')}<p>Demo: Im echten Betrieb wäre jetzt eine E-Mail unterwegs. Es wurde nichts gesendet.</p></div>`;
        PD.ui.hydrate();
        return;
      }
      let ok = true;
      if (!validEmail(email)) { showError(form, form.email, 'Bitte gib eine gültige E-Mail-Adresse ein.'); ok = false; }
      if (form.password.value.length < 6) { showError(form, form.password, 'Das Passwort braucht mindestens 6 Zeichen.'); ok = false; }
      if (!ok) { form.querySelector('.has-error input').focus(); return; }
      form.reset(); // Zugangsdaten sofort verwerfen
      done();
    };
    main.querySelector('#l-mail').focus();
  }

  PD.auth = { current, logout, renderLogin };
})();
