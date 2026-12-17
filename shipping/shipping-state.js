/**
 * Shipping State Management Module (localStorage-backed)
 *
 * Preserves verified shipping state between Cart and Checkout, and invalidates
 * previous calculations whenever the postcode changes.
 */
(function (global) {
  'use strict';

  var Shipping = (global.Shipping = global.Shipping || {});
  var STORAGE_KEY = '3dkaki-shipping-state';

  function defaultState() {
    return {
      postcode: '',
      verified: false,
      category: null,
      methodLabel: null,
      locationLabel: null,
      collectionDestination: null,
      totalWeightKg: 0,
      shippingFee: null,
      subtotal: 0,
      discount: 0,
      grandTotal: null,
      canCheckout: false,
      requiresManualShipping: false,
      unconfiguredProducts: [],
      updatedAt: null,
    };
  }

  Shipping.loadState = function () {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      var parsed = JSON.parse(raw);
      return Object.assign(defaultState(), parsed || {});
    } catch (e) {
      return defaultState();
    }
  };

  Shipping.saveState = function (state) {
    var next = Object.assign(defaultState(), state || {}, {
      updatedAt: new Date().toISOString(),
    });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (e) {
      // Ignore storage quota errors in restricted modes
    }
    return next;
  };

  Shipping.clearState = function () {
    var empty = defaultState();
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      // Ignore
    }
    return empty;
  };

  /**
   * Invalidates verified shipping calculation when the customer edits their postcode.
   */
  Shipping.invalidateForPostcode = function (newPostcode) {
    var current = Shipping.loadState();
    var cleaned = String(newPostcode == null ? '' : newPostcode).trim();
    if (cleaned === current.postcode && current.verified) {
      return current;
    }
    return Shipping.saveState({
      postcode: cleaned,
      verified: false,
      category: null,
      methodLabel: null,
      locationLabel: null,
      collectionDestination: null,
      totalWeightKg: 0,
      shippingFee: null,
      grandTotal: null,
      canCheckout: false,
      requiresManualShipping: false,
      unconfiguredProducts: [],
    });
  };

  /**
   * Verifies a postcode against current cart items and persists the calculation.
   */
  Shipping.verifyAndSave = function (rawPostcode, cartItems, discountAmount, preferredMethod) {
    var result = Shipping.calculateShipping(rawPostcode, cartItems, discountAmount, preferredMethod);
    if (result.status === 'VERIFIED' || result.status === 'MANUAL_REQUIRED') {
      Shipping.saveState({
        postcode: result.postcode,
        verified: true,
        category: result.category,
        preferredMethod: preferredMethod || result.category,
        methodLabel: result.methodLabel,
        locationLabel: result.locationLabel || null,
        collectionDestination: result.collectionDestination,
        totalWeightKg: result.totalWeightKg,
        shippingFee: result.shippingFee,
        subtotal: result.subtotal,
        discount: result.discount,
        grandTotal: result.grandTotal,
        canCheckout: result.canCheckout,
        requiresManualShipping: !!result.requiresManualShipping,
        unconfiguredProducts: result.unconfiguredProducts || [],
      });
    } else {
      Shipping.saveState({
        postcode: result.postcode,
        verified: false,
        preferredMethod: null,
        subtotal: result.subtotal,
        discount: result.discount,
        totalWeightKg: result.totalWeightKg,
        canCheckout: false,
        requiresManualShipping: false,
      });
    }
    return result;
  };

  /**
   * Re-evaluates shipping using the saved verified postcode whenever cart items
   * or quantities change. If not verified yet, keeps shipping unverified.
   */
  Shipping.recalculateFromState = function (cartItems, discountAmount) {
    var saved = Shipping.loadState();
    if (!saved.verified || !saved.postcode) {
      var subtotal = (cartItems || []).reduce(function (s, item) {
        return s + (Number(item.price) || 0) * (Number(item.qty) || 0);
      }, 0);
      return {
        status: (cartItems && cartItems.length) ? 'UNVERIFIED' : 'EMPTY_CART',
        verified: false,
        canCheckout: false,
        postcode: saved.postcode || '',
        category: null,
        methodLabel: null,
        collectionDestination: null,
        availableMethods: [],
        subtotal: Math.round(subtotal * 100) / 100,
        discount: Math.max(0, Number(discountAmount) || 0),
        totalWeightKg: 0,
        shippingFee: null,
        shippingFeeDisplay: 'Enter postcode to calculate',
        grandTotal: null,
        grandTotalDisplay: 'Enter postcode to calculate',
        unconfiguredProducts: [],
        error: null,
      };
    }
    return Shipping.verifyAndSave(saved.postcode, cartItems, discountAmount, saved.preferredMethod);
  };
})(typeof window !== 'undefined' ? window : globalThis);
