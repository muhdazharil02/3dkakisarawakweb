/**
 * Shipping Fee & Weight Calculation Module
 */
(function (global) {
  'use strict';

  var Shipping = (global.Shipping = global.Shipping || {});

  function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  /**
   * Evaluates shipping method, weight, fee, checkout eligibility, and display copy
   * for a given postcode and list of cart items: [{ name, qty, price }].
   */
  Shipping.calculateShipping = function (rawPostcode, cartItems, discountAmount) {
    var items = Array.isArray(cartItems)
      ? cartItems.filter(function (item) {
          return item && Number(item.qty) > 0;
        })
      : [];
    var discount = Math.max(0, round2(discountAmount || 0));
    var subtotal = round2(
      items.reduce(function (sum, item) {
        return sum + (Number(item.price) || 0) * (Number(item.qty) || 0);
      }, 0)
    );
    var discountedSubtotal = Math.max(0, round2(subtotal - discount));

    // Calculate item-level weight & cargo fee breakdown
    var totalWeightKg = 0;
    var totalCargoFee = 0;
    var unconfiguredProducts = [];
    var itemBreakdown = items.map(function (item) {
      var qty = Number(item.qty) || 0;
      var rate = Shipping.findProductRate(item.sku || item.name);
      if (!rate) {
        unconfiguredProducts.push(item.name);
        return {
          name: item.name,
          qty: qty,
          price: Number(item.price) || 0,
          configured: false,
          weightKg: null,
          cargoFee: null,
        };
      }
      var lineWeight = round2(rate.weightKg * qty);
      var lineCargoFee = round2(rate.cargoFee * qty);
      totalWeightKg = round2(totalWeightKg + lineWeight);
      totalCargoFee = round2(totalCargoFee + lineCargoFee);
      return {
        name: item.name,
        qty: qty,
        price: Number(item.price) || 0,
        configured: true,
        rateSku: rate.sku,
        unitWeightKg: rate.weightKg,
        unitCargoFee: rate.cargoFee,
        weightKg: lineWeight,
        cargoFee: lineCargoFee,
      };
    });

    if (items.length === 0) {
      return {
        status: 'EMPTY_CART',
        verified: false,
        canCheckout: false,
        postcode: String(rawPostcode || '').trim(),
        category: null,
        methodLabel: null,
        collectionDestination: null,
        subtotal: 0,
        discount: 0,
        totalWeightKg: 0,
        shippingFee: null,
        shippingFeeDisplay: 'Enter postcode to calculate',
        grandTotal: 0,
        grandTotalDisplay: 'RM 0.00',
        unconfiguredProducts: [],
        itemBreakdown: [],
        error: null,
      };
    }

    var lookup = Shipping.lookupPostcode(rawPostcode);
    if (!lookup.valid) {
      return {
        status: 'INVALID_POSTCODE',
        verified: false,
        canCheckout: false,
        postcode: lookup.postcode,
        category: null,
        methodLabel: null,
        collectionDestination: null,
        subtotal: subtotal,
        discount: discount,
        totalWeightKg: totalWeightKg,
        shippingFee: null,
        shippingFeeDisplay: 'Enter postcode to calculate',
        grandTotal: null,
        grandTotalDisplay: 'Enter postcode to calculate',
        unconfiguredProducts: unconfiguredProducts,
        itemBreakdown: itemBreakdown,
        error: lookup.error,
      };
    }

    var coverage = lookup.coverage;
    var CAT = Shipping.CATEGORIES;

    // Scenario A: Kuching Self-Pickup
    if (coverage.category === CAT.KUCHING_PICKUP) {
      return {
        status: 'VERIFIED',
        verified: true,
        canCheckout: true,
        requiresManualShipping: false,
        requiresDeliveryAddress: false,
        postcode: coverage.postcode,
        locationLabel: coverage.city + ', ' + coverage.state,
        category: CAT.KUCHING_PICKUP,
        methodLabel: 'Self-Pickup (Kuching Store)',
        collectionDestination: coverage.collectionDestination,
        heading: 'Self-Pickup Available',
        message:
          "You're located within the Kuching area. We recommend collecting your order directly from our store at no additional cost.",
        notice: 'Prefer delivery within Kuching? Contact us on WhatsApp to arrange local delivery.',
        subtotal: subtotal,
        discount: discount,
        totalWeightKg: totalWeightKg,
        shippingFee: 0,
        shippingFeeDisplay: 'FREE (RM 0.00)',
        grandTotal: discountedSubtotal,
        grandTotalDisplay: 'RM ' + discountedSubtotal.toLocaleString('en-MY', { minimumFractionDigits: 2 }),
        unconfiguredProducts: unconfiguredProducts,
        itemBreakdown: itemBreakdown,
        error: null,
      };
    }

    // Scenario B: Outside Kuching with Bus Asia Coverage (only if ALL cart items have configured cargo rates)
    if (coverage.category === CAT.BUS_ASIA_CARGO && unconfiguredProducts.length === 0) {
      var grandTotal = round2(discountedSubtotal + totalCargoFee);
      return {
        status: 'VERIFIED',
        verified: true,
        canCheckout: true,
        requiresManualShipping: false,
        requiresDeliveryAddress: false,
        postcode: coverage.postcode,
        locationLabel: coverage.city + ', ' + coverage.state,
        category: CAT.BUS_ASIA_CARGO,
        methodLabel: 'Bus Asia Cargo (Collection Point)',
        collectionDestination: coverage.collectionDestination,
        heading: 'Bus Asia Cargo Available',
        message:
          'Your location is eligible for Bus Asia Cargo shipping. Your order will be delivered to the designated Bus Asia cargo collection point for self-collection.',
        notice: 'Important: This is collection-point delivery, not doorstep delivery.',
        subtotal: subtotal,
        discount: discount,
        totalWeightKg: totalWeightKg,
        shippingFee: totalCargoFee,
        shippingFeeDisplay: 'RM ' + totalCargoFee.toLocaleString('en-MY', { minimumFractionDigits: 2 }),
        grandTotal: grandTotal,
        grandTotalDisplay: 'RM ' + grandTotal.toLocaleString('en-MY', { minimumFractionDigits: 2 }),
        unconfiguredProducts: [],
        itemBreakdown: itemBreakdown,
        error: null,
      };
    }

    // Scenario C: No Bus Asia Coverage, Outside Sarawak, Unrecognised Postcode, OR Unconfigured Product Rate
    var missingRateFallback =
      coverage.category === CAT.BUS_ASIA_CARGO && unconfiguredProducts.length > 0;
    var manualMessage = missingRateFallback
      ? 'One or more items in your cart (' +
        unconfiguredProducts.join(', ') +
        ') do not have a configured Bus Asia Cargo rate. Please contact us to arrange shipping via GDEX.'
      : 'Your location is currently outside our Bus Asia Cargo coverage. Please contact us to arrange shipping via GDEX.';

    return {
      status: 'MANUAL_REQUIRED',
      verified: true,
      canCheckout: false,
      requiresManualShipping: true,
      requiresDeliveryAddress: true,
      postcode: coverage.postcode,
      locationLabel: coverage.city + ', ' + coverage.state,
      category: CAT.MANUAL_GDEX,
      methodLabel: 'Manual Shipping Arrangement (GDEX)',
      collectionDestination: null,
      heading: 'Manual Shipping Arrangement Required',
      message: manualMessage,
      notice: 'Shipping fee: Pending quotation.',
      subtotal: subtotal,
      discount: discount,
      totalWeightKg: totalWeightKg,
      shippingFee: null,
      shippingFeeDisplay: 'Pending quotation',
      grandTotal: null,
      grandTotalDisplay: 'Pending quotation',
      unconfiguredProducts: unconfiguredProducts,
      itemBreakdown: itemBreakdown,
      error: null,
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
