/* Installable offline app (PWA). Active only in the deploy build (window.LPW_PWA = {build, cache, count}, set by
   build.mjs in deploy/index.html) and only over http(s): the GitHub Pages index.html and the file:// standalone
   never register a service worker.
   - Registers ./sw.js, which precaches EVERY file (game + all audio). Shows "Getting ready to play offline… x of N",
     then "Ready to play offline!" once the cache holds every file.
   - "Install app" button: the browser's install prompt (Android / Chrome / Edge), or a picture guide on iPhone/iPad.
     Hidden when already running as an installed app.
   - Update toast when a new version is waiting; tapping it waits until no voice is playing, then reloads. */
(function () {
  var P = window.LPW_PWA;
  var C = window.LPWCore;
  var web = /^https?:$/.test(location.protocol);
  var state = { active: !!(P && web), installed: false, cached: 0, total: P ? P.count : 0, ready: false, prompt: null, waiting: null, ios: false };
  window.LPWPWA = { state: function () { return state; } };
  if (!state.active) return;

  function standalone() {
    try { if (window.matchMedia && matchMedia('(display-mode: standalone)').matches) return true; } catch (e) { /* ignore */ }
    try { if (window.matchMedia && matchMedia('(display-mode: fullscreen)').matches) return true; } catch (e) { /* ignore */ }
    return window.navigator.standalone === true;
  }
  var ua = navigator.userAgent || '';
  state.ios = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  state.installed = standalone();

  function el(tag, attrs, html) { var n = document.createElement(tag); for (var k in attrs) n.setAttribute(k, attrs[k]); if (html) n.innerHTML = html; return n; }

  /* ---- small status toast (bottom-right, never over the play area's middle) ---- */
  var toast = el('div', { id: 'pwaToast', class: 'pwa-toast', role: 'status', 'aria-live': 'polite', lang: 'en' });
  document.body.appendChild(toast);
  var toastT = null;
  function showToast(html, ms, cls) {
    toast.className = 'pwa-toast show' + (cls ? ' ' + cls : '');
    toast.innerHTML = html;
    clearTimeout(toastT);
    if (ms) toastT = setTimeout(function () { toast.classList.remove('show'); }, ms);
  }
  var ICON_DL = '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="6" y="30" width="36" height="12" rx="5" fill="#fff" opacity=".9"/><path d="M24 6v24m-10-10 10 10 10-10" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_OK = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="#3ddc84"/><path d="M14 25l7 7 13-15" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* ---- offline cache progress ---- */
  function countCached() {
    if (!window.caches) return Promise.resolve(0);
    return caches.open(P.cache).then(function (c) { return c.keys(); }).then(function (ks) { return ks.length; }).catch(function () { return 0; });
  }
  var announced = false;
  function poll() {
    countCached().then(function (n) {
      state.cached = n;
      if (n >= state.total) {
        state.ready = true;
        document.body.classList.add('offline-ready');
        renderBadge();
        if (!announced) {
          announced = true;
          var seen = false; try { seen = localStorage.getItem('lpw.offlineAnnounced') === P.build; } catch (e) { /* ignore */ }
          if (!seen) {
            showToast(ICON_OK + '<span><b>Ready to play offline!</b></span>', 4500, 'ok');
            try { localStorage.setItem('lpw.offlineAnnounced', P.build); } catch (e) { /* ignore */ }
            C.buddy('cheer', { maxRuns: 0, big: false }); /* Hoot dances (and cheers if quiet); respects Buddy On/Off */
          }
        }
        return;
      }
      if (n > 0) showToast(ICON_DL + '<span>Getting ready to play offline… <b>' + n + ' of ' + state.total + '</b></span>', 0, 'busy');
      setTimeout(poll, 700);
    });
  }
  function renderBadge() {
    var b = document.getElementById('offlineBadge');
    if (b) b.hidden = !state.ready;
  }

  /* ---- service worker ---- */
  if ('serviceWorker' in navigator) {
    var hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('./sw.js', { scope: './' }).then(function (reg) {
      function watch(w) {
        if (!w) return;
        w.addEventListener('statechange', function () {
          if (w.state === 'installed' && navigator.serviceWorker.controller) offerUpdate(w);
        });
      }
      if (reg.waiting && navigator.serviceWorker.controller) offerUpdate(reg.waiting);
      watch(reg.installing);
      reg.addEventListener('updatefound', function () { watch(reg.installing); });
    }).catch(function () { /* no SW (e.g. private mode): the game still plays online */ });
    var reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadController) { hadController = true; return; } /* first install: nothing to reload */
      if (reloading) return; reloading = true; location.reload();
    });
    poll();
  }

  /* New version waiting: tap to update; it switches only when no voice is playing, so audio is never cut off. */
  function offerUpdate(w) {
    state.waiting = w;
    showToast('<button type="button" id="pwaUpdate" class="pwa-update">' + ICON_DL + '<span><b>New version ready</b> — tap to update</span></button>', 0, 'update');
    document.getElementById('pwaUpdate').addEventListener('click', function () {
      (function go(tries) {
        var busy = false; try { busy = !!(window.CLIPS && CLIPS.busy()); } catch (e) { /* ignore */ }
        if (busy && tries < 40) return setTimeout(function () { go(tries + 1); }, 250);
        w.postMessage({ type: 'SKIP_WAITING' });
      })(0);
    });
  }

  /* ---- Install app button + iPhone/iPad picture guide ---- */
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); state.prompt = e; renderInstall();
  });
  window.addEventListener('appinstalled', function () { state.installed = true; state.prompt = null; renderInstall(); });
  function canInstall() { return !state.installed && (!!state.prompt || state.ios); }

  function guide() {
    var ov = el('div', { id: 'iosGuide', class: 'pwa-guide', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'How to add the game to your Home Screen', lang: 'en' });
    var share = '<svg viewBox="0 0 64 64"><rect x="14" y="24" width="36" height="32" rx="6" fill="none" stroke="#2f7bff" stroke-width="5"/><path d="M32 6v30M22 16l10-10 10 10" stroke="#2f7bff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var add = '<svg viewBox="0 0 64 64"><rect x="10" y="10" width="44" height="44" rx="10" fill="none" stroke="#2b2350" stroke-width="5"/><path d="M32 20v24M20 32h24" stroke="#2b2350" stroke-width="5" stroke-linecap="round"/></svg>';
    var addBtn = '<svg viewBox="0 0 96 48"><rect x="4" y="6" width="88" height="36" rx="12" fill="#2f7bff"/><text x="48" y="31" text-anchor="middle" font-size="20" font-weight="800" fill="#fff" font-family="sans-serif">Add</text></svg>';
    ov.innerHTML = '<div class="card"><h2>Put the game on your Home Screen</h2><ol>' +
      '<li><span class="pic">' + share + '</span><span>Tap the <b>Share</b> button in Safari.</span></li>' +
      '<li><span class="pic">' + add + '</span><span>Tap <b>Add to Home Screen</b>.</span></li>' +
      '<li><span class="pic">' + addBtn + '</span><span>Tap <b>Add</b>. Then open the star from your Home Screen!</span></li>' +
      '</ol><button type="button" class="pwa-close" id="iosGuideClose">Got it!</button></div>';
    document.body.appendChild(ov);
    var close = function () { ov.remove(); };
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    document.getElementById('iosGuideClose').addEventListener('click', close);
    document.getElementById('iosGuideClose').focus();
  }
  function onInstall() {
    try { SFX.tap(); } catch (e) { /* ignore */ }
    if (state.prompt) {
      var p = state.prompt; state.prompt = null;
      p.prompt();
      (p.userChoice || Promise.resolve({})).then(function (r) { if (r && r.outcome === 'accepted') state.installed = true; renderInstall(); });
    } else if (state.ios) guide();
  }
  function renderInstall() {
    var b = document.getElementById('installBtn');
    if (b) b.hidden = !canInstall();
  }
  /* The home screen re-renders on every visit: add the button + offline badge to its bottom row each time. */
  function decorateHome() {
    var screen = document.getElementById('screen');
    if (!screen || screen.getAttribute('data-mode') !== 'home' || document.getElementById('installBtn')) return;
    var row = el('div', { class: 'pwa-row', lang: 'en' });
    var b = el('button', { type: 'button', id: 'installBtn', class: 'install-btn', 'aria-label': 'Install app' }, ICON_DL + '<span>Install app</span>');
    b.addEventListener('click', onInstall);
    var badge = el('span', { id: 'offlineBadge', class: 'offline-badge' }, ICON_OK + '<span>Works offline</span>');
    row.appendChild(b); row.appendChild(badge);
    screen.appendChild(row);
    renderInstall(); renderBadge();
  }
  new MutationObserver(decorateHome).observe(document.getElementById('screen'), { attributes: true, attributeFilter: ['data-mode'], childList: true });
  decorateHome();
  window.LPWPWA.guide = guide;
})();
