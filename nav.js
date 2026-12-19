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
  var PRODUCTS_KEY = '3dkaki-products';
  var PROMOS_KEY = '3dkaki-promotions';
  var FIRESTORE_ROOT =
    'https://firestore.googleapis.com/v1/projects/dkakisarawak/databases/(default)/documents/';
  var FIRESTORE_BASE = FIRESTORE_ROOT + 'settings/';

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
  var __syncingCartPrices = false;
  Storage.prototype.setItem = function (key, value) {
    if (!__syncingCartPrices && key === '3dkaki-cart-prices' && window.AppPricing && window.AppPricing.normalizeCartPrices) {
      try {
        var parsedPrices = JSON.parse(value || '{}');
        var normalized = window.AppPricing.normalizeCartPrices(parsedPrices);
        value = JSON.stringify(normalized);
        arguments[1] = value;
      } catch (e) {}
    }
    origSetItem.apply(this, arguments);
    if (key === '3dkaki-cart') {
      updateCartBadge();
      if (!__syncingCartPrices && window.AppPricing && window.AppPricing.ensureCartHasLivePrices) {
        __syncingCartPrices = true;
        try {
          window.AppPricing.ensureCartHasLivePrices();
        } catch (e) {}
        __syncingCartPrices = false;
      }
    }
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
    fetchCollection: function (colName) {
      if (typeof fetch !== 'function') return Promise.resolve(null);
      return fetch(FIRESTORE_ROOT + encodeURIComponent(colName) + '?pageSize=200')
        .then(function (r) {
          return r.ok ? r.json() : null;
        })
        .then(function (data) {
          if (!data || !Array.isArray(data.documents)) return null;
          return data.documents.map(function (doc) {
            var decoded = decodeFsDoc(doc) || {};
            if (!decoded.id && doc.name) {
              decoded.id = doc.name.split('/').pop();
            }
            return decoded;
          });
        })
        .catch(function () {
          return null;
        });
    },
  };

  // ---------------- SITE-WIDE LIVE PRICE & PROMOTION SYNC ----------------
  (function () {
    var liveProducts = [];
    var livePromotions = [];
    var changeListeners = [];
    var applyingDom = false;

    function todayIso() {
      var d = new Date();
      return (
        d.getFullYear() +
        '-' +
        String(d.getMonth() + 1).padStart(2, '0') +
        '-' +
        String(d.getDate()).padStart(2, '0')
      );
    }

    function fmtRM(n, decimals) {
      var num = Number(n) || 0;
      return 'RM ' + num.toLocaleString('en-MY', {
        minimumFractionDigits: decimals ? 2 : (num % 1 === 0 ? 0 : 2),
        maximumFractionDigits: 2,
      });
    }

    function normKey(s) {
      return String(s || '')
        .toLowerCase()
        .replace(/[–—]/g, '-')
        .replace(/\s+/g, ' ')
        .trim();
    }

    function candidateKeys(rawName) {
      var k = normKey(rawName);
      if (!k) return [];
      var keys = [k];
      if (k.indexOf('bambu lab ') === 0) {
        keys.push(k.slice(10).trim());
      } else {
        keys.push('bambu lab ' + k);
      }
      // Map filament color SKUs (e.g. "Bambu Lab PLA Basic - Jade White (Refill)") to their catalog product
      var base = k.replace(/\s*\(refill\)\s*$/i, '').replace(/\s*\(spool\)\s*$/i, '').trim();
      var dashIdx = base.indexOf(' - ');
      if (dashIdx !== -1) base = base.slice(0, dashIdx).trim();
      var baseNoBrand = base.indexOf('bambu lab ') === 0 ? base.slice(10).trim() : base;
      if (baseNoBrand && keys.indexOf(baseNoBrand) === -1) keys.push(baseNoBrand);
      if (baseNoBrand && keys.indexOf(baseNoBrand + ' filament') === -1) keys.push(baseNoBrand + ' filament');
      return keys;
    }

    function hydrateFromCache() {
      try {
        var cp = JSON.parse(localStorage.getItem(PRODUCTS_KEY) || 'null');
        if (Array.isArray(cp) && cp.length) liveProducts = cp;
      } catch (e) {}
      try {
        var cpr = JSON.parse(localStorage.getItem(PROMOS_KEY) || 'null');
        if (cpr && Array.isArray(cpr.items)) livePromotions = cpr.items;
        else if (Array.isArray(cpr)) livePromotions = cpr;
      } catch (e) {}
    }

    function getActivePromos() {
      var today = todayIso();
      return livePromotions.filter(function (p) {
        if (!p || !p.active) return false;
        if (p.startDate && today < p.startDate) return false;
        if (p.endDate && today > p.endDate) return false;
        return true;
      });
    }

    function findProductRecord(name) {
      var cands = candidateKeys(name);
      for (var i = 0; i < liveProducts.length; i++) {
        var p = liveProducts[i];
        var pk = normKey(p.name);
        if (cands.indexOf(pk) !== -1) return p;
      }
      return null;
    }

    function resolve(name, fallbackPrice) {
      var isRefill = /\(refill\)/i.test(String(name || ''));
      var prod = findProductRecord(name);
      var reg =
        !isRefill && prod && typeof Number(prod.price) === 'number' && !isNaN(Number(prod.price)) && Number(prod.price) > 0
          ? Number(prod.price)
          : (typeof fallbackPrice === 'number' && !isNaN(fallbackPrice) ? fallbackPrice : 0);

      var cands = candidateKeys(name);
      var prodId = prod && prod.id ? String(prod.id).toLowerCase() : '';
      var activePromos = getActivePromos();
      var bestPromo = null;

      activePromos.forEach(function (promo) {
        (promo.items || []).forEach(function (it) {
          var matchId = prodId && it.productId && String(it.productId).toLowerCase() === prodId;
          var itKey = normKey(it.productName);
          var matchName = itKey && cands.indexOf(itKey) !== -1;
          if (!matchId && !matchName) return;
          var pPrice = Number(it.promoPrice);
          if (!(pPrice >= 0)) return;
          var baseOrig = Number(prod ? prod.price : it.originalPrice) || reg;
          // If it's a Refill spool, preserve the spool-vs-refill price savings proportionally
          var effectivePromoPrice = isRefill && baseOrig > pPrice && reg > 0
            ? Math.max(0, Math.round((reg - (baseOrig - pPrice)) * 100) / 100)
            : pPrice;
          if (!bestPromo || effectivePromoPrice < bestPromo.price) {
            bestPromo = {
              price: effectivePromoPrice,
              regularPrice: reg || baseOrig,
              badge: promo.badge || 'PROMO',
              promoName: promo.name || 'Promotion',
              endDate: promo.endDate || '',
            };
          }
        });
      });

      if (bestPromo) {
        var savings = Math.max(0, Math.round((bestPromo.regularPrice - bestPromo.price) * 100) / 100);
        return {
          price: bestPromo.price,
          regularPrice: bestPromo.regularPrice,
          hasPromo: bestPromo.price < bestPromo.regularPrice,
          badge: bestPromo.badge,
          promoName: bestPromo.promoName,
          endDate: bestPromo.endDate,
          savings: savings,
        };
      }

      return {
        price: reg,
        regularPrice: reg,
        hasPromo: false,
        badge: '',
        promoName: '',
        endDate: '',
        savings: 0,
      };
    }

    function parsePriceNumber(text) {
      var m = String(text || '').replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
      return m ? Number(m[1]) : 0;
    }

    function applyPriceToElement(priceEl, resolved, containerForBadge) {
      if (!priceEl || !resolved || !(resolved.price > 0)) return;
      if (resolved.hasPromo) {
        priceEl.innerHTML =
          '<span style="color:#ea580c;font-weight:800">' + fmtRM(resolved.price) + '</span> ' +
          '<span style="font-size:11px;color:#777;text-decoration:line-through;font-weight:500">' + fmtRM(resolved.regularPrice) + '</span>';
        if (containerForBadge) {
          if (getComputedStyle(containerForBadge).position === 'static') {
            containerForBadge.style.position = 'relative';
          }
          var pill = containerForBadge.querySelector('.app-promo-pill');
          if (!pill) {
            pill = document.createElement('span');
            pill.className = 'app-promo-pill';
            pill.style.cssText =
              'position:absolute;top:10px;left:10px;background:#f97316;color:#fff;font-size:10px;font-weight:800;padding:4px 8px;border-radius:4px;letter-spacing:.4px;text-transform:uppercase;z-index:3';
            containerForBadge.appendChild(pill);
          }
          pill.textContent = resolved.badge + (resolved.savings > 0 ? ' · SAVE ' + fmtRM(resolved.savings) : '');
        }
      } else {
        if (containerForBadge) {
          var oldPill = containerForBadge.querySelector('.app-promo-pill');
          if (oldPill) oldPill.remove();
        }
        // Only update text when we actually matched a live product override
        priceEl.textContent = fmtRM(resolved.price);
      }
    }

    function applyToDom() {
      if (applyingDom) return;
      applyingDom = true;
      try {
        // 1. Standard product cards across printers.html, a-series, p-series, x-series, h-series, ams, laser, co2, pla-*, petg-*, abs, tpu-*
        document.querySelectorAll('article.card').forEach(function (card) {
          var addBtn = card.querySelector('[data-add]');
          var titleEl = card.querySelector('.name, h3, h2');
          var priceEl = card.querySelector('.price');
          if (!priceEl) return;
          var name = (addBtn && addBtn.dataset.add) || (titleEl && titleEl.textContent.trim()) || '';
          if (!name) return;
          var fallback = (addBtn && Number(addBtn.dataset.price)) || Number(priceEl.dataset.basePrice) || parsePriceNumber(priceEl.textContent);
          if (!priceEl.dataset.basePrice && fallback > 0) priceEl.dataset.basePrice = String(fallback);
          var hasMatch = !!findProductRecord(name) || resolve(name, fallback).hasPromo;
          if (!hasMatch) return;
          var res = resolve(name, Number(priceEl.dataset.basePrice) || fallback);
          var photoWrap = card.querySelector('.art, .photo');
          applyPriceToElement(priceEl, res, photoWrap);
          if (addBtn && addBtn.hasAttribute('data-price')) {
            addBtn.dataset.price = String(res.price);
          }
        });

        // 2. Store Featured Printers cards
        document.querySelectorAll('.featured-card').forEach(function (fc) {
          if (fc.closest('#promotions')) return;
          var h3 = fc.querySelector('h3');
          var strong = fc.querySelector('strong');
          if (!h3 || !strong) return;
          var name = h3.textContent.trim();
          var fallback = Number(strong.dataset.basePrice) || parsePriceNumber(strong.textContent);
          if (!strong.dataset.basePrice && fallback > 0) strong.dataset.basePrice = String(fallback);
          var res = resolve(name, Number(strong.dataset.basePrice) || fallback);
          if (!findProductRecord(name) && !res.hasPromo) return;
          applyPriceToElement(strong, res, null);
        });

        // 3. Dedicated single-product detail pages (e.g. s1-3d-scanner.html)
        var detailMain = document.querySelector('main.product .details');
        if (detailMain) {
          var h1 = detailMain.querySelector('h1');
          var pEl = detailMain.querySelector('.price');
          if (h1 && pEl) {
            var pName = h1.textContent.trim();
            var fb = Number(pEl.dataset.basePrice) || parsePriceNumber(pEl.textContent);
            if (!pEl.dataset.basePrice && fb > 0) pEl.dataset.basePrice = String(fb);
            var r = resolve(pName, Number(pEl.dataset.basePrice) || fb);
            if (findProductRecord(pName) || r.hasPromo) {
              applyPriceToElement(pEl, r, document.querySelector('main.product .main-image'));
            }
          }
        }
      } finally {
        applyingDom = false;
      }
    }

    function normalizeCartPrices(pricesMap) {
      var out = Object.assign({}, pricesMap || {});
      Object.keys(out).forEach(function (sku) {
        var res = resolve(sku, Number(out[sku]) || 0);
        if ((findProductRecord(sku) || res.hasPromo) && res.price > 0) {
          out[sku] = res.price;
        }
      });
      return out;
    }

    function ensureCartHasLivePrices() {
      var cart = JSON.parse(localStorage.getItem('3dkaki-cart') || '{}');
      var prices = JSON.parse(localStorage.getItem('3dkaki-cart-prices') || '{}');
      var changed = false;
      Object.keys(cart).forEach(function (sku) {
        if (!(Number(cart[sku]) > 0)) return;
        var res = resolve(sku, Number(prices[sku]) || 0);
        if ((findProductRecord(sku) || res.hasPromo) && res.price > 0 && prices[sku] !== res.price) {
          prices[sku] = res.price;
          changed = true;
        }
      });
      if (changed) {
        origSetItem.call(localStorage, '3dkaki-cart-prices', JSON.stringify(prices));
      }
    }

    function notifyAll() {
      applyToDom();
      changeListeners.forEach(function (fn) {
        try { fn(); } catch (e) {}
      });
    }

    hydrateFromCache();

    window.AppPricing = {
      resolve: resolve,
      fmtRM: fmtRM,
      applyToDom: applyToDom,
      normalizeCartPrices: normalizeCartPrices,
      ensureCartHasLivePrices: ensureCartHasLivePrices,
      getProducts: function () { return liveProducts.slice(); },
      getPromotions: function () { return livePromotions.slice(); },
      onChange: function (fn) {
        if (typeof fn === 'function') {
          changeListeners.push(fn);
          fn();
        }
      },
      refresh: function () {
        hydrateFromCache();
        notifyAll();
        Promise.all([
          window.AppFirestorePublic.fetchCollection('products'),
          window.AppFirestorePublic.fetchSettingsDoc('promotions'),
        ]).then(function (results) {
          var fetchedProds = results[0];
          var fetchedPromos = results[1];
          var updated = false;
          if (Array.isArray(fetchedProds) && fetchedProds.length) {
            liveProducts = fetchedProds;
            try { origSetItem.call(localStorage, PRODUCTS_KEY, JSON.stringify(fetchedProds)); } catch (e) {}
            updated = true;
          }
          if (fetchedPromos && Array.isArray(fetchedPromos.items)) {
            livePromotions = fetchedPromos.items;
            try { origSetItem.call(localStorage, PROMOS_KEY, JSON.stringify({ items: fetchedPromos.items })); } catch (e) {}
            updated = true;
          }
          if (updated) {
            __syncingCartPrices = true;
            try { ensureCartHasLivePrices(); } catch (e) {}
            __syncingCartPrices = false;
            notifyAll();
          }
        });
      },
    };
  })();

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

    // 2b. Ensure 3D Printers & Support dropdowns include Compare Printers, Help Me Choose, Track Order & Custom 3D Printing
    document.querySelectorAll('header.nav .navitem').forEach(function (item) {
      var topLink = item.querySelector(':scope > a');
      var sub = item.querySelector(':scope > .submenu');
      if (!topLink || !sub) return;
      var label = topLink.textContent.trim().toLowerCase();
      if (label === '3d printers') {
        if (!sub.querySelector('a[href="compare-printers.html"]')) {
          sub.insertAdjacentHTML('beforeend', '<a href="compare-printers.html">Compare Printers</a>');
        }
        if (!sub.querySelector('a[href="printer-quiz.html"]')) {
          sub.insertAdjacentHTML('beforeend', '<a href="printer-quiz.html">Help Me Choose Quiz</a>');
        }
      } else if (label === 'support') {
        if (!sub.querySelector('a[href="track-order.html"]')) {
          sub.insertAdjacentHTML('beforeend', '<a href="track-order.html">Track Your Order</a>');
        }
        if (!sub.querySelector('a[href="printing-service.html"]')) {
          sub.insertAdjacentHTML('beforeend', '<a href="printing-service.html">Custom 3D Printing Service</a>');
        }
        var contactLink = sub.querySelector('a[href="index.html#footer"]');
        if (contactLink) contactLink.setAttribute('href', 'contact-us.html');
      }
    });

    document.querySelectorAll('#mobile-drawer .m-group').forEach(function (grp) {
      var sum = grp.querySelector('summary');
      var sub = grp.querySelector('.m-sub');
      if (!sum || !sub) return;
      var label = sum.textContent.trim().toLowerCase();
      if (label === '3d printers') {
        if (!sub.querySelector('a[href="compare-printers.html"]')) {
          sub.insertAdjacentHTML('beforeend', '<a href="compare-printers.html">Compare Printers</a>');
        }
        if (!sub.querySelector('a[href="printer-quiz.html"]')) {
          sub.insertAdjacentHTML('beforeend', '<a href="printer-quiz.html">Help Me Choose Quiz</a>');
        }
      } else if (label === 'support') {
        if (!sub.querySelector('a[href="track-order.html"]')) {
          sub.insertAdjacentHTML('beforeend', '<a href="track-order.html">Track Your Order</a>');
        }
        if (!sub.querySelector('a[href="printing-service.html"]')) {
          sub.insertAdjacentHTML('beforeend', '<a href="printing-service.html">Custom 3D Printing Service</a>');
        }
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

  var SOCIAL_ICONS = {
    facebook:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.6c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.4H7.5v3.2h2.7V22h3.3z"/></svg>',
    instagram:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2c3.2 0 3.6 0 4.9.1 1.2.1 1.9.3 2.3.5.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.4 1.1.5 2.3.1 1.3.1 1.7.1 4.9s0 3.6-.1 4.9c-.1 1.2-.3 1.9-.5 2.3-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1.1.4-2.3.5-1.3.1-1.7.1-4.9.1s-3.6 0-4.9-.1c-1.2-.1-1.9-.3-2.3-.5-.6-.2-1-.5-1.4-.9-.4-.4-.7-.8-.9-1.4-.2-.4-.4-1.1-.5-2.3-.1-1.3-.1-1.7-.1-4.9s0-3.6.1-4.9c.1-1.2.3-1.9.5-2.3.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1.1-.4 2.3-.5 1.3-.1 1.7-.1 4.9-.1m0-2.2C8.7 0 8.3 0 7 .1 5.7.1 4.8.4 4 .7c-.8.3-1.5.7-2.2 1.4C1.1 2.8.7 3.5.4 4.3.1 5.1-.1 6 0 7.3 0 8.6 0 9 0 12.3s0 3.7.1 5c.1 1.3.3 2.2.6 3 .3.8.7 1.5 1.4 2.2.7.7 1.4 1.1 2.2 1.4.8.3 1.7.5 3 .6 1.3.1 1.7.1 5 .1s3.7 0 5-.1c1.3-.1 2.2-.3 3-.6.8-.3 1.5-.7 2.2-1.4.7-.7 1.1-1.4 1.4-2.2.3-.8.5-1.7.6-3 .1-1.3.1-1.7.1-5s0-3.7-.1-5c-.1-1.3-.3-2.2-.6-3-.3-.8-.7-1.5-1.4-2.2C21.2 1.4 20.5 1 19.7.7c-.8-.3-1.7-.5-3-.6C15.4 0 15 0 12 0zm0 5.8A6.2 6.2 0 1 0 18.2 12 6.2 6.2 0 0 0 12 5.8zm0 10.2A4 4 0 1 1 16 12a4 4 0 0 1-4 4zm6.4-11.8a1.4 1.4 0 1 0 1.4 1.4 1.4 1.4 0 0 0-1.4-1.4z"/></svg>',
    tiktok:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.6 6.7a4.8 4.8 0 0 1-3.8-4.5h-3.1v13.2a2.8 2.8 0 1 1-2-2.7V9.5a5.9 5.9 0 1 0 5.1 5.9V8.7a7.8 7.8 0 0 0 4.6 1.5V7.1c-.3 0-.6-.2-.8-.4z"/></svg>',
    youtube:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.6 31.6 0 0 0 24 12a31.6 31.6 0 0 0-.5-5.8zM9.6 15.6V8.4L15.9 12l-6.3 3.6z"/></svg>',
    whatsapp:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.04 2a9.9 9.9 0 0 0-8.57 14.85L2 22l5.3-1.39A9.9 9.9 0 1 0 12.04 2zm5.8 14.01c-.25.7-1.43 1.34-1.99 1.42-.51.07-1.15.1-1.85-.12-.43-.14-.98-.32-1.68-.62-2.96-1.28-4.89-4.27-5.04-4.47-.14-.2-1.2-1.6-1.2-3.05s.76-2.16 1.03-2.46c.27-.3.59-.37.78-.37h.57c.18 0 .43-.07.67.51.25.6.84 2.06.91 2.21.08.15.13.33.02.53-.1.2-.15.33-.3.5-.15.18-.32.39-.45.53-.15.15-.3.31-.13.61.18.3.78 1.29 1.68 2.09 1.15 1.03 2.12 1.35 2.42 1.5.3.15.48.13.65-.08.18-.2.75-.87.95-1.17.2-.3.4-.25.67-.15.27.1 1.73.82 2.03.97.3.15.5.22.57.35.08.12.08.73-.17 1.43z"/></svg>',
  };

  function upgradeFooterContact() {
    var footer = document.querySelector('footer.site-footer');
    if (!footer) return;
    var firstCol = footer.querySelector('.sf-grid > div:first-child');
    if (firstCol) {
      if (!firstCol.querySelector('.sf-dealer-badge')) {
        var brandEl = firstCol.querySelector('.sf-brand');
        var badge = document.createElement('div');
        badge.className = 'sf-dealer-badge';
        badge.textContent = '★ Bambu Lab Authorized Dealer in Malaysia';
        var reg = document.createElement('p');
        reg.className = 'sf-company-reg';
        reg.textContent = 'Cerdas Wira Sdn. Bhd. 202401021664 (1567513-P)';
        if (brandEl) {
          brandEl.insertAdjacentElement('afterend', reg);
          brandEl.insertAdjacentElement('afterend', badge);
        }
      }

      var meta = firstCol.querySelector('.sf-meta');
      if (meta) {
        meta.innerHTML =
          'Kuching, Sarawak · Serving Sarawak &amp; Malaysia<br>' +
          'Email: <a href="mailto:hello@3dkaki.com" style="color:#ea580c;font-weight:700">hello@3dkaki.com</a><br>' +
          'Phone / WhatsApp: <a href="tel:0182868038" style="color:#000;font-weight:700">018-2868038</a>';
      }

      var cta = firstCol.querySelector('.sf-cta');
      if (cta && !firstCol.querySelector('.sf-cta-row')) {
        var row = document.createElement('div');
        row.className = 'sf-cta-row';
        cta.parentNode.insertBefore(row, cta);
        row.appendChild(cta);
        var wa = document.createElement('a');
        wa.className = 'sf-cta sf-wa-btn';
        wa.href = 'https://wa.me/60182868038';
        wa.target = '_blank';
        wa.rel = 'noopener';
        wa.textContent = 'WhatsApp 018-2868038';
        row.appendChild(wa);
      }

      if (!firstCol.querySelector('.sf-socials')) {
        var socials = document.createElement('div');
        socials.className = 'sf-socials';
        socials.setAttribute('aria-label', 'Social media links');
        socials.innerHTML =
          '<a class="sf-social-link" href="https://facebook.com/3dkakisarawak" target="_blank" rel="noopener" aria-label="Facebook (placeholder)" title="Facebook (Placeholder link)">' + SOCIAL_ICONS.facebook + '</a>' +
          '<a class="sf-social-link" href="https://instagram.com/3dkakisarawak" target="_blank" rel="noopener" aria-label="Instagram (placeholder)" title="Instagram (Placeholder link)">' + SOCIAL_ICONS.instagram + '</a>' +
          '<a class="sf-social-link" href="https://tiktok.com/@3dkakisarawak" target="_blank" rel="noopener" aria-label="TikTok (placeholder)" title="TikTok (Placeholder link)">' + SOCIAL_ICONS.tiktok + '</a>' +
          '<a class="sf-social-link" href="https://youtube.com/@3dkakisarawak" target="_blank" rel="noopener" aria-label="YouTube (placeholder)" title="YouTube (Placeholder link)">' + SOCIAL_ICONS.youtube + '</a>' +
          '<a class="sf-social-link" href="https://wa.me/60182868038" target="_blank" rel="noopener" aria-label="WhatsApp 018-2868038" title="WhatsApp 018-2868038">' + SOCIAL_ICONS.whatsapp + '</a>';
        firstCol.appendChild(socials);
      }
    }

    // Update bottom copyright bar with official company registration & dealer note
    var bottomSpan = footer.querySelector('.sf-bottom > span:first-child');
    if (bottomSpan) {
      bottomSpan.textContent = '© 2026 3DKaki Sarawak · Cerdas Wira Sdn. Bhd. 202401021664 (1567513-P) · Bambu Lab Authorized Dealer in Malaysia';
    }

    // Update footer Shop -> Filament link to filament.html + append helpful retail shortcuts
    footer.querySelectorAll('.sf-col').forEach(function (col) {
      var h = col.querySelector('h3');
      if (!h) return;
      if (h.textContent.trim().toLowerCase() === 'shop') {
        col.querySelectorAll('a').forEach(function (a) {
          if (a.textContent.trim().toLowerCase() === 'filament') {
            a.setAttribute('href', 'filament.html');
          }
        });
        if (!col.querySelector('a[href="compare-printers.html"]')) {
          col.insertAdjacentHTML('beforeend', '<a href="compare-printers.html">Compare Printers</a>');
        }
        if (!col.querySelector('a[href="printer-quiz.html"]')) {
          col.insertAdjacentHTML('beforeend', '<a href="printer-quiz.html">Help Me Choose Quiz</a>');
        }
        if (!col.querySelector('a[href="printing-service.html"]')) {
          col.insertAdjacentHTML('beforeend', '<a href="printing-service.html">Custom 3D Printing</a>');
        }
        if (!col.querySelector('a[href="track-order.html"]')) {
          col.insertAdjacentHTML('beforeend', '<a href="track-order.html">Track Your Order</a>');
        }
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
    // Works with both .html URLs (Firebase/GitHub) and clean URLs without .html (Cloudflare Pages)
    var currentSlug = (window.location.pathname.split('/').pop() || '').toLowerCase().replace(/\.html$/, '');
    if (currentSlug && currentSlug !== 'info') {
      var match = pagesData.items.find(function (p) {
        var urlSlug = String(p.url || '').toLowerCase().replace(/\.html$/, '');
        var pSlug = String(p.slug || '').toLowerCase();
        return p.customOverride && (urlSlug === currentSlug || pSlug === currentSlug);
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
    if (window.AppPricing) {
      window.AppPricing.refresh();
      var gridEl = document.querySelector('#grid');
      if (gridEl && typeof MutationObserver !== 'undefined') {
        var gridObsTimer = null;
        new MutationObserver(function () {
          clearTimeout(gridObsTimer);
          gridObsTimer = setTimeout(function () {
            window.AppPricing.applyToDom();
          }, 30);
        }).observe(gridEl, { childList: true });
      }
    }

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
