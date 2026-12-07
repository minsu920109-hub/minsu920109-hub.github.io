/*! RadarCat BMAC floating banner — game result-screen wiring
 *
 *  Loads components/bmac-floating-banner.html (same origin) and injects it hidden,
 *  so the banner only appears when a game asks for it on a result / clear screen.
 *  The HTML component stays the single source of truth for the banner markup.
 *
 *  Usage (from a game page):
 *    window.RadarcatBMAC.show('scr-final');  // result screen opened
 *    window.RadarcatBMAC.hide();             // back to play / title
 *
 *  Closing with the ✕ button hides it for that screen only; the next result
 *  screen shows it again.
 */
(function () {
  'use strict';
  if (window.RadarcatBMAC) return;

  var script = document.currentScript;
  var componentUrl = new URL(
    'bmac-floating-banner.html',
    script && script.src ? script.src : document.baseURI
  ).href;

  var BANNER_ID = 'radarcat-bmac-banner';
  var el = null, host = null, loading = false, done = false;
  var visible = false, currentKey = '', dismissedKey = '';

  /* Minimal backup so a failed fetch never silently drops the support link. */
  var FALLBACK =
    '<div id="' + BANNER_ID + '" style="position:fixed;bottom:20px;right:20px;z-index:9999;font-family:monospace,sans-serif;background:#1a1a2e;border:3px solid #e94560;border-radius:8px;padding:12px 16px;box-shadow:4px 4px 0px #0f3460;color:#ffffff;max-width:320px;">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">' +
        '<span style="font-weight:bold;font-size:14px;color:#ffd369;">☕ RadarCat 커피 후원</span>' +
        '<button onclick="document.getElementById(\'' + BANNER_ID + '\').style.display=\'none\'" style="background:none;border:none;color:#aaa;cursor:pointer;font-size:14px;">✕</button>' +
      '</div>' +
      '<a href="https://buymeacoffee.com/radarcat/goal-300-keep-retro-cat-games-free-fund-next-build" target="_blank" rel="noopener noreferrer" style="display:block;text-align:center;background:#e94560;color:#fff;text-decoration:none;padding:8px;border-radius:4px;font-weight:bold;font-size:12px;box-shadow:2px 2px 0px #533483;">' +
        '🐱 커피 한 잔 선물하고 엔딩크레딧 올리기' +
      '</a>' +
    '</div>';

  var CSS = [
    /* above game overlays (nyangglass win overlay is 99999) */
    '#radarcat-bmac-banner{z-index:100000!important;box-sizing:border-box;}',
    '#radarcat-bmac-banner[data-bmac-hidden="1"]{display:none!important;}',
    /* phones: full-width bottom bar, no overlap with the page edge */
    '@media (max-width:560px){',
    '  #radarcat-bmac-banner{left:10px!important;right:10px!important;',
    '    bottom:calc(10px + env(safe-area-inset-bottom,0px))!important;',
    '    max-width:none!important;padding:10px 12px!important;}',
    '  #radarcat-bmac-banner>div:first-child{margin-bottom:6px!important;}',
    '  #radarcat-bmac-banner p{font-size:11px!important;line-height:1.35!important;margin:0 0 7px 0!important;}',
    '  #radarcat-bmac-banner a{font-size:11.5px!important;padding:7px!important;}',
    '}',
    /* keep the last content of a result screen scrollable clear of the bar */
    '@media (max-width:560px){',
    '  body.bmac-open{padding-bottom:0;}',
    '}'
  ].join('\n');

  function addStyle() {
    if (document.getElementById('radarcat-bmac-style')) return;
    var st = document.createElement('style');
    st.id = 'radarcat-bmac-style';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  function apply() {
    if (!el) return;
    var want = visible && dismissedKey !== currentKey;
    if (want) {
      el.removeAttribute('data-bmac-hidden');
      el.style.display = 'block';
    } else {
      el.setAttribute('data-bmac-hidden', '1');
      el.style.display = 'none';
    }
    if (document.body) document.body.classList.toggle('bmac-open', !!want);
  }

  function mount(html) {
    if (el) return;
    addStyle();
    host = document.createElement('div');
    host.id = 'radarcat-bmac-host';
    host.innerHTML = html;
    (document.body || document.documentElement).appendChild(host);
    el = document.getElementById(BANNER_ID);
    if (!el) { el = host.firstElementChild; }
    if (!el) return;

    el.setAttribute('role', 'complementary');
    el.setAttribute('aria-label', 'RadarCat 후원 안내');
    el.style.display = 'none';

    /* the component's ✕ uses an inline onclick: remember the dismissal per screen */
    el.addEventListener('click', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('button') : null;
      if (!btn) return;
      dismissedKey = currentKey;
      visible = false;
      apply();
    }, true);

    apply();
  }

  function load() {
    if (el || loading) return;
    loading = true;
    var settled = false;
    var timer = setTimeout(function () {
      if (settled) return;
      settled = true;
      mount(FALLBACK);
    }, 4000);

    fetch(componentUrl, { credentials: 'same-origin' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.text();
      })
      .then(function (html) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        mount(html.indexOf(BANNER_ID) >= 0 ? html : FALLBACK);
      })
      .catch(function () {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        mount(FALLBACK);
      });
  }

  window.RadarcatBMAC = {
    show: function (key) {
      currentKey = key == null ? '' : String(key);
      visible = true;
      load();
      apply();
    },
    hide: function () {
      visible = false;
      currentKey = '';
      dismissedKey = '';
      apply();
    },
    close: function () {
      dismissedKey = currentKey;
      visible = false;
      apply();
    },
    isVisible: function () {
      return !!(el && visible && dismissedKey !== currentKey);
    }
  };

  load();
})();
