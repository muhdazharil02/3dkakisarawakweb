/**
 * 3-Factor Shipping Fee & Method Decision Engine
 *
 * Factors:
 * 1. Postcode zone (Kuching Self-Pickup / Bus Asia Route / Outside Coverage)
 * 2. Cart weight & item profile (Light parcel < maxWeightKg with no printer boxes vs Heavy/Bulky)
 * 3. Customer preference when both GDEX Doorstep and Bus Asia Cargo are eligible
 */
(function (global) {
  'use strict';

  var Shipping = (global.Shipping = global.Shipping || {});

  function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function calculateGdexLightFee(totalWeightKg, rules) {
    var r = Object.assign({}, Shipping.DEFAULT_GDEX_LIGHT_RULES, rules || {});
    var w = Math.max(0.1, Number(totalWeightKg) || 0);
    if (w <= r.baseWeightKg) return round2(r.baseFee);
    var extraKg = Math.ceil(w - r.baseWeightKg);
    return round2(r.baseFee + extraKg * r.extraPerKgFee);
  }

  /**
   * Computes Bus Asia Cargo breakdown with tiered filament shipping rules:
   * - With printer: first 3 filaments FREE, then +RM 6.00 per extra filament.
   * - Filaments only: 1st filament RM 11.50, then +RM 6.00 per extra filament.
   */
  function computeCargoBreakdown(items) {
    var filRules = Object.assign(
      {
        freeWithPrinterCount: 3,
        extraWithPrinterFee: 6.0,
        firstFilamentOnlyFee: 11.5,
        extraFilamentOnlyFee: 6.0,
        unitWeightKg: 1.5,
      },
      Shipping.FILAMENT_SHIPPING_RULES || {}
    );

    var totalWeightKg = 0;
    var printerCargoFee = 0;
    var printerCount = 0;
    var filamentQty = 0;
    var filamentWeightKg = 0;
    var unconfiguredProducts = [];
    var hasBulkyItem = false;
    var printerBreakdown = [];
    var filamentItems = [];

    var itemBreakdown = items.map(function (item) {
      var qty = Number(item.qty) || 0;
      var rate = Shipping.findProductRate(item.sku || item.name);
      if (!rate) {
        unconfiguredProducts.push(item.name);
        hasBulkyItem = true;
        return {
          name: item.name,
          qty: qty,
          price: Number(item.price) || 0,
          configured: false,
          isFilament: false,
          weightKg: null,
          cargoFee: null,
        };
      }
      var lineWeight = round2(rate.weightKg * qty);
      totalWeightKg = round2(totalWeightKg + lineWeight);

      if (rate.sku === 'FILAMENT') {
        filamentQty += qty;
        filamentWeightKg = round2(filamentWeightKg + lineWeight);
        filamentItems.push({ name: item.name, qty: qty, weightKg: lineWeight });
        return {
          name: item.name,
          qty: qty,
          price: Number(item.price) || 0,
          configured: true,
          isFilament: true,
          rateSku: rate.sku,
          rateLabel: rate.label,
          unitWeightKg: rate.weightKg,
          weightKg: lineWeight,
          cargoFee: null, // Computed at order tier level
        };
      }

      hasBulkyItem = true;
      printerCount += qty;
      var lineCargoFee = round2(rate.cargoFee * qty);
      printerCargoFee = round2(printerCargoFee + lineCargoFee);
      var entry = {
        name: item.name,
        qty: qty,
        price: Number(item.price) || 0,
        configured: true,
        isFilament: false,
        rateSku: rate.sku,
        rateLabel: rate.label,
        unitWeightKg: rate.weightKg,
        unitCargoFee: rate.cargoFee,
        weightKg: lineWeight,
        cargoFee: lineCargoFee,
      };
      printerBreakdown.push(entry);
      return entry;
    });

    var hasPrinter = printerCount > 0;
    var filamentFee = 0;
    var filamentSummary = null;

    if (filamentQty > 0) {
      if (hasPrinter) {
        var freeQty = Math.min(filamentQty, filRules.freeWithPrinterCount);
        var extraQty = Math.max(0, filamentQty - filRules.freeWithPrinterCount);
        filamentFee = round2(extraQty * filRules.extraWithPrinterFee);
        filamentSummary = {
          totalQty: filamentQty,
          weightKg: filamentWeightKg,
          hasPrinter: true,
          freeQty: freeQty,
          extraQty: extraQty,
          fee: filamentFee,
          ruleText:
            extraQty === 0
              ? 'First ' + filRules.freeWithPrinterCount + ' filaments FREE with printer'
              : 'First ' + freeQty + ' FREE with printer + ' + extraQty + ' × RM ' + filRules.extraWithPrinterFee.toFixed(2),
          items: filamentItems,
        };
      } else {
        var extraOnlyQty = Math.max(0, filamentQty - 1);
        filamentFee = round2(
          filRules.firstFilamentOnlyFee + extraOnlyQty * filRules.extraFilamentOnlyFee
        );
        filamentSummary = {
          totalQty: filamentQty,
          weightKg: filamentWeightKg,
          hasPrinter: false,
          freeQty: 0,
          extraQty: extraOnlyQty,
          fee: filamentFee,
          ruleText:
            filamentQty === 1
              ? '1st filament RM ' + filRules.firstFilamentOnlyFee.toFixed(2)
              : '1st RM ' + filRules.firstFilamentOnlyFee.toFixed(2) + ' + ' + extraOnlyQty + ' × RM ' + filRules.extraFilamentOnlyFee.toFixed(2),
          items: filamentItems,
        };
      }
    }

    var totalCargoFee = round2(printerCargoFee + filamentFee);
    return {
      totalWeightKg: totalWeightKg,
      totalCargoFee: totalCargoFee,
      printerCargoFee: printerCargoFee,
      filamentFee: filamentFee,
      hasPrinter: hasPrinter,
      hasBulkyItem: hasBulkyItem,
      unconfiguredProducts: unconfiguredProducts,
      itemBreakdown: itemBreakdown,
      printerBreakdown: printerBreakdown,
      filamentSummary: filamentSummary,
    };
  }

  /**
   * Evaluates shipping method, weight, fee, eligible options, checkout eligibility, and copy.
   * preferredMethod: optional ('GDEX_DOORSTEP' | 'BUS_ASIA_CARGO') when both options are offered.
   */
  Shipping.calculateShipping = function (rawPostcode, cartItems, discountAmount, preferredMethod) {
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

    var cargo = computeCargoBreakdown(items);
    var totalWeightKg = cargo.totalWeightKg;
    var totalCargoFee = cargo.totalCargoFee;
    var unconfiguredProducts = cargo.unconfiguredProducts;
    var hasBulkyItem = cargo.hasBulkyItem;
    var itemBreakdown = cargo.itemBreakdown;

    if (items.length === 0) {
      return {
        status: 'EMPTY_CART',
        verified: false,
        canCheckout: false,
        postcode: String(rawPostcode || '').trim(),
        category: null,
        methodLabel: null,
        collectionDestination: null,
        availableMethods: [],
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
        availableMethods: [],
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

    // Scenario A: Kuching / Samarahan Self-Pickup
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
        collectionDestination: coverage.collectionDestination || Shipping.BUSINESS_CONFIG.pickupLocation,
        availableMethods: [
          {
            code: CAT.KUCHING_PICKUP,
            label: 'Self-Pickup (Kuching Store)',
            fee: 0,
            feeDisplay: 'FREE (RM 0.00)',
            recommended: true,
          },
        ],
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

    // Scenario B: Sarawak Bus Asia Coverage (when all cart items have configured rates)
    if (coverage.category === CAT.BUS_ASIA_CARGO && unconfiguredProducts.length === 0) {
      var lightRules = Shipping.GDEX_LIGHT_RULES || Shipping.DEFAULT_GDEX_LIGHT_RULES;
      var eligibleForGdexLight =
        !!lightRules.enabled &&
        !hasBulkyItem &&
        totalWeightKg > 0 &&
        totalWeightKg < Number(lightRules.maxWeightKg || 5);

      var gdexLightFee = eligibleForGdexLight
        ? calculateGdexLightFee(totalWeightKg, lightRules)
        : null;

      var availableMethods = [];
      if (eligibleForGdexLight) {
        availableMethods.push({
          code: CAT.GDEX_DOORSTEP,
          label: 'GDEX Doorstep Delivery (Light Parcel)',
          fee: gdexLightFee,
          feeDisplay: 'RM ' + gdexLightFee.toLocaleString('en-MY', { minimumFractionDigits: 2 }),
          recommended: true,
        });
      }
      availableMethods.push({
        code: CAT.BUS_ASIA_CARGO,
        label: 'Bus Asia Cargo (Collection Point)',
        fee: totalCargoFee,
        feeDisplay: 'RM ' + totalCargoFee.toLocaleString('en-MY', { minimumFractionDigits: 2 }),
        recommended: !eligibleForGdexLight,
      });

      // Choose active method: if light parcel, allow customer switch (default GDEX Doorstep unless Bus Asia chosen)
      var selectedCode =
        eligibleForGdexLight && preferredMethod !== CAT.BUS_ASIA_CARGO
          ? CAT.GDEX_DOORSTEP
          : CAT.BUS_ASIA_CARGO;

      if (selectedCode === CAT.GDEX_DOORSTEP) {
        var grandGdex = round2(discountedSubtotal + gdexLightFee);
        return {
          status: 'VERIFIED',
          verified: true,
          canCheckout: true,
          requiresManualShipping: false,
          requiresDeliveryAddress: true,
          postcode: coverage.postcode,
          locationLabel: coverage.city + ', ' + coverage.state,
          category: CAT.GDEX_DOORSTEP,
          methodLabel: 'GDEX Doorstep Delivery (Light Parcel)',
          collectionDestination: null,
          availableMethods: availableMethods,
          heading: 'GDEX Doorstep Delivery Available (Light Parcel)',
          message:
            'Your parcel is under ' +
            Number(lightRules.maxWeightKg).toFixed(1) +
            ' kg (' +
            totalWeightKg.toFixed(2) +
            ' kg). You can ship directly to your doorstep via GDEX or switch to Bus Asia Cargo terminal collection below.',
          notice: 'Doorstep delivery address will be requested at checkout.',
          subtotal: subtotal,
          discount: discount,
          totalWeightKg: totalWeightKg,
          shippingFee: gdexLightFee,
          shippingFeeDisplay: 'RM ' + gdexLightFee.toLocaleString('en-MY', { minimumFractionDigits: 2 }),
          grandTotal: grandGdex,
          grandTotalDisplay: 'RM ' + grandGdex.toLocaleString('en-MY', { minimumFractionDigits: 2 }),
          unconfiguredProducts: [],
          itemBreakdown: itemBreakdown,
          error: null,
        };
      }

      var grandCargo = round2(discountedSubtotal + totalCargoFee);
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
        availableMethods: availableMethods,
        heading: 'Bus Asia Cargo Available',
        message:
          'Your location is eligible for Bus Asia Cargo shipping. Your order will be delivered to the designated Bus Asia cargo collection point for self-collection.',
        notice: 'Important: This is collection-point delivery, not doorstep delivery.',
        subtotal: subtotal,
        discount: discount,
        totalWeightKg: totalWeightKg,
        shippingFee: totalCargoFee,
        shippingFeeDisplay: 'RM ' + totalCargoFee.toLocaleString('en-MY', { minimumFractionDigits: 2 }),
        grandTotal: grandCargo,
        grandTotalDisplay: 'RM ' + grandCargo.toLocaleString('en-MY', { minimumFractionDigits: 2 }),
        unconfiguredProducts: [],
        itemBreakdown: itemBreakdown,
        error: null,
      };
    }

    // Scenario C: Outside Bus Asia Coverage, Sabah, West Malaysia, Unrecognised Postcode, OR Unconfigured Product Rate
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
      availableMethods: [],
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

  /**
   * Direct Bus Asia Cargo calculator for checkout delivery-option selection.
   * Uses tiered filament rules:
   * - With printer: first 3 filaments FREE, then +RM 6.00 each extra filament.
   * - Filaments only: 1st filament RM 11.50, then +RM 6.00 each extra filament.
   */
  Shipping.calculateBusAsiaCargo = function (cartItems, terminalEntry) {
    var items = Array.isArray(cartItems)
      ? cartItems.filter(function (it) { return it && Number(it.qty) > 0; })
      : [];
    var subtotal = round2(
      items.reduce(function (sum, item) {
        return sum + (Number(item.price) || 0) * (Number(item.qty) || 0);
      }, 0)
    );
    var cargo = computeCargoBreakdown(items);

    if (cargo.unconfiguredProducts.length > 0) {
      return {
        canCheckout: false,
        needsManualQuote: true,
        category: Shipping.CATEGORIES.MANUAL_GDEX,
        methodLabel: 'Bus Asia Cargo — Manual Quotation Required',
        postcode: (terminalEntry && terminalEntry.postcode) || '',
        locationLabel: terminalEntry ? (terminalEntry.city + ', ' + terminalEntry.state) : 'Sarawak',
        collectionDestination: (terminalEntry && terminalEntry.collectionDestination) || null,
        subtotal: subtotal,
        totalWeightKg: cargo.totalWeightKg,
        shippingFee: null,
        shippingFeeDisplay: 'Pending quotation',
        grandTotal: null,
        grandTotalDisplay: 'Pending quotation',
        unconfiguredProducts: cargo.unconfiguredProducts,
        itemBreakdown: cargo.itemBreakdown,
        printerBreakdown: cargo.printerBreakdown,
        filamentSummary: cargo.filamentSummary,
      };
    }

    var grandTotal = round2(subtotal + cargo.totalCargoFee);
    return {
      canCheckout: true,
      needsManualQuote: false,
      category: Shipping.CATEGORIES.BUS_ASIA_CARGO,
      methodLabel: 'Bus Asia Cargo (Collection Point)',
      postcode: (terminalEntry && terminalEntry.postcode) || '',
      locationLabel: terminalEntry ? (terminalEntry.city + ', ' + terminalEntry.state) : 'Sarawak',
      collectionDestination: (terminalEntry && terminalEntry.collectionDestination) || 'Bus Asia Cargo Terminal',
      subtotal: subtotal,
      totalWeightKg: cargo.totalWeightKg,
      shippingFee: cargo.totalCargoFee,
      shippingFeeDisplay: 'RM ' + cargo.totalCargoFee.toLocaleString('en-MY', { minimumFractionDigits: 2 }),
      grandTotal: grandTotal,
      grandTotalDisplay: 'RM ' + grandTotal.toLocaleString('en-MY', { minimumFractionDigits: 2 }),
      unconfiguredProducts: [],
      itemBreakdown: cargo.itemBreakdown,
      printerBreakdown: cargo.printerBreakdown,
      filamentSummary: cargo.filamentSummary,
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
