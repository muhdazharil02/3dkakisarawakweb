/**
 * Admin-Only Authentication Module (Firebase Auth + Local Fallback)
 *
 * - When Firebase is configured in firebase-config.js:
 *   Uses Firebase Authentication (Email & Password) for Admin access.
 * - When Firebase is not yet configured:
 *   Falls back to local session login (admin / 3dkaki2026) for local testing.
 * - Customers NEVER need to log in.
 */
(function (global) {
  'use strict';

  var AdminAuth = (global.AdminAuth = global.AdminAuth || {});
  var SESSION_KEY = '3dkaki-admin-session';
  var LOCAL_USER = 'admin';
  var LOCAL_PASS = '3dkaki2026';

  function getAuth() {
    return global.AppFirebase && global.AppFirebase.enabled && global.AppFirebase.auth
      ? global.AppFirebase.auth
      : null;
  }

  AdminAuth.isFirebaseMode = function () {
    return !!getAuth();
  };

  AdminAuth.getCurrentUser = function () {
    var auth = getAuth();
    if (auth) {
      return auth.currentUser ? { email: auth.currentUser.email, uid: auth.currentUser.uid } : null;
    }
    try {
      var raw = sessionStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      return data && data.authenticated ? { email: data.username } : null;
    } catch (e) {
      return null;
    }
  };

  AdminAuth.isAuthenticated = function () {
    return !!AdminAuth.getCurrentUser();
  };

  AdminAuth.onAuthChange = function (callback) {
    var auth = getAuth();
    if (auth) {
      return auth.onAuthStateChanged(function (user) {
        callback(user ? { email: user.email, uid: user.uid } : null);
      });
    }
    callback(AdminAuth.getCurrentUser());
    return function () {};
  };

  AdminAuth.login = async function (identifier, password) {
    var id = String(identifier || '').trim();
    var pw = String(password || '');
    var auth = getAuth();

    if (auth) {
      try {
        var cred = await auth.signInWithEmailAndPassword(id, pw);
        return { ok: true, user: cred.user, error: null };
      } catch (err) {
        return {
          ok: false,
          user: null,
          error: (err && err.message) || 'Firebase sign-in failed. Check admin email and password.',
        };
      }
    }

    if (id === LOCAL_USER && pw === LOCAL_PASS) {
      sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify({
          authenticated: true,
          username: id,
          loggedInAt: new Date().toISOString(),
        })
      );
      return { ok: true, user: { email: id }, error: null };
    }
    return { ok: false, user: null, error: 'Invalid admin username or password.' };
  };

  AdminAuth.logout = async function () {
    var auth = getAuth();
    if (auth) {
      await auth.signOut();
      return;
    }
    sessionStorage.removeItem(SESSION_KEY);
  };
})(typeof window !== 'undefined' ? window : globalThis);
