/*
 * Consent banner + Google Analytics 4 for handyreparatur-kreuzberg.de
 *
 * Nothing is requested from Google until the visitor clicks "Akzeptieren".
 * The choice is stored in localStorage (technically necessary, § 25 Abs. 2 TDDDG).
 * Footer link with [data-consent-settings] reopens the banner.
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

  var CSS =
    '#hk-consent{position:fixed;left:16px;right:16px;bottom:16px;z-index:9999;max-width:560px;margin:0 auto;' +
    'background:#fff;color:#1f2a37;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.18);padding:20px;' +
    'font:14px/1.5 Roboto,Arial,sans-serif}' +
    '#hk-consent .hk-title{font-size:16px;font-weight:700;line-height:1.3;margin:0 0 6px;padding:0;color:#1f2a37;letter-spacing:normal;text-align:left}' +
    '#hk-consent p{margin:0 0 14px !important;padding:0 !important;color:#53627C !important;font-size:14px !important;line-height:1.5 !important;letter-spacing:normal !important;text-align:left !important}' +
    '#hk-consent a{color:#0095f7;text-decoration:underline}' +
    '#hk-consent .hk-btns{display:flex;gap:10px;flex-wrap:wrap}' +
    '#hk-consent button{flex:1 1 160px;border:2px solid #0095f7;border-radius:8px;padding:10px 14px;' +
    'font:600 14px Roboto,Arial,sans-serif;cursor:pointer;background:#0095f7;color:#fff}' +
    '#hk-consent button:focus{outline:3px solid #7cc8ff;outline-offset:2px}';

  function showBanner() {
    if (document.getElementById('hk-consent')) return;
    if (!document.getElementById('hk-consent-css')) {
      var st = document.createElement('style');
      st.id = 'hk-consent-css';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    var box = document.createElement('div');
    box.id = 'hk-consent';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-labelledby', 'hk-consent-title');
    box.innerHTML =
      '<div class="hk-title" id="hk-consent-title">Cookies &amp; Statistik</div>' +
      '<p>Mit Ihrer Einwilligung nutzen wir Google Analytics, um zu verstehen, wie unsere Website genutzt wird. ' +
      'Dabei werden Cookies gesetzt und Daten an Google übertragen, auch in die USA. ' +
      'Sie können Ihre Einwilligung jederzeit über „Cookie-Einstellungen“ im Footer widerrufen. ' +
      'Mehr in unserer <a href="datenschutz.html">Datenschutzerklärung</a>.</p>' +
      '<div class="hk-btns">' +
      '<button type="button" data-choice="denied">Ablehnen</button>' +
      '<button type="button" data-choice="granted">Akzeptieren</button>' +
      '</div>';
    box.addEventListener('click', function (e) {
      var choice = e.target.getAttribute && e.target.getAttribute('data-choice');
      if (!choice) return;
      var previous = readChoice();
      saveChoice(choice);
      box.parentNode.removeChild(box);
      if (choice === 'granted') {
        loadAnalytics();
      } else if (previous === 'granted' || gaLoaded) {
        deleteGaCookies();
        window.location.reload();
      }
    });
    document.body.appendChild(box);
  }

  function init() {
    var choice = readChoice();
    if (choice === 'granted') {
      loadAnalytics();
    } else if (choice !== 'denied') {
      showBanner();
    }
    var links = document.querySelectorAll('[data-consent-settings]');
    for (var i = 0; i < links.length; i++) {
      links[i].addEventListener('click', function (e) { e.preventDefault(); showBanner(); });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
