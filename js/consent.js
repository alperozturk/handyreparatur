/*
 * Cookie consent + Google Analytics 4 for handyreparatur-kreuzberg.de
 * (modelled on the consent dialog of akar-gmbh.de)
 *
 * First layer: "Cookies & Datenschutz" card with "Einstellungen", "Nur notwendige",
 *   "Alle akzeptieren". Desktop (>= 601px): centred over a dimmed overlay and the page is
 *   set inert until a decision is made. Mobile: card at the bottom of the screen.
 *   Datenschutz and Impressum are never blocked.
 * Settings layer: modal <dialog> with Notwendig (always active) and Statistik (off by
 *   default), plus "Auswahl speichern", "Nur notwendige", "Alle akzeptieren".
 * Storage: first-party cookie hk_consent (JSON: v, analytics, ts), 365 days, SameSite=Lax.
 *   Raising VERSION asks every visitor again.
 * Google: gtag.js is only requested after Statistik is allowed (stricter than loading
 *   it up front with Consent Mode). Withdrawing deletes the _ga cookies and sets
 *   analytics_storage to denied; no reload.
 * Reopen: any [data-cookie-settings] or [data-consent-settings] element, or
 *   window.hkConsent.open(). window.hkConsent.pending() is true while the page is blocked.
 * Events: dataLayer consent_granted / consent_denied, DOM event "hk:consent".
 */
(function () {
  'use strict';

  var GA_ID = 'G-RJ2GCYLHHW';
  var COOKIE = 'hk_consent';
  var VERSION = 1;
  var MAX_AGE = 365 * 24 * 60 * 60;

  var T = {
    region: 'Cookie-Einwilligung',
    title: 'Cookies &amp; Datenschutz',
    intro: 'Wir möchten verstehen, wie unsere Website genutzt wird, um sie für Sie zu verbessern. ' +
      'Dafür setzen wir – nur mit Ihrer Einwilligung – Cookies und ähnliche Technologien von Google ein. ' +
      'Ihre Auswahl können Sie jederzeit über „Cookie-Einstellungen“ im Seitenfuß ändern. ' +
      'Mehr dazu in unserer <a href="datenschutz.html">Datenschutzerklärung</a>.',
    settings: 'Einstellungen',
    necessaryOnly: 'Nur notwendige',
    acceptAll: 'Alle akzeptieren',
    eyebrow: 'Datenschutz',
    dialogTitle: 'Cookie-Einstellungen',
    dialogLead: 'Wählen Sie, welche Kategorien Sie zulassen möchten. Ihre Einwilligung ist freiwillig und kann ' +
      'jederzeit mit Wirkung für die Zukunft widerrufen werden. Details in der ' +
      '<a href="datenschutz.html">Datenschutzerklärung</a>.',
    close: 'Schließen',
    save: 'Auswahl speichern',
    always: 'Immer aktiv',
    necessary: 'Notwendig',
    necessaryDesc: 'Speichern Ihre Cookie-Auswahl und sind für den Betrieb der Website erforderlich. ' +
      'Sie lassen sich nicht deaktivieren.',
    statistics: 'Statistik',
    statisticsDesc: 'Helfen uns zu verstehen, wie Besucher die Website nutzen – etwa welche Seiten aufgerufen ' +
      'werden (Google Analytics). Die Auswertung erfolgt pseudonymisiert.'
  };

  /* ---------- storage ---------- */

  function readConsent() {
    var m = document.cookie.match(new RegExp('(?:^|; )' + COOKIE + '=([^;]*)'));
    if (!m) return null;
    try {
      var c = JSON.parse(decodeURIComponent(m[1]));
      return c && c.v === VERSION ? c : null;
    } catch (e) { return null; }
  }

  function writeConsent(analytics) {
    var c = { v: VERSION, analytics: !!analytics, ts: new Date().toISOString() };
    document.cookie = COOKIE + '=' + encodeURIComponent(JSON.stringify(c)) +
      '; Max-Age=' + MAX_AGE + '; Path=/; SameSite=Lax' +
      (location.protocol === 'https:' ? '; Secure' : '');
    try { window.localStorage.removeItem('hk_consent_v1'); } catch (e) { /* old version key */ }
    return c;
  }

  function deleteCookies(names) {
    var host = location.hostname;
    var domains = ['', host, '.' + host, '.' + host.replace(/^www\./, '')];
    document.cookie.split(';').forEach(function (part) {
      var name = part.split('=')[0].trim();
      var match = names.some(function (n) { return name === n || name.indexOf(n + '_') === 0; });
      if (!match) return;
      domains.forEach(function (d) {
        document.cookie = name + '=; Max-Age=0; Path=/' + (d ? '; Domain=' + d : '');
      });
    });
  }

  /* ---------- Google Analytics ---------- */

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  var gaLoaded = false;

  function loadAnalytics() {
    if (gaLoaded) {
      gtag('consent', 'update', { analytics_storage: 'granted' });
      return;
    }
    gaLoaded = true;
    window.gtag = gtag;
    gtag('consent', 'default', {
      analytics_storage: 'granted',
      functionality_storage: 'granted',
      security_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      personalization_storage: 'denied'
    });
    gtag('js', new Date());
    gtag('config', GA_ID);
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
  }

  function stopAnalytics() {
    if (gaLoaded) gtag('consent', 'update', { analytics_storage: 'denied' });
    deleteCookies(['_ga', '_gid', '_gat']);
  }

  // Phone and WhatsApp clicks as GA4 events (only while Statistik is allowed)
  document.addEventListener('click', function (e) {
    var c = readConsent();
    if (!gaLoaded || !c || !c.analytics || !e.target.closest) return;
    var a = e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (href.indexOf('tel:') === 0) gtag('event', 'phone_click', { link_url: href });
    else if (href.indexOf('wa.me') !== -1 || href.indexOf('whatsapp') !== -1) gtag('event', 'whatsapp_click', { link_url: href });
  });

  function apply(analytics, explicit) {
    var c = writeConsent(analytics);
    if (analytics) loadAnalytics(); else stopAnalytics();
    if (explicit) {
      window.dataLayer.push({ event: analytics ? 'consent_granted' : 'consent_denied', consent_analytics: analytics });
      try { document.dispatchEvent(new CustomEvent('hk:consent', { detail: c })); } catch (e) { /* old browsers */ }
    }
  }

  /* ---------- UI ---------- */

  var CSS =
    '.hkc,.hkc *{box-sizing:border-box}' +
    '.hkc{font:14px/1.55 Roboto,Arial,sans-serif;color:#1f2a37;text-align:left;letter-spacing:normal}' +
    '.hkc p{margin:0 !important;padding:0 !important;font-size:14px !important;line-height:1.55 !important;color:#3d4b5f !important;' +
    'letter-spacing:normal !important;text-align:left !important}' +
    '.hkc a{color:#0095f7;text-decoration:underline}' +
    '.hkc-title{font-size:20px;font-weight:700;line-height:1.3;margin:0 0 8px;color:#1f2a37}' +
    '.hkc-btns{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}' +
    '.hkc-btn{flex:1 1 140px;min-height:46px;border-radius:999px;padding:10px 18px;border:2px solid transparent;cursor:pointer;' +
    'font:700 13px/1.2 Roboto,Arial,sans-serif;letter-spacing:.06em;text-transform:uppercase;transition:background .15s,border-color .15s}' +
    '.hkc-btn:focus-visible{outline:3px solid #7cc8ff;outline-offset:2px}' +
    '.hkc-btn--accept{background:#0095f7;color:#fff;flex-basis:100%}' +
    '.hkc-btn--accept:hover{background:#0080d4}' +
    '.hkc-btn--dark{background:#1f2a37;color:#fff}' +
    '.hkc-btn--dark:hover{background:#111827}' +
    '.hkc-btn--ghost{background:#fff;color:#1f2a37;border-color:#cfe3f5}' +
    '.hkc-btn--ghost:hover{border-color:#0095f7}' +
    /* first layer */
    '#hkc-overlay{position:fixed;top:0;right:0;bottom:0;left:0;z-index:9998;background:rgba(15,23,42,.55);' +
    '-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}' +
    '#hkc-banner{position:fixed;z-index:9999;background:#fff;border-radius:20px;box-shadow:0 20px 60px rgba(0,0,0,.3);padding:28px}' +
    '#hkc-banner:focus{outline:none}' +
    '@media (min-width:601px){#hkc-banner{top:50%;left:50%;transform:translate(-50%,-50%);width:min(560px,calc(100vw - 32px));' +
    'max-height:calc(100vh - 32px);overflow:auto}}' +
    '@media (max-width:600px){#hkc-overlay{display:none}#hkc-banner{left:12px;right:12px;bottom:12px;padding:22px 18px;' +
    'max-height:calc(100vh - 24px);overflow:auto}.hkc-btn{flex-basis:100%}}' +
    /* settings dialog */
    '#hkc-dialog{border:0;padding:0;border-radius:20px;width:min(560px,calc(100vw - 24px));max-height:calc(100vh - 24px);' +
    'box-shadow:0 20px 60px rgba(0,0,0,.3);background:#fff}' +
    '#hkc-dialog::backdrop{background:rgba(15,23,42,.55);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}' +
    '#hkc-dialog .hkc-inner{padding:28px;position:relative}' +
    '.hkc-eyebrow{font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#0095f7;margin:0 0 4px}' +
    '.hkc-close{position:absolute;top:18px;right:18px;width:40px;height:40px;border-radius:50%;border:2px solid #cfe3f5;' +
    'background:#fff;color:#1f2a37;font:400 22px/1 Arial,sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center}' +
    '.hkc-close:hover{border-color:#0095f7}' +
    '.hkc-close:focus-visible{outline:3px solid #7cc8ff;outline-offset:2px}' +
    '.hkc-cats{margin-top:18px}' +
    '.hkc-cat{background:#eef6fd;border-radius:14px;padding:14px 16px;margin:0 0 10px}' +
    '.hkc-cat-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:6px}' +
    '.hkc-cat-name{font-weight:700;font-size:15px;color:#1f2a37;margin:0}' +
    '.hkc-cat p{font-size:13px !important}' +
    '.hkc-always{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#6b778a}' +
    '.hkc-switch{position:relative;display:inline-block;width:46px;height:26px;flex:none}' +
    '.hkc-switch input{position:absolute;opacity:0;width:100%;height:100%;margin:0;cursor:pointer;z-index:1}' +
    '.hkc-slider{position:absolute;top:0;right:0;bottom:0;left:0;background:#c5ccd6;border-radius:26px;transition:background .15s}' +
    '.hkc-slider:before{content:"";position:absolute;left:3px;top:3px;width:20px;height:20px;background:#fff;border-radius:50%;' +
    'transition:transform .15s;box-shadow:0 1px 3px rgba(0,0,0,.25)}' +
    '.hkc-switch input:checked+.hkc-slider{background:#0095f7}' +
    '.hkc-switch input:checked+.hkc-slider:before{transform:translateX(20px)}' +
    '.hkc-switch input:focus-visible+.hkc-slider{outline:3px solid #7cc8ff;outline-offset:2px}' +
    '@media (max-width:600px){#hkc-dialog .hkc-inner{padding:22px 18px}}' +
    'html.hkc-lock,html.hkc-lock body{overflow:hidden !important}';

  function injectCss() {
    if (document.getElementById('hkc-css')) return;
    var st = document.createElement('style');
    st.id = 'hkc-css';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  function isLegalPage() {
    return /(datenschutz|impressum)\.html$/.test(location.pathname);
  }

  function isDesktop() {
    return window.matchMedia ? window.matchMedia('(min-width: 601px)').matches : true;
  }

  var blocked = [];
  var pending = false;

  function blockPage(except) {
    pending = true;
    document.documentElement.classList.add('hkc-lock');
    Array.prototype.forEach.call(document.body.children, function (el) {
      if (except.indexOf(el) !== -1 || el.hasAttribute('inert') || el.tagName === 'SCRIPT') return;
      el.setAttribute('inert', '');
      el.setAttribute('aria-hidden', 'true');
      blocked.push(el);
    });
  }

  function unblockPage() {
    pending = false;
    document.documentElement.classList.remove('hkc-lock');
    blocked.forEach(function (el) { el.removeAttribute('inert'); el.removeAttribute('aria-hidden'); });
    blocked = [];
  }

  function removeBanner() {
    ['hkc-banner', 'hkc-overlay'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.parentNode.removeChild(el);
    });
    unblockPage();
  }

  function decide(analytics) {
    apply(analytics, true);
    removeBanner();
    var d = document.getElementById('hkc-dialog');
    if (d && d.open) d.close();
  }

  function showBanner() {
    if (document.getElementById('hkc-banner')) return;
    injectCss();
    var block = isDesktop() && !isLegalPage();
    var overlay = null;
    if (block) {
      overlay = document.createElement('div');
      overlay.id = 'hkc-overlay';
      document.body.appendChild(overlay);
    }
    var b = document.createElement('section');
    b.id = 'hkc-banner';
    b.className = 'hkc';
    b.setAttribute('role', block ? 'dialog' : 'region');
    if (block) b.setAttribute('aria-modal', 'true');
    b.setAttribute('aria-label', T.region);
    b.setAttribute('tabindex', '-1');
    b.innerHTML =
      '<div class="hkc-title">' + T.title + '</div>' +
      '<p>' + T.intro + '</p>' +
      '<div class="hkc-btns">' +
      '<button type="button" class="hkc-btn hkc-btn--ghost" data-hkc="settings">' + T.settings + '</button>' +
      '<button type="button" class="hkc-btn hkc-btn--dark" data-hkc="necessary">' + T.necessaryOnly + '</button>' +
      '<button type="button" class="hkc-btn hkc-btn--accept" data-hkc="all">' + T.acceptAll + '</button>' +
      '</div>';
    b.addEventListener('click', function (e) {
      var a = e.target.getAttribute && e.target.getAttribute('data-hkc');
      if (a === 'all') decide(true);
      else if (a === 'necessary') decide(false);
      else if (a === 'settings') openDialog();
    });
    document.body.appendChild(b);
    if (block) {
      blockPage([b, overlay]);
      b.focus({ preventScroll: true });
    }
  }

  function buildDialog() {
    var d = document.createElement('dialog');
    d.id = 'hkc-dialog';
    d.className = 'hkc';
    d.setAttribute('aria-labelledby', 'hkc-dialog-title');
    d.innerHTML =
      '<div class="hkc-inner">' +
      '<button type="button" class="hkc-close" data-hkc="close" aria-label="' + T.close + '">&times;</button>' +
      '<div class="hkc-eyebrow">' + T.eyebrow + '</div>' +
      '<div class="hkc-title" id="hkc-dialog-title">' + T.dialogTitle + '</div>' +
      '<p>' + T.dialogLead + '</p>' +
      '<div class="hkc-cats">' +
      '<div class="hkc-cat"><div class="hkc-cat-head"><span class="hkc-cat-name">' + T.necessary + '</span>' +
      '<span class="hkc-always">' + T.always + '</span></div><p>' + T.necessaryDesc + '</p></div>' +
      '<div class="hkc-cat"><div class="hkc-cat-head"><label class="hkc-cat-name" for="hkc-analytics">' + T.statistics + '</label>' +
      '<span class="hkc-switch"><input type="checkbox" id="hkc-analytics" role="switch"><span class="hkc-slider"></span></span></div>' +
      '<p>' + T.statisticsDesc + '</p></div>' +
      '</div>' +
      '<div class="hkc-btns">' +
      '<button type="button" class="hkc-btn hkc-btn--ghost" data-hkc="save">' + T.save + '</button>' +
      '<button type="button" class="hkc-btn hkc-btn--dark" data-hkc="necessary">' + T.necessaryOnly + '</button>' +
      '<button type="button" class="hkc-btn hkc-btn--accept" data-hkc="all">' + T.acceptAll + '</button>' +
      '</div>' +
      '</div>';
    d.addEventListener('click', function (e) {
      if (e.target === d) { d.close(); return; } // click on the backdrop
      var a = e.target.getAttribute && e.target.getAttribute('data-hkc');
      if (a === 'close') d.close();
      else if (a === 'all') decide(true);
      else if (a === 'necessary') decide(false);
      else if (a === 'save') decide(d.querySelector('#hkc-analytics').checked);
    });
    d.addEventListener('close', function () {
      var banner = document.getElementById('hkc-banner');
      if (banner) banner.focus({ preventScroll: true });
    });
    document.body.appendChild(d);
    return d;
  }

  function openDialog() {
    injectCss();
    var d = document.getElementById('hkc-dialog') || buildDialog();
    var c = readConsent();
    d.querySelector('#hkc-analytics').checked = !!(c && c.analytics);
    if (typeof d.showModal === 'function') {
      if (!d.open) d.showModal();
    } else {
      d.setAttribute('open', '');
    }
  }

  /* ---------- start ---------- */

  window.hkConsent = {
    open: function () { openDialog(); },
    pending: function () { return pending; },
    get: function () { return readConsent(); }
  };

  function init() {
    var c = readConsent();
    if (c) {
      if (c.analytics) loadAnalytics();
    } else {
      showBanner();
    }
    var links = document.querySelectorAll('[data-cookie-settings], [data-consent-settings]');
    for (var i = 0; i < links.length; i++) {
      links[i].addEventListener('click', function (e) { e.preventDefault(); openDialog(); });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
