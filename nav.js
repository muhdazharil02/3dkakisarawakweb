/* Shared navbar interactions: cart badge sync, dropdown keyboard/touch, mobile drawer */
(function () {
  function updateCartBadge() {
    var badge = document.querySelector('#cart-count');
    if (!badge) return;
    try {
      var cart = JSON.parse(localStorage.getItem('3dkaki-cart') || '{}');
      var count = Object.keys(cart).reduce(function (sum, k) {
        return sum + (Number(cart[k]) || 0);
      }, 0);
      badge.textContent = String(count);
    } catch (e) {
      badge.textContent = '0';
    }
  }

  // Keep badge synced whenever localStorage['3dkaki-cart'] changes in this or another tab
  var origSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) {
    origSetItem.apply(this, arguments);
    if (key === '3dkaki-cart') updateCartBadge();
  };
  window.addEventListener('storage', function (e) {
    if (e.key === '3dkaki-cart') updateCartBadge();
  });

  var SETTINGS_KEY = '3dkaki-site-settings';
  var FIRESTORE_SETTINGS_URL =
    'https://firestore.googleapis.com/v1/projects/dkakisarawak/databases/(default)/documents/settings/site';

  function applyTopnote(cfg) {
    var bar = document.querySelector('#site-topnote') || document.querySelector('.topnote');
    if (!bar || !cfg) return;
    if (cfg.topnoteVisible === false) {
      bar.classList.add('is-hidden');
      return;
    }
    bar.classList.remove('is-hidden');
    var textEl = bar.querySelector('.topnote-text');
    var linkEl = bar.querySelector('.topnote-link');
    if (textEl && typeof cfg.topnoteText === 'string' && cfg.topnoteText.trim()) {
      textEl.textContent = cfg.topnoteText.trim();
    }
    if (linkEl) {
      var lText = typeof cfg.topnoteLinkText === 'string' ? cfg.topnoteLinkText.trim() : '';
      var lUrl = typeof cfg.topnoteLinkUrl === 'string' ? cfg.topnoteLinkUrl.trim() : '';
      if (lText && lUrl) {
        linkEl.textContent = lText;
        linkEl.setAttribute('href', lUrl);
        linkEl.style.display = '';
      } else if (typeof cfg.topnoteLinkText === 'string' && !lText) {
        linkEl.style.display = 'none';
      }
    }
  }

  function loadTopnote() {
    // 1. Apply cached settings immediately
    try {
      var cached = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
      if (cached) applyTopnote(cached);
    } catch (e) {}

    // 2. Fetch live settings from Firestore REST API (works on all pages without loading Firebase SDK)
    if (typeof fetch === 'function') {
      fetch(FIRESTORE_SETTINGS_URL)
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (doc) {
          if (!doc || !doc.fields) return;
          var f = doc.fields;
          var parsed = {
            topnoteText: f.topnoteText && f.topnoteText.stringValue != null ? f.topnoteText.stringValue : undefined,
            topnoteLinkText: f.topnoteLinkText && f.topnoteLinkText.stringValue != null ? f.topnoteLinkText.stringValue : undefined,
            topnoteLinkUrl: f.topnoteLinkUrl && f.topnoteLinkUrl.stringValue != null ? f.topnoteLinkUrl.stringValue : undefined,
            topnoteVisible: f.topnoteVisible && typeof f.topnoteVisible.booleanValue === 'boolean' ? f.topnoteVisible.booleanValue : true,
          };
          try {
            localStorage.setItem(SETTINGS_KEY, JSON.stringify(parsed));
          } catch (e) {}
          applyTopnote(parsed);
        })
        .catch(function () {});
    }
  }

  function initNav() {
    updateCartBadge();
    loadTopnote();

    // Search button: focus #search if on a searchable page, else go to store
    var searchBtn = document.querySelector('header.nav .search');
    if (searchBtn) {
      searchBtn.addEventListener('click', function () {
        var input = document.querySelector('#search');
        if (input) {
          input.scrollIntoView({ behavior: 'smooth', block: 'center' });
          input.focus();
        } else {
          window.location.href = 'store.html#products';
        }
      });
    }

    // Cart button: open drawer on store.html, else navigate to store.html#cart
    var cartBtn = document.querySelector('header.nav .cartbtn');
    var cartDrawer = document.querySelector('aside.drawer');
    var cartShade = document.querySelector('.shade');
    if (cartBtn && !cartDrawer) {
      cartBtn.addEventListener('click', function () {
        window.location.href = 'store.html#cart';
      });
    }
    if (cartDrawer && cartShade && window.location.hash === '#cart') {
      cartDrawer.classList.add('open');
      cartShade.classList.add('open');
    }

    // Mobile drawer toggle
    var toggleBtn = document.querySelector('header.nav .mobile-toggle');
    var drawer = document.querySelector('#mobile-drawer');
    if (toggleBtn && drawer) {
      toggleBtn.addEventListener('click', function () {
        var isOpen = drawer.classList.toggle('open');
        toggleBtn.setAttribute('aria-expanded', String(isOpen));
        toggleBtn.textContent = isOpen ? '✕' : '☰';
      });
      drawer.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', function () {
          drawer.classList.remove('open');
          toggleBtn.setAttribute('aria-expanded', 'false');
          toggleBtn.textContent = '☰';
        });
      });
    }

    // Close dropdowns / mobile drawer on Escape
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        document.querySelectorAll('header.nav .navitem.open').forEach(function (el) {
          el.classList.remove('open');
        });
        if (drawer && drawer.classList.contains('open')) {
          drawer.classList.remove('open');
          if (toggleBtn) {
            toggleBtn.setAttribute('aria-expanded', 'false');
            toggleBtn.textContent = '☰';
          }
        }
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNav);
  } else {
    initNav();
  }
})();
