/*
 * IELTS Lab — session lifecycle (shared by every page that knows about sign-in)
 *
 *   IELTSAuth.logout([redirect])   End the session everywhere: revoke the token on
 *                                  the server, clear sign-in keys, sessionStorage
 *                                  and cookies, then go to the login page.
 *   IELTSAuth.restoreUserData(email)  Called after login: bring back this
 *                                  account's study data saved at logout.
 *   IELTSAuth.validateSession()    Check the stored token with the server.
 *
 * Include with  <script src="/js/auth-session.js" data-protected></script>
 * on pages that require sign-in (an invalid session redirects to login), or
 * without data-protected on public pages (an invalid session is just cleared).
 */
(function () {
  'use strict';

  // Keys that keep a user signed in — always removed at logout
  var AUTH_KEYS = ['ielts_session', 'ielts_auth_token', 'ielts_email', 'ielts_onboarding_done'];

  // Study data that only lives in this browser. At logout it is moved into a
  // per-account stash (so the next person on this device can't see it) and is
  // restored when the same account signs in again.
  var USER_DATA_KEYS = [
    'ielts_mock_results', 'ielts_progress', 'ielts_last_correction',
    'ielts_vocab_bank', 'ielts_prep_plan', 'ielts_chat_history',
  ];
  var STASH_PREFIX = 'ielts_stash:';
  var LOGIN_PATH = '/login.html';

  var script = document.currentScript;
  var isProtected = !!(script && script.hasAttribute('data-protected'));
  // Public landing page: visible to everyone, but any click into the site needs an account
  var gateClicks  = !!(script && script.hasAttribute('data-gate-clicks'));

  // Pages anyone may open without an account
  var PUBLIC_PATHS = ['/', '/IELTS-Lab.html', '/login.html', '/terms/', '/privacy/'];

  function store() {
    try { return window.localStorage; } catch (e) { return null; }
  }

  function currentEmail() {
    var ls = store();
    if (!ls) return null;
    try {
      var s = JSON.parse(ls.getItem('ielts_session') || 'null');
      var email = (s && s.email) || ls.getItem('ielts_email') || '';
      email = String(email).toLowerCase().trim();
      return email || null;
    } catch (e) { return null; }
  }

  function stashUserData(email) {
    var ls = store();
    if (!ls || !email) return;
    var stash = {};
    USER_DATA_KEYS.forEach(function (k) {
      var v = ls.getItem(k);
      if (v !== null) stash[k] = v;
    });
    try {
      if (Object.keys(stash).length) ls.setItem(STASH_PREFIX + email, JSON.stringify(stash));
      USER_DATA_KEYS.forEach(function (k) { ls.removeItem(k); });
    } catch (e) {
      // Storage full: keep the data in place rather than lose it
    }
  }

  function restoreUserData(email) {
    var ls = store();
    if (!ls || !email) return;
    var key = STASH_PREFIX + String(email).toLowerCase().trim();
    var raw = ls.getItem(key);
    if (!raw) return;
    try {
      var stash = JSON.parse(raw);
      Object.keys(stash).forEach(function (k) {
        if (USER_DATA_KEYS.indexOf(k) !== -1 && ls.getItem(k) === null) ls.setItem(k, stash[k]);
      });
      ls.removeItem(key);
    } catch (e) { /* leave the stash for a later attempt */ }
  }

  function clearCookies() {
    var expired = '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    var parts = location.hostname.split('.');
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (!name) return;
      document.cookie = name + expired;
      for (var i = 0; i < parts.length - 1; i++) {
        document.cookie = name + expired + '; domain=.' + parts.slice(i).join('.');
      }
    });
  }

  function clearLocalSession() {
    var ls = store();
    if (ls) AUTH_KEYS.forEach(function (k) { ls.removeItem(k); });
    try { window.sessionStorage.clear(); } catch (e) {}
    clearCookies();
  }

  function loginUrl(reason) {
    var params = new URLSearchParams();
    if (reason) params.set('reason', reason);
    if (reason === 'expired') params.set('next', location.pathname + location.search);
    var qs = params.toString();
    return LOGIN_PATH + (qs ? '?' + qs : '');
  }

  function logout(redirectTo) {
    var ls = store();
    var token = ls ? ls.getItem('ielts_auth_token') : null;
    stashUserData(currentEmail());
    clearLocalSession();

    var left = false;
    function leave() {
      if (left) return;
      left = true;
      window.location.replace(redirectTo || loginUrl('signedout'));
    }
    if (!token) return leave();
    // Revoke server-side; keepalive lets the request finish even as we navigate.
    try {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token },
        keepalive: true,
      }).catch(function () {}).then(leave);
    } catch (e) { /* fall through to the timer */ }
    setTimeout(leave, 1500);
  }

  function endExpiredSession() {
    stashUserData(currentEmail());
    clearLocalSession();
    if (isProtected) window.location.replace(loginUrl('expired'));
  }

  function isSignedIn() {
    var ls = store();
    return !!(ls && ls.getItem('ielts_session') && ls.getItem('ielts_auth_token'));
  }

  function isPublicPath(pathname) {
    return PUBLIC_PATHS.some(function (p) {
      return p.charAt(p.length - 1) === '/' && p.length > 1 ? pathname.indexOf(p) === 0 : pathname === p;
    });
  }

  function goToLogin(next) {
    var url = LOGIN_PATH + '?reason=required';
    if (next && !isPublicPath(next.split('?')[0])) url += '&next=' + encodeURIComponent(next);
    window.location.href = url;
  }

  // ── Protected page opened without an account → straight to login ─────────
  if (isProtected && !isSignedIn()) {
    document.documentElement.style.visibility = 'hidden'; // no flash of the page
    window.location.replace(LOGIN_PATH + '?reason=required&next=' + encodeURIComponent(location.pathname + location.search));
  }

  // ── Every same-site API call carries the login token automatically ────────
  var nativeFetch = window.fetch ? window.fetch.bind(window) : null;
  if (nativeFetch) {
    window.fetch = function (input, init) {
      var isApi = false;
      try {
        var url = new URL(typeof input === 'string' ? input : (input && input.url) || '', location.href);
        isApi = url.origin === location.origin && url.pathname.indexOf('/api/') === 0;
        var token = isApi && store() ? store().getItem('ielts_auth_token') : null;
        if (token) {
          var headers = new Headers((init && init.headers) || (input instanceof Request ? input.headers : undefined));
          if (!headers.has('Authorization')) {
            headers.set('Authorization', 'Bearer ' + token);
            init = Object.assign({}, init || {}, { headers: headers });
          }
        }
      } catch (e) { /* fall through to a plain request */ }
      return nativeFetch(input, init).then(function (res) {
        // Session ended while the page was open (revoked / expired)
        if (isApi && res.status === 401 && isProtected) endExpiredSession();
        return res;
      });
    };
  }

  // ── Landing page: signed-out visitors are sent to login on any click into the site
  function clickNeedsAccount(el) {
    if (el.closest('[data-public]')) return false;
    var onclick = el.getAttribute('onclick') || '';
    // Menus, theme switch, modals closing and in-page scrolling stay usable
    if (/toggleMobileNav|closeMobileNav|toggleTheme|scrollIntoView|close[A-Z]\w*\(/.test(onclick)) return false;
    if (el.hasAttribute('aria-expanded') || el.hasAttribute('aria-controls')) return false;
    if (el.tagName === 'A' && !onclick) {
      var href = el.getAttribute('href') || '';
      if (!href || href.charAt(0) === '#' || /^(mailto:|tel:|javascript:)/i.test(href)) return false;
      var u;
      try { u = new URL(href, location.href); } catch (e) { return false; }
      var ownSite = u.origin === location.origin || /(^|\.)ieltslab\.io$/.test(u.hostname);
      if (!ownSite) return false;                                  // social links etc.
      if (u.pathname === location.pathname && u.hash) return false; // same-page anchor
      return !isPublicPath(u.pathname);
    }
    return true; // any other button / clickable element
  }

  function nextFor(el) {
    var href = el.tagName === 'A' ? el.getAttribute('href') : null;
    var m = (el.getAttribute('onclick') || '').match(/location\.href\s*=\s*['"]([^'"]+)['"]/);
    var target = href || (m && m[1]);
    if (!target) return null;
    try {
      var u = new URL(target, location.href);
      return /(^|\.)ieltslab\.io$/.test(u.hostname) || u.origin === location.origin ? u.pathname + u.search : null;
    } catch (e) { return null; }
  }

  if (gateClicks) {
    document.addEventListener('click', function (e) {
      if (isSignedIn()) return;
      var el = e.target.closest && e.target.closest('a, button, [onclick], [role="button"], input[type="submit"]');
      if (!el || !clickNeedsAccount(el)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      goToLogin(nextFor(el));
    }, true);
  }

  // Resolves to true (valid), false (expired → handled) or null (couldn't check).
  function validateSession() {
    var ls = store();
    if (!ls || !ls.getItem('ielts_session')) return Promise.resolve(false);
    var token = ls.getItem('ielts_auth_token');
    if (!token) { endExpiredSession(); return Promise.resolve(false); }
    return (nativeFetch || fetch)('/api/auth/me', { headers: { Authorization: 'Bearer ' + token } })
      .then(function (r) {
        if (r.status === 401) { endExpiredSession(); return false; }
        return r.ok ? true : null;
      })
      .catch(function () { return null; }); // offline: don't sign the user out
  }

  // Back/forward cache can show a protected page after logout: re-check on show.
  window.addEventListener('pageshow', function (e) {
    if (e.persisted && isProtected && !(store() && store().getItem('ielts_session'))) {
      window.location.replace(loginUrl());
    }
  });

  window.IELTSAuth = {
    logout: logout,
    restoreUserData: restoreUserData,
    clearLocalSession: clearLocalSession,
    validateSession: validateSession,
  };

  // Check the session once per page load (skipped on the login page itself)
  if (location.pathname.indexOf(LOGIN_PATH) === -1) validateSession();
})();
