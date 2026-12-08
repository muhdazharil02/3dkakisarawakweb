/**
 * Reusable Shipping Calculator UI Controller for Cart & Checkout
 */
(function (global) {
  'use strict';

  var Shipping = (global.Shipping = global.Shipping || {});

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function fmtRM(n) {
    return 'RM ' + (Number(n) || 0).toLocaleString('en-MY', { minimumFractionDigits: 2 });
  }

  /**
   * Renders the shipping eligibility status card HTML for a calculated shipping result.
   */
  Shipping.renderStatusCard = function (result, cartItems) {
    if (!result || result.status === 'EMPTY_CART' || result.status === 'UNVERIFIED') {
      return '';
    }
    if (result.status === 'INVALID_POSTCODE') {
      return '<p class="ship-error" role="alert">' + esc(result.error) + '</p>';
    }

    var CAT = Shipping.CATEGORIES;

    if (result.category === CAT.KUCHING_PICKUP) {
      var deliveryUrl = Shipping.getKuchingDeliveryWhatsAppUrl({
        postcode: result.postcode,
        cartItems: cartItems,
        subtotal: result.subtotal,
      });
      return (
        '<div class="ship-card pickup" role="status">' +
        '<div class="ship-card-head">' + esc(result.heading) + '</div>' +
        '<p>' + esc(result.message) + '</p>' +
        '<div class="ship-meta">' +
        '<div><strong>Method:</strong> ' + esc(result.methodLabel) + '</div>' +
        '<div><strong>Pickup Location:</strong> ' + esc(result.collectionDestination) + '</div>' +
        '<div><strong>Shipping fee:</strong> FREE</div>' +
        '</div>' +
        '<a class="ship-wa-subtle" href="' + esc(deliveryUrl) + '" target="_blank" rel="noopener">Prefer delivery in Kuching? Contact us on WhatsApp →</a>' +
        '</div>'
      );
    }

    if (result.category === CAT.BUS_ASIA_CARGO) {
      return (
        '<div class="ship-card cargo" role="status">' +
        '<div class="ship-card-head">' + esc(result.heading) + '</div>' +
        '<p>' + esc(result.message) + '</p>' +
        '<p class="ship-notice">' + esc(result.notice) + '</p>' +
        '<div class="ship-meta">' +
        '<div><strong>Method:</strong> ' + esc(result.methodLabel) + '</div>' +
        '<div><strong>Collection Point:</strong> ' + esc(result.collectionDestination) + '</div>' +
        '<div><strong>Total Weight:</strong> ' + result.totalWeightKg.toFixed(2) + ' kg</div>' +
        '<div><strong>Shipping fee:</strong> ' + esc(result.shippingFeeDisplay) + '</div>' +
        '</div>' +
        '</div>'
      );
    }

    // Scenario C: Manual GDEX
    var gdexUrl = Shipping.getGdexWhatsAppUrl({
      postcode: result.postcode,
      cartItems: cartItems,
      totalWeightKg: result.totalWeightKg,
      subtotal: result.subtotal,
      unconfiguredProducts: result.unconfiguredProducts,
    });

    return (
      '<div class="ship-card manual" role="status">' +
      '<div class="ship-card-head">' + esc(result.heading) + '</div>' +
      '<p>' + esc(result.message) + '</p>' +
      '<div class="ship-meta">' +
      '<div><strong>Postcode:</strong> ' + esc(result.postcode) + ' (' + esc(result.locationLabel || 'Malaysia') + ')</div>' +
      '<div><strong>Shipping fee:</strong> Pending quotation.</div>' +
      '</div>' +
      '<a class="ship-wa-link" href="' + esc(gdexUrl) + '" target="_blank" rel="noopener">Contact Us for Shipping (WhatsApp)</a>' +
      '</div>'
    );
  };

  /**
   * Mounts and manages the postcode shipping calculator inside the cart drawer.
   * options:
   *   container: Element where the shipping calculator renders
   *   summaryContainer: Element where Subtotal / Shipping / Grand Total rows render
   *   checkoutBtn: HTMLButtonElement for "Continue to checkout"
   *   getCartItems: () => [{ name, qty, price }]
   *   getDiscount: () => number (optional)
   *   onCheckout: (shippingResult) => void
   */
  Shipping.mountCartCalculator = function (options) {
    var container = options.container;
    var summaryContainer = options.summaryContainer;
    var checkoutBtn = options.checkoutBtn;
    var lastResult = null;
    var lastError = null;

    container.innerHTML =
      '<div class="ship-box">' +
      '<div class="ship-box-title"><span>Shipping Calculator</span><small style="color:#777;font-weight:500">5-digit MY postcode</small></div>' +
      '<form class="ship-form" id="ship-form" novalidate>' +
      '<input id="ship-postcode" type="text" inputmode="numeric" maxlength="5" placeholder="Enter 5-digit postcode (e.g. 93000)" aria-label="Malaysian 5-digit postcode">' +
      '<button type="submit" id="ship-check-btn">Check</button>' +
      '</form>' +
      '<div id="ship-status"></div>' +
      '</div>';

    var form = container.querySelector('#ship-form');
    var input = container.querySelector('#ship-postcode');
    var statusEl = container.querySelector('#ship-status');

    // Hydrate saved postcode if available
    var initialSaved = Shipping.loadState();
    if (initialSaved.postcode) {
      input.value = initialSaved.postcode;
    }

    function renderSummary(result, cartItems) {
      var subtotal = result ? result.subtotal : 0;
      var discount = result ? result.discount : 0;
      var shippingHtml = '<span class="muted">Enter postcode to calculate</span>';
      var grandHtml = '<span class="muted">Enter postcode to calculate</span>';

      if (!cartItems || cartItems.length === 0) {
        shippingHtml = '<span class="muted">Enter postcode to calculate</span>';
        grandHtml = fmtRM(0);
      } else if (result && result.status === 'VERIFIED') {
        if (result.category === Shipping.CATEGORIES.KUCHING_PICKUP) {
          shippingHtml = '<span class="free-badge">FREE (RM 0.00)</span>';
          grandHtml = fmtRM(result.grandTotal);
        } else {
          shippingHtml = fmtRM(result.shippingFee);
          grandHtml = fmtRM(result.grandTotal);
        }
      } else if (result && result.status === 'MANUAL_REQUIRED') {
        shippingHtml = '<span class="pending-badge">Pending quotation</span>';
        grandHtml = '<span class="pending-badge">Pending quotation</span>';
      }

      var discountRow =
        discount > 0
          ? '<div class="summary-row"><span>Discount</span><span class="free-badge">− ' +
            fmtRM(discount) +
            '</span></div>'
          : '';

      summaryContainer.innerHTML =
        '<div class="summary-rows">' +
        '<div class="summary-row"><span>Product subtotal</span><span>' + fmtRM(subtotal) + '</span></div>' +
        discountRow +
        '<div class="summary-row"><span>Shipping</span><span>' + shippingHtml + '</span></div>' +
        '<div class="summary-row grand"><span>Grand total</span><span>' + grandHtml + '</span></div>' +
        '</div>';

      // Checkout button state
      if (!cartItems || cartItems.length === 0) {
        checkoutBtn.disabled = true;
        checkoutBtn.textContent = 'Add items to checkout';
      } else if (result && result.status === 'MANUAL_REQUIRED') {
        checkoutBtn.disabled = true;
        checkoutBtn.textContent = 'Manual Shipping Required';
      } else if (result && result.canCheckout) {
        checkoutBtn.disabled = false;
        checkoutBtn.textContent = 'Continue to checkout';
      } else {
        checkoutBtn.disabled = true;
        checkoutBtn.textContent = 'Enter postcode to checkout';
      }
    }

    function updateFromCart() {
      var cartItems = options.getCartItems();
      var discount = options.getDiscount ? options.getDiscount() : 0;

      if (!cartItems || cartItems.length === 0) {
        lastError = null;
        lastResult = Shipping.recalculateFromState([], discount);
        statusEl.innerHTML = '';
        renderSummary(lastResult, []);
        return;
      }

      if (lastError) {
        statusEl.innerHTML = '<p class="ship-error" role="alert">' + esc(lastError) + '</p>';
        lastResult = Shipping.recalculateFromState(cartItems, discount);
        renderSummary(lastResult, cartItems);
        return;
      }

      lastResult = Shipping.recalculateFromState(cartItems, discount);
      statusEl.innerHTML = Shipping.renderStatusCard(lastResult, cartItems);
      renderSummary(lastResult, cartItems);
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var cartItems = options.getCartItems();
      var discount = options.getDiscount ? options.getDiscount() : 0;
      if (!cartItems || cartItems.length === 0) {
        lastError = 'Add at least one product to your cart before checking shipping.';
        statusEl.innerHTML = '<p class="ship-error" role="alert">' + esc(lastError) + '</p>';
        return;
      }

      var result = Shipping.verifyAndSave(input.value, cartItems, discount);
      lastResult = result;
      lastError = result.status === 'INVALID_POSTCODE' ? result.error : null;
      statusEl.innerHTML = Shipping.renderStatusCard(result, cartItems);
      renderSummary(result, cartItems);
    });

    // Changing the postcode invalidates previous shipping calculation immediately
    input.addEventListener('input', function () {
      lastError = null;
      Shipping.invalidateForPostcode(input.value);
      updateFromCart();
    });

    checkoutBtn.addEventListener('click', function () {
      if (checkoutBtn.disabled || !lastResult || !lastResult.canCheckout) return;
      if (options.onCheckout) {
        options.onCheckout(lastResult);
      } else {
        window.location.href = 'checkout.html';
      }
    });

    updateFromCart();

    return {
      refresh: updateFromCart,
      getResult: function () {
        return lastResult;
      },
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
