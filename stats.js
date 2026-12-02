/* demo.pravdukhin.com: visit statistics (GoatCounter, no cookies).
   Same counter as pravdukhin.com. Every name is "demo/<presentation>/<what>".
   Outside demo.pravdukhin.com every name starts with "test/".
   Owner's switch: demo.pravdukhin.com/#toggle-goatcounter stops (or restarts) counting this browser.
   Personal link: ?c=<label> adds "demo/<presentation>/c/<label>" and "…/c/<label>/<action>". */
(function () {
  'use strict';
  var GC = 'https://pravdukhin.goatcounter.com/count';
  var W = window, D = document, L = location;
  var T0 = (W.performance && performance.now) ? 0 : Date.now();
  function now() { return W.performance && performance.now ? performance.now() : Date.now() - T0; }

  /* owner's switch, before anything is sent */
  var off = false;
  try { off = localStorage.getItem('skipgc') === 't'; } catch (e) {}
  if (L.hash === '#toggle-goatcounter') {
    off = !off;
    try { off ? localStorage.setItem('skipgc', 't') : localStorage.removeItem('skipgc'); } catch (e) {}
    try { history.replaceState(null, '', L.pathname + L.search); } catch (e) {}
    var ru = (D.documentElement.lang || '').indexOf('ru') === 0;
    var n = D.createElement('div');
    n.textContent = off ? (ru ? 'Статистика: этот браузер больше не учитывается' : 'Statistics: this browser is no longer counted')
                        : (ru ? 'Статистика: этот браузер снова учитывается' : 'Statistics: this browser is counted again');
    n.style.cssText = 'position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:99999;background:#0e2036;color:#e8ecf1;' +
      'font:14px/1.4 system-ui,sans-serif;padding:10px 16px;border-radius:10px;border:1px solid rgba(242,166,72,.6)';
    (D.body || D.documentElement).appendChild(n);
    setTimeout(function () { n.remove(); }, 4000);
  }
  if (off || navigator.webdriver) return;

  var TEST = W.__DEMO_STATS_TEST || L.hostname !== 'demo.pravdukhin.com';
  var seg = (L.pathname.split('/')[1] || '').toLowerCase();
  var CODE = seg || 'home';
  var PRE = (TEST ? 'test/' : '') + 'demo/' + CODE + '/';

  var label = '';
  try { label = (new URLSearchParams(L.search).get('c') || '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').slice(0, 40).replace(/^-+|-+$/g, ''); } catch (e) {}

  function send(path, ev) {
    var q = '?p=' + encodeURIComponent(path) + '&t=' + encodeURIComponent(D.title || '') +
      '&s=' + encodeURIComponent((screen.width || 0) + ',' + (screen.height || 0) + ',' + (W.devicePixelRatio || 1)) +
      '&rnd=' + Math.random().toString(36).slice(2);
    if (ev) q += '&e=true'; else if (D.referrer) q += '&r=' + encodeURIComponent(D.referrer);
    /* GET only: GoatCounter ignores sendBeacon (POST) hits. keepalive lets the last one leave with the page. */
    try { fetch(GC + q, { method: 'GET', mode: 'no-cors', keepalive: true, credentials: 'omit' }); return; } catch (e) {}
    var i = new Image(); i.src = GC + q;
  }
  var done = {};
  function ev(name, withLabel) {
    if (done[name]) return; done[name] = 1;
    send(PRE + name, true);
    if (label && withLabel !== false) send(PRE + 'c/' + label + '/' + name, true);
  }

  /* page view (address without tail) + open */
  send((TEST ? '/test' : '') + '/demo/' + CODE + '/', false);
  ev('open', false);
  if (label) send(PRE + 'c/' + label, true);

  /* where from */
  /* where from: the site (usually pravdukhin.com/interactive/N), a direct link or another site;
     and separately, which app's built-in browser it is (Instagram, LinkedIn…), if any */
  var ua = navigator.userAgent || '', ref = D.referrer || '', from = 'direct';
  if (/pravdukhin\.com/i.test(ref) && !/demo\.pravdukhin\.com/i.test(ref)) from = 'site';
  else if (ref) { try { from = 'ref-' + new URL(ref).hostname.replace(/^www\./, ''); } catch (e) {} }
  ev('from/' + from, false);
  var app = /Instagram/i.test(ua) ? 'instagram' : /FBAN|FBAV|FB_IAB/i.test(ua) ? 'facebook' : /LinkedInApp/i.test(ua) ? 'linkedin' :
            /Telegram/i.test(ua) ? 'telegram' : /WhatsApp/i.test(ua) ? 'whatsapp' : 'browser';
  ev('app/' + app, false);

  /* device */
  var w = Math.min(screen.width || 0, screen.height || 0), touch = (navigator.maxTouchPoints || 0) > 0;
  ev('device/' + (touch && w < 600 ? 'phone' : touch && w < 1100 ? 'tablet' : 'desktop'), false);

  /* language, after the page has applied it */
  setTimeout(function () { ev('lang/' + ((D.documentElement.lang || 'ru').slice(0, 2)), false); }, 2500);

  /* first screen loaded: first frame of a video or first picture from media/ */
  function bucket(ms) { var s = ms / 1000; return s < 3 ? '<3s' : s < 8 ? '3-8s' : s < 15 ? '8-15s' : '>15s'; }
  var loaded = false;
  function markLoaded(ms) { if (loaded) return; loaded = true; ev('loaded ' + bucket(ms), false); }
  D.addEventListener('loadeddata', function (e) { if (e.target && e.target.tagName === 'VIDEO') markLoaded(now()); }, true);
  try {
    var po = new PerformanceObserver(function (list) {
      list.getEntries().forEach(function (en) {
        if (/\/media\/.+\.(jpe?g|webp|png|mp4)/i.test(en.name) && en.responseEnd) markLoaded(en.responseEnd);
      });
    });
    po.observe({ type: 'resource', buffered: true });
  } catch (e) {}
  W.addEventListener('load', function () { setTimeout(function () { if (!loaded && D.querySelector('video,canvas,img')) markLoaded(now()); }, 4000); });

  /* time with the tab visible */
  var vis = 0, last = D.visibilityState === 'visible' ? now() : null;
  function acc() { if (last != null) { vis += now() - last; last = D.visibilityState === 'visible' ? now() : null; } }
  setInterval(function () {
    acc(); if (last == null && D.visibilityState === 'visible') last = now();
    if (vis >= 30000) ev('time/30s');
    if (vis >= 60000) ev('time/1m');
    if (vis >= 180000) ev('time/3m');
  }, 5000);
  D.addEventListener('visibilitychange', function () { acc(); if (D.visibilityState === 'visible') last = now(); });
  W.addEventListener('pagehide', function () { if (!loaded) ev('left-before-load ' + bucket(now()), false); });

  /* what was touched */
  function a(t, sel) { return t.closest ? t.closest(sel) : null; }
  D.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    var l = a(t, 'a[href]');
    if (l) {
      var h = l.getAttribute('href') || '';
      if (/wa\.me|whatsapp/i.test(h)) ev('click/whatsapp');
      else if (/t\.me|telegram/i.test(h)) ev('click/telegram');
      else if (/^mailto:/i.test(h)) ev('click/email');
      else if (/pravdukhin\.com/i.test(h) && !/demo\.pravdukhin\.com/i.test(h)) ev('click/back-to-site');
      else ev('click/link');
      return;
    }
    if (a(t, '[data-light]')) return ev('light');
    if (a(t, '[data-pass],#mUp,#mDn,[data-s]')) return ev('walk');
    if (a(t, '[data-go="1"],[data-a="plan"],#Lplan .tick')) return ev('plan');
    if (a(t, '[data-go="0"],[data-a="film"]')) return ev('back-to-3d');
    if (a(t, '#tvBtn,#vbtn,[data-tv],.alink[data-t]')) return ev('view');
    if (a(t, '[data-t],[data-sel],#svg')) return ev('table');
    if (a(t, '[data-cta]')) return ev('click/contact');
    if (a(t, '#saveBtn,[data-a="save"]')) return ev('save-seating');
    if (a(t, '#resetBtn,[data-a="reset"]')) return ev('reset-seating');
    if (a(t, '#copyBtn')) return ev('copy-list');
    if (a(t, '[data-l]')) return ev('lang-switch');
    if (a(t, '#pp,#big')) return ev('play');
    if (a(t, '#swh,#lsw')) return ev('click/menu-open');
  }, true);

  /* guest moved: a chip dragged more than 30 px */
  var drag = null;
  D.addEventListener('pointerdown', function (e) { var c = e.target && e.target.closest && e.target.closest('[data-g]'); drag = c ? { x: e.clientX, y: e.clientY } : null; }, true);
  D.addEventListener('pointerup', function (e) {
    if (drag && Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 30) ev('move-guest');
    drag = null;
  }, true);
  /* scrubbing the rail or the wheel through the hall also counts as walking */
  D.addEventListener('pointerdown', function (e) { if (e.target && e.target.closest && e.target.closest('#rail,#cv,#Lpass')) ev('walk'); }, true);
})();
