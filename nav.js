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

  function initNav() {
    updateCartBadge();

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
