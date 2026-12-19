/**
 * Firebase Configuration for 3DKaki Sarawak (Customer + Admin Side)
 *
 * Setup steps:
 * 1. Go to https://console.firebase.google.com/ -> Create/open your project.
 * 2. Add a Web App (</>) and copy your firebaseConfig values below.
 * 3. Enable "Firestore Database" and paste the rules from firestore.rules.
 * 4. Enable "Authentication -> Sign-in method -> Email/Password" and create
 *    your Admin user account (customers do NOT need to log in).
 *
 * Until real credentials are pasted below, the site automatically runs in
 * local fallback mode (localStorage) so nothing breaks during local testing.
 */
(function (global) {
  'use strict';

  var FIREBASE_CONFIG = {
    apiKey: 'AIzaSyC_kLjNnQn_7derhk4NZyUHtPuxTX7kXA4',
    authDomain: 'dkakisarawak.firebaseapp.com',
    projectId: 'dkakisarawak',
    storageBucket: 'dkakisarawak.firebasestorage.app',
    messagingSenderId: '863818431893',
    appId: '1:863818431893:web:49e0cf89b81aa670cf0a9c',
    measurementId: 'G-GF5VC0SQCD',
  };

  function isConfigured(cfg) {
    if (!cfg || !cfg.apiKey || !cfg.projectId) return false;
    return (
      String(cfg.apiKey).indexOf('YOUR_') === -1 &&
      String(cfg.projectId).indexOf('YOUR_') === -1
    );
  }

  var AppFirebase = (global.AppFirebase = {
    config: FIREBASE_CONFIG,
    enabled: false,
    app: null,
    db: null,
    auth: null,
    initError: null,
  });

  if (isConfigured(FIREBASE_CONFIG) && typeof global.firebase !== 'undefined') {
    try {
      AppFirebase.app =
        global.firebase.apps && global.firebase.apps.length
          ? global.firebase.app()
          : global.firebase.initializeApp(FIREBASE_CONFIG);
      AppFirebase.db =
        typeof global.firebase.firestore === 'function'
          ? global.firebase.firestore()
          : null;
      AppFirebase.auth =
        typeof global.firebase.auth === 'function'
          ? global.firebase.auth()
          : null;
      AppFirebase.enabled = !!AppFirebase.db;
    } catch (err) {
      AppFirebase.initError = err && err.message ? err.message : String(err);
      AppFirebase.enabled = false;
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
