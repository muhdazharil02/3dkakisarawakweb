/* Shared navbar & site chrome interactions:
   - Crisp SVG cart icon + live cart badge sync
   - Remove "All 3D Printers" from 3D Printers dropdown & mobile menu
   - Enhanced Filament dropdown pointing to filament.html (PLA, PETG, ABS/ASA, TPU)
   - Live Topnote sync from Firestore settings/site
   - Live Footer Terms & Policies / Company tabs & page overrides from Firestore settings/pages
   - Updated business contact (3dkakisarawak@gmail.com, 018-2868038, WhatsApp) */
(function () {
  'use strict';

  var SETTINGS_KEY = '3dkaki-site-settings';
  var PAGES_KEY = '3dkaki-site-pages';
  var FIRESTORE_BASE =
    'https://firestore.googleapis.com/v1/projects/dkakisarawak/databases/(default)/documents/settings/';

  var CART_SVG =
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<circle cx="9" cy="20" r="1.6"></circle>' +
    '<circle cx="18" cy="20" r="1.6"></circle>' +
    '<path d="M2 3h3l2.4 12.2a1.8 1.8 0 0 0 1.8 1.4h8.6a1.8 1.8 0 0 0 1.7-1.3L21 7H6"></path>' +
    '</svg>';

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

  var origSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) {
    origSetItem.apply(this, arguments);
    if (key === '3dkaki-cart') updateCartBadge();
  };
  window.addEventListener('storage', function (e) {
    if (e.key === '3dkaki-cart') updateCartBadge();
  });

  function decodeFsValue(val) {
    if (!val || typeof val !== 'object') return null;
    if ('stringValue' in val) return val.stringValue;
    if ('booleanValue' in val) return val.booleanValue;
    if ('integerValue' in val) return Number(val.integerValue);
    if ('doubleValue' in val) return Number(val.doubleValue);
    if ('nullValue' in val) return null;
    if ('arrayValue' in val) {
      return ((val.arrayValue && val.arrayValue.values) || []).map(decodeFsValue);
    }
    if ('mapValue' in val) {
      var obj = {};
      var fields = (val.mapValue && val.mapValue.fields) || {};
      Object.keys(fields).forEach(function (k) {
        obj[k] = decodeFsValue(fields[k]);
      });
      return obj;
    }
    return null;
  }

  function decodeFsDoc(doc) {
    if (!doc || !doc.fields) return null;
    var out = {};
    Object.keys(doc.fields).forEach(function (k) {
      out[k] = decodeFsValue(doc.fields[k]);
    });
    return out;
  }

  // Expose helper for other customer pages (index.html, info.html, filament.html)
  window.AppFirestorePublic = {
    fetchSettingsDoc: function (docId) {
      if (typeof fetch !== 'function') return Promise.resolve(null);
      return fetch(FIRESTORE_BASE + encodeURIComponent(docId))
        .then(function (r) {
          return r.ok ? r.json() : null;
        })
        .then(decodeFsDoc)
        .catch(function () {
          return null;
        });
    },
  };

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
    try {
      var cached = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
      if (cached) applyTopnote(cached);
    } catch (e) {}

    window.AppFirestorePublic.fetchSettingsDoc('site').then(function (parsed) {
      if (!parsed) return;
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(parsed));
      } catch (e) {}
      applyTopnote(parsed);
    });
  }

  function upgradeNavMarkup() {
    // 1. Replace old club symbol cart icon with crisp SVG shopping cart icon
    var cartBtn = document.querySelector('header.nav .cartbtn');
    if (cartBtn) {
      var currentCount = (document.querySelector('#cart-count') || {}).textContent || '0';
      cartBtn.innerHTML = CART_SVG + '<span id="cart-count">' + currentCount + '</span>';
    }

    // 2. Remove "All 3D Printers" from desktop & mobile 3D Printers dropdowns
    document.querySelectorAll('header.nav .submenu a, #mobile-drawer .m-sub a').forEach(function (a) {
      if (a.textContent.trim().toLowerCase() === 'all 3d printers') {
        a.remove();
      }
    });

    // 3. Upgrade Filament dropdown to point to the full Bambu Lab-style Filament Storefront
    document.querySelectorAll('header.nav .navitem').forEach(function (item) {
      var topLink = item.querySelector(':scope > a');
      if (topLink && topLink.textContent.trim().toLowerCase() === 'filament') {
        topLink.setAttribute('href', 'filament.html');
        var sub = item.querySelector(':scope > .submenu');
        if (sub) {
          sub.innerHTML =
            '<a href="filament.html">All Filaments (PLA / PETG / ABS / TPU)</a>' +
            '<div class="nested-parent"><a href="filament.html?family=PLA">PLA Series</a>' +
            '<div class="submenu nested-menu">' +
            '<a href="filament.html?family=PLA&type=pla-basic">PLA Basic</a>' +
            '<a href="filament.html?family=PLA&type=pla-matte">PLA Matte</a>' +
            '<a href="filament.html?family=PLA&type=pla-silk-plus">PLA Silk+</a>' +
            '<a href="filament.html?family=PLA&type=pla-tough-plus">PLA Tough+</a>' +
            '<a href="filament.html?family=PLA&type=pla-metal">PLA Metal</a>' +
            '<a href="filament.html?family=PLA&type=pla-sparkle">PLA Sparkle</a>' +
            '<a href="filament.html?family=PLA&type=pla-glow">PLA Glow</a>' +
            '<a href="filament.html?family=PLA&type=pla-wood">PLA Wood</a>' +
            '<a href="filament.html?family=PLA&type=pla-cf">PLA-CF</a>' +
            '<a href="filament.html?family=PLA">View All 14 PLA Types →</a>' +
            '</div></div>' +
            '<div class="nested-parent"><a href="filament.html?family=PETG">PETG Series</a>' +
            '<div class="submenu nested-menu">' +
            '<a href="filament.html?family=PETG&type=petg-hf">PETG HF</a>' +
            '<a href="filament.html?family=PETG&type=petg-basic">PETG Basic</a>' +
            '<a href="filament.html?family=PETG&type=petg-translucent">PETG Translucent</a>' +
            '<a href="filament.html?family=PETG&type=petg-cf">PETG-CF</a>' +
            '</div></div>' +
            '<div class="nested-parent"><a href="filament.html?family=ABS%2FASA">ABS / ASA Series</a>' +
            '<div class="submenu nested-menu">' +
            '<a href="filament.html?family=ABS%2FASA&type=abs">ABS</a>' +
            '<a href="filament.html?family=ABS%2FASA&type=abs-gf">ABS-GF</a>' +
            '<a href="filament.html?family=ABS%2FASA&type=asa">ASA</a>' +
            '<a href="filament.html?family=ABS%2FASA&type=asa-aero">ASA Aero</a>' +
            '<a href="filament.html?family=ABS%2FASA&type=asa-cf">ASA-CF</a>' +
            '</div></div>' +
            '<div class="nested-parent"><a href="filament.html?family=TPU">TPU Series</a>' +
            '<div class="submenu nested-menu">' +
            '<a href="filament.html?family=TPU&type=tpu-95a-hf">TPU 95A HF</a>' +
            '<a href="filament.html?family=TPU&type=tpu-for-ams">TPU for AMS</a>' +
            '<a href="filament.html?family=TPU&type=tpu-85a-90a">TPU 85A / 90A</a>' +
            '</div></div>' +
            '<a href="filament-guide.html">Filament Guide</a>';
        }
      }
    });

    // Mobile drawer Filament group update
    document.querySelectorAll('#mobile-drawer .m-group').forEach(function (grp) {
      var sum = grp.querySelector('summary');
      if (sum && sum.textContent.trim().toLowerCase() === 'filament') {
        var sub = grp.querySelector('.m-sub');
        if (sub) {
          sub.innerHTML =
            '<a href="filament.html">All Filaments</a>' +
            '<a href="filament.html?family=PLA">PLA Series (14 types)</a>' +
            '<a href="filament.html?family=PETG">PETG Series (4 types)</a>' +
            '<a href="filament.html?family=ABS%2FASA">ABS / ASA Series (5 types)</a>' +
            '<a href="filament.html?family=TPU">TPU Series (3 types)</a>' +
            '<a href="filament-guide.html">Filament Guide</a>';
        }
      }
    });
  }

  function upgradeFooterContact() {
    var footer = document.querySelector('footer.site-footer');
    if (!footer) return;
    var firstCol = footer.querySelector('.sf-grid > div:first-child');
    if (firstCol) {
      var meta = firstCol.querySelector('.sf-meta');
      if (meta) {
        meta.innerHTML =
          'Kuching, Sarawak · Serving Sarawak &amp; Malaysia<br>' +
          'Email: <a href="mailto:3dkakisarawak@gmail.com" style="color:#ea580c;font-weight:600">3dkakisarawak@gmail.com</a><br>' +
          'Phone / WhatsApp: <a href="tel:0182868038" style="color:#000;font-weight:600">018-2868038</a>';
      }
      var cta = firstCol.querySelector('.sf-cta');
      if (cta && !firstCol.querySelector('.sf-wa-btn')) {
        var wa = document.createElement('a');
        wa.className = 'sf-cta sf-wa-btn';
        wa.href = 'https://wa.me/60182868038';
        wa.target = '_blank';
        wa.rel = 'noopener';
        wa.style.marginLeft = '8px';
        wa.style.background = '#f97316';
        wa.style.color = '#ffffff';
        wa.textContent = 'WhatsApp 018-2868038';
        cta.insertAdjacentElement('afterend', wa);
      }
    }

    // Update footer Shop -> Filament link to filament.html
    footer.querySelectorAll('.sf-col a').forEach(function (a) {
      if (a.textContent.trim().toLowerCase() === 'filament') {
        a.setAttribute('href', 'filament.html');
      }
    });
  }

  function applyDynamicFooterPages(pagesData) {
    if (!pagesData || !Array.isArray(pagesData.items)) return;
    var footer = document.querySelector('footer.site-footer');
    if (!footer) return;

    var cols = footer.querySelectorAll('.sf-col');
    var termsCol = null;
    var companyCol = null;
    cols.forEach(function (col) {
      var h = col.querySelector('h3');
      if (!h) return;
      var t = h.textContent.trim().toLowerCase();
      if (t.indexOf('terms') !== -1) termsCol = col;
      if (t.indexOf('company') !== -1) companyCol = col;
    });

    function buildLinks(col, titleText, groupKey) {
      if (!col) return;
      var items = pagesData.items.filter(function (p) {
        return p.group === groupKey && p.visible !== false;
      });
      if (!items.length) return;
      var html = '<h3>' + titleText + '</h3>';
      items.forEach(function (p) {
        var href = p.url || ('info.html?slug=' + encodeURIComponent(p.slug));
        var a = document.createElement('a');
        a.href = href;
        a.textContent = p.label || p.title || p.slug;
        html += a.outerHTML;
      });
      col.innerHTML = html;
    }

    buildLinks(termsCol, 'Terms &amp; Policies', 'terms');
    buildLinks(companyCol, 'Company', 'company');

    // If current page is an existing policy/company page with admin-edited content, apply override
    var currentFile = (window.location.pathname.split('/').pop() || '').toLowerCase();
    if (currentFile && currentFile !== 'info.html') {
      var match = pagesData.items.find(function (p) {
        return p.url && p.url.toLowerCase() === currentFile && p.customOverride;
      });
      if (match) {
        var h1 = document.querySelector('.info-hero h1');
        var sub = document.querySelector('.info-hero p');
        var main = document.querySelector('.info-main');
        if (h1 && match.title) h1.textContent = match.title;
        if (sub && match.subtitle) sub.textContent = match.subtitle;
        if (main && match.content) {
          main.innerHTML = '<section class="info-section">' + match.content + '</section>';
        }
      }
    }
  }

  function loadDynamicPages() {
    try {
      var cached = JSON.parse(localStorage.getItem(PAGES_KEY) || 'null');
      if (cached) applyDynamicFooterPages(cached);
    } catch (e) {}

    window.AppFirestorePublic.fetchSettingsDoc('pages').then(function (data) {
      if (!data || !Array.isArray(data.items)) return;
      try {
        localStorage.setItem(PAGES_KEY, JSON.stringify(data));
      } catch (e) {}
      applyDynamicFooterPages(data);
    });
  }

  function initNav() {
    upgradeNavMarkup();
    upgradeFooterContact();
    updateCartBadge();
    loadTopnote();
    loadDynamicPages();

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
