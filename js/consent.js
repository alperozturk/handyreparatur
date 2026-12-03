/*
 * Consent dialog + Google Analytics 4 for handyreparatur-kreuzberg.de
 *
 * - Full-screen dialog: the visitor makes a choice before using the site.
 *   "Ablehnen" and "Akzeptieren" are equally easy and equally visible (DSGVO/TDDDG:
 *   consent must be freely given; rejecting must be as easy as accepting).
 *   Both choices give full access to the site.
 * - Datenschutz and Impressum stay readable without a choice (non-blocking banner there).
 * - Nothing is requested from Google until the visitor clicks "Akzeptieren".
 * - The choice is stored in localStorage (technically necessary, § 25 Abs. 2 TDDDG).
 * - "Einstellungen" shows the categories (Notwendig always on, Statistik off by default).
 * - Footer link with [data-consent-settings] reopens the dialog.
 */
(function () {
  'use strict';

  var GA_ID = 'G-RJ2GCYLHHW';
  var KEY = 'hk_consent_v1';

  function readChoice() {
    try { return window.localStorage.getItem(KEY); } catch (e) { return null; }
  }

  function saveChoice(value) {
    try { window.localStorage.setItem(KEY, value); } catch (e) { /* storage blocked: ask again next visit */ }
  }

  var gaLoaded = false;

  function loadAnalytics() {
    if (gaLoaded) return;
    gaLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);

    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
  }

  // Phone and WhatsApp clicks as GA4 events (only sent once GA is loaded)
  document.addEventListener('click', function (e) {
    if (!gaLoaded || !e.target.closest) return;
    var a = e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (href.indexOf('tel:') === 0) {
      window.gtag('event', 'phone_click', { link_url: href });
    } else if (href.indexOf('wa.me') !== -1 || href.indexOf('whatsapp') !== -1) {
      window.gtag('event', 'whatsapp_click', { link_url: href });
    }
  });

  function deleteGaCookies() {
    var host = window.location.hostname;
    var domains = ['', host, '.' + host, '.' + host.replace(/^www\./, '')];
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (name === '_ga' || name.indexOf('_ga_') === 0 || name === '_gid') {
        domains.forEach(function (d) {
          document.cookie = name + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : '');
        });
      }
    });
  }

  // Legal pages must stay readable before a choice is made
  function isLegalPage() {
    return /(datenschutz|impressum)\.html$/.test(window.location.pathname);
  }

  var CSS =
    '#hk-consent-overlay{position:fixed;top:0;right:0;bottom:0;left:0;z-index:9999;display:flex;align-items:center;justify-content:center;' +
    'padding:16px;background:rgba(15,23,42,.55);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}' +
    '#hk-consent-overlay.hk-inline{top:auto;right:16px;bottom:16px;left:16px;background:none;-webkit-backdrop-filter:none;backdrop-filter:none;padding:0}' +
    'html.hk-consent-lock,html.hk-consent-lock body{overflow:hidden !important}' +
    '#hk-consent{width:100%;max-width:500px;max-height:calc(100vh - 32px);overflow:auto;background:#fff;color:#1f2a37;' +
    'border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,.3);padding:28px 24px 22px;font:14px/1.5 Roboto,Arial,sans-serif;text-align:left}' +
    '#hk-consent:focus{outline:none}' +
    '#hk-consent .hk-icon{width:48px;height:48px;display:block;margin:0 0 14px}' +
    '#hk-consent .hk-title{font-size:20px;font-weight:700;line-height:1.3;margin:0 0 10px;padding:0;color:#1f2a37;letter-spacing:normal}' +
    '#hk-consent p{margin:0 0 10px !important;padding:0 !important;color:#3d4b5f !important;font-size:14px !important;' +
    'line-height:1.55 !important;letter-spacing:normal !important;text-align:left !important}' +
    '#hk-consent ul{margin:0 0 16px;padding:0 0 0 2px;list-style:none}' +
    '#hk-consent li{margin:0 0 4px;padding:0 0 0 22px;position:relative;color:#3d4b5f;font-size:14px;line-height:1.5;list-style:none}' +
    '#hk-consent li:before{content:"\\2713";position:absolute;left:0;color:#0095f7;font-weight:700}' +
    '#hk-consent a{color:#0095f7;text-decoration:underline}' +
    '#hk-consent .hk-btns{display:flex;gap:10px;flex-wrap:wrap;margin-top:6px}' +
    '#hk-consent button{flex:1 1 160px;border:2px solid #0095f7;border-radius:10px;padding:12px 14px;' +
    'font:700 15px Roboto,Arial,sans-serif;cursor:pointer;background:#0095f7;color:#fff}' +
    '#hk-consent button:hover{background:#0080d4;border-color:#0080d4}' +
    '#hk-consent button:focus-visible{outline:3px solid #7cc8ff;outline-offset:2px}' +
    '#hk-consent .hk-legal{margin:14px 0 0 !important;font-size:12px !important;color:#6b778a !important}' +
    '#hk-consent .hk-link{flex:none;display:block;width:100%;margin:12px 0 0;padding:4px;border:0;background:none;color:#0095f7;' +
    'font:600 14px Roboto,Arial,sans-serif;text-decoration:underline;cursor:pointer}' +
    '#hk-consent .hk-link:hover{background:none;color:#0080d4}' +
    '#hk-consent [hidden]{display:none !important}' +
    '#hk-consent .hk-cat{border:1px solid #e3e8ef;border-radius:10px;padding:12px 14px;margin:0 0 10px}' +
    '#hk-consent .hk-cat-head{display:flex;align-items:center;justify-content:space-between;gap:12px}' +
    '#hk-consent .hk-cat-name{font-weight:700;font-size:15px;color:#1f2a37}' +
    '#hk-consent .hk-cat p{margin:6px 0 0 !important;font-size:13px !important}' +
    '#hk-consent .hk-always{font-size:12px;font-weight:600;color:#6b778a;white-space:nowrap}' +
    '#hk-consent .hk-switch{position:relative;display:inline-block;width:46px;height:26px;flex:none}' +
    '#hk-consent .hk-switch input{position:absolute;opacity:0;width:100%;height:100%;margin:0;cursor:pointer;z-index:1}' +
    '#hk-consent .hk-slider{position:absolute;inset:0;background:#c5ccd6;border-radius:26px;transition:background .15s}' +
    '#hk-consent .hk-slider:before{content:"";position:absolute;left:3px;top:3px;width:20px;height:20px;background:#fff;' +
    'border-radius:50%;transition:transform .15s;box-shadow:0 1px 3px rgba(0,0,0,.25)}' +
    '#hk-consent .hk-switch input:checked+.hk-slider{background:#0095f7}' +
    '#hk-consent .hk-switch input:checked+.hk-slider:before{transform:translateX(20px)}' +
    '#hk-consent .hk-switch input:focus-visible+.hk-slider{outline:3px solid #7cc8ff;outline-offset:2px}' +
    '#hk-consent .hk-cookies{margin:8px 0 0;font-size:12px;color:#6b778a;line-height:1.5}' +
    '#hk-consent .hk-cookies code{font-size:12px;color:#3d4b5f;background:#f2f5f8;padding:1px 4px;border-radius:4px}';

  var ICON =
    '<svg class="hk-icon" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="11" fill="#0095f7"/>' +
    '<rect x="15" y="8" width="18" height="32" rx="4" fill="none" stroke="#fff" stroke-width="3"/>' +
    '<line x1="21.5" y1="34.5" x2="26.5" y2="34.5" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>';

  var lastFocus = null;

  function trapKeys(e) {
    var overlay = document.getElementById('hk-consent-overlay');
    if (!overlay || overlay.classList.contains('hk-inline')) return;
    if (e.key === 'Escape') { e.preventDefault(); return; } // a choice is required
    if (e.key !== 'Tab') return;
    var f = Array.prototype.filter.call(overlay.querySelectorAll('a[href], button, input'), function (el) {
      return el.offsetParent !== null;
    });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (!overlay.contains(document.activeElement) || document.activeElement.id === 'hk-consent') {
      e.preventDefault(); (e.shiftKey ? last : first).focus();
    } else if (e.shiftKey && document.activeElement === first) {
      e.preventDefault(); last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault(); first.focus();
    }
  }

  function closeDialog(overlay) {
    overlay.parentNode.removeChild(overlay);
    document.documentElement.classList.remove('hk-consent-lock');
    document.removeEventListener('keydown', trapKeys, true);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function showDialog() {
    if (document.getElementById('hk-consent-overlay')) return;
    if (!document.getElementById('hk-consent-css')) {
      var st = document.createElement('style');
      st.id = 'hk-consent-css';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    var blocking = !isLegalPage();
    lastFocus = document.activeElement;

    var overlay = document.createElement('div');
    overlay.id = 'hk-consent-overlay';
    if (!blocking) overlay.className = 'hk-inline';
    overlay.innerHTML =
      '<div id="hk-consent" role="dialog" tabindex="-1" aria-modal="' + blocking + '" aria-labelledby="hk-consent-title" aria-describedby="hk-consent-desc">' +
      ICON +
      '<div data-panel="main">' +
      '<div class="hk-title" id="hk-consent-title">Helfen Sie uns, besser zu werden</div>' +
      '<p id="hk-consent-desc">Wir sind eine kleine Reparaturwerkstatt. Mit Ihrer Einwilligung sehen wir in Google Analytics, ' +
      'welche Reparaturen und Preise unsere Besucher interessieren, und können unser Angebot gezielt verbessern.</p>' +
      '<ul>' +
      '<li>Keine Werbe-Cookies und keine personalisierte Werbung</li>' +
      '<li>Wir verkaufen Ihre Daten nicht</li>' +
      '<li>Jederzeit änderbar über „Cookie-Einstellungen“ im Footer</li>' +
      '</ul>' +
      '<p>Dabei setzt Google Cookies und es werden Daten an Google übertragen, auch in die USA. ' +
      'Wenn Sie ablehnen, können Sie die Website genauso uneingeschränkt nutzen.</p>' +
      '<div class="hk-btns">' +
      '<button type="button" data-choice="denied">Ablehnen</button>' +
      '<button type="button" data-choice="granted">Akzeptieren</button>' +
      '</div>' +
      '<button type="button" class="hk-link" data-view="settings">Einstellungen</button>' +
      '</div>' +
      // Settings view
      '<div data-panel="settings" hidden>' +
      '<div class="hk-title" id="hk-consent-settings-title">Cookie-Einstellungen</div>' +
      '<p>Wählen Sie, welche Kategorien Sie zulassen. Ihre Auswahl können Sie jederzeit über „Cookie-Einstellungen“ im Footer ändern.</p>' +
      '<div class="hk-cat">' +
      '<div class="hk-cat-head"><span class="hk-cat-name">Notwendig</span><span class="hk-always">Immer aktiv</span></div>' +
      '<p>Speichert Ihre Auswahl in diesem Browser, damit wir Sie nicht bei jedem Besuch erneut fragen. Es werden keine Daten an Dritte übertragen.</p>' +
      '<div class="hk-cookies">Lokaler Speicher: <code>hk_consent_v1</code> · bis Sie ihn löschen</div>' +
      '</div>' +
      '<div class="hk-cat">' +
      '<div class="hk-cat-head"><label class="hk-cat-name" for="hk-stat">Statistik</label>' +
      '<span class="hk-switch"><input type="checkbox" id="hk-stat" role="switch"' + (readChoice() === 'granted' ? ' checked' : '') + '><span class="hk-slider"></span></span></div>' +
      '<p>Google Analytics 4 (Google Ireland Limited) zeigt uns, welche Seiten, Reparaturen und Preise interessieren. ' +
      'Daten können an Google LLC in den USA übertragen werden. Keine Werbefunktionen.</p>' +
      '<div class="hk-cookies">Cookies: <code>_ga</code>, <code>_ga_RJ2GCYLHHW</code> · Speicherdauer bis zu 2 Jahre</div>' +
      '</div>' +
      '<div class="hk-btns">' +
      '<button type="button" data-choice="save">Auswahl speichern</button>' +
      '<button type="button" data-choice="granted">Alle akzeptieren</button>' +
      '</div>' +
      '<button type="button" class="hk-link" data-view="main">Zurück</button>' +
      '</div>' +
      '<p class="hk-legal"><a href="datenschutz.html">Datenschutzerklärung</a> · <a href="impressum.html">Impressum</a></p>' +
      '</div>';

    overlay.addEventListener('click', function (e) {
      var t = e.target;
      var view = t.getAttribute && t.getAttribute('data-view');
      if (view) {
        overlay.querySelector('[data-panel="main"]').hidden = view !== 'main';
        overlay.querySelector('[data-panel="settings"]').hidden = view !== 'settings';
        overlay.querySelector('#hk-consent').setAttribute('aria-labelledby',
          view === 'settings' ? 'hk-consent-settings-title' : 'hk-consent-title');
        var target = view === 'settings' ? overlay.querySelector('#hk-stat') : overlay.querySelector('[data-view="settings"]');
        if (target) target.focus();
        return;
      }
      var choice = t.getAttribute && t.getAttribute('data-choice');
      if (!choice) return;
      if (choice === 'save') choice = overlay.querySelector('#hk-stat').checked ? 'granted' : 'denied';
      var previous = readChoice();
      saveChoice(choice);
      closeDialog(overlay);
      if (choice === 'granted') {
        loadAnalytics();
      } else if (previous === 'granted' || gaLoaded) {
        deleteGaCookies();
        window.location.reload();
      }
    });

    document.body.appendChild(overlay);
    if (blocking) {
      document.documentElement.classList.add('hk-consent-lock');
      document.addEventListener('keydown', trapKeys, true);
      document.getElementById('hk-consent').focus({ preventScroll: true });
    }
  }

  function init() {
    var choice = readChoice();
    if (choice === 'granted') {
      loadAnalytics();
    } else if (choice !== 'denied') {
      showDialog();
    }
    var links = document.querySelectorAll('[data-consent-settings]');
    for (var i = 0; i < links.length; i++) {
      links[i].addEventListener('click', function (e) { e.preventDefault(); showDialog(); });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
