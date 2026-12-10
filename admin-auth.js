/**
 * Simple Admin-Only Login Module (Local / Static Hosting)
 *
 * Protects admin.html only — customers never need to log in.
 * Replace verifyCredentials() with a backend auth API when moving to production.
 */
(function (global) {
  'use strict';

  var AdminAuth = (global.AdminAuth = global.AdminAuth || {});
  var SESSION_KEY = '3dkaki-admin-session';

  // Local admin credentials (easy to change or replace with server auth later)
  var ADMIN_USER = 'admin';
  var ADMIN_PASS = '3dkaki2026';

  AdminAuth.isAuthenticated = function () {
    try {
      var raw = sessionStorage.getItem(SESSION_KEY);
      if (!raw) return false;
      var data = JSON.parse(raw);
      return !!(data && data.authenticated && data.username === ADMIN_USER);
    } catch (e) {
      return false;
    }
  };

  AdminAuth.login = function (username, password) {
    var u = String(username || '').trim();
    var p = String(password || '');
    if (u === ADMIN_USER && p === ADMIN_PASS) {
      sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify({
          authenticated: true,
          username: u,
          loggedInAt: new Date().toISOString(),
        })
      );
      return { ok: true, error: null };
    }
    return { ok: false, error: 'Invalid admin username or password.' };
  };

  AdminAuth.logout = function () {
    sessionStorage.removeItem(SESSION_KEY);
  };
})(typeof window !== 'undefined' ? window : globalThis);
