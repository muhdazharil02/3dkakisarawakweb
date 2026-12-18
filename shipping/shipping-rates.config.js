/**
 * Local Product Shipping Rate Configuration (Temporary Fixture)
 *
 * Structured as a standalone module so it can later be replaced by a
 * database query or admin-managed API endpoint without changing the UI.
 */
(function (global) {
  'use strict';

  var Shipping = (global.Shipping = global.Shipping || {});

  /**
   * Tiered Bus Asia Cargo filament shipping rules:
   * - Purchased WITH a printer: first 3 filaments FREE, then +RM 6.00 per extra filament.
   * - Purchased WITHOUT a printer (filaments only): 1st filament RM 11.50, then +RM 6.00 per extra filament.
   */
  Shipping.FILAMENT_SHIPPING_RULES = {
    freeWithPrinterCount: 3,
    extraWithPrinterFee: 6.0,
    firstFilamentOnlyFee: 11.5,
    extraFilamentOnlyFee: 6.0,
    unitWeightKg: 1.5,
  };

  /**
   * Fixed Bus Asia Cargo rates per product SKU/key.
   * matchers are evaluated in order (more specific variants first).
   */
  Shipping.PRODUCT_SHIPPING_RATES = [
    {
      sku: 'A2L_COMBO',
      label: 'A2L Combo',
      weightKg: 19.0,
      cargoFee: 40.0,
      exactNames: ['bambu lab a2l combo', 'a2l combo'],
    },
    {
      sku: 'A2L',
      label: 'A2L',
      weightKg: 18.0,
      cargoFee: 40.0,
      exactNames: ['bambu lab a2l', 'a2l'],
    },
    {
      sku: 'P2S_COMBO',
      label: 'P2S Combo',
      weightKg: 21.0,
      cargoFee: 40.0,
      exactNames: ['bambu lab p2s combo', 'p2s combo'],
    },
    {
      sku: 'X2D_COMBO',
      label: 'X2D Combo',
      weightKg: 23.0,
      cargoFee: 50.0,
      exactNames: ['bambu lab x2d ams combo', 'bambu lab x2d combo', 'x2d combo', 'x2d ams combo'],
    },
    {
      sku: 'X2D',
      label: 'X2D',
      weightKg: 21.0,
      cargoFee: 50.0,
      exactNames: ['bambu lab x2d', 'x2d'],
    },
    {
      sku: 'A1_MINI_COMBO',
      label: 'A1 Mini Combo',
      weightKg: 10.0,
      cargoFee: 30.0,
      exactNames: ['bambu lab a1 mini combo', 'a1 mini combo'],
    },
    {
      sku: 'A1_COMBO',
      label: 'A1 Combo',
      weightKg: 14.0,
      cargoFee: 30.0,
      exactNames: ['bambu lab a1 combo', 'a1 combo'],
    },
    {
      sku: 'FILAMENT',
      label: 'Filament',
      weightKg: 1.5,
      cargoFee: 11.5,
      exactNames: [
        'filament',
        'pla basic filament',
        'pla matte filament',
        'petg hf filament',
        'support for pla',
      ],
      patterns: [
        /^bambu lab (pla|petg|abs|asa|tpu)\b/i,
        /\bfilament\b/i,
      ],
    },
  ];

  /**
   * Resolves a cart item's product name or SKU to its configured shipping rate.
   * Returns null if the product has no configured cargo rate.
   */
  Shipping.findProductRate = function (productNameOrSku) {
    if (!productNameOrSku) return null;
    var normalized = String(productNameOrSku).trim().toLowerCase();
    var rates = Shipping.PRODUCT_SHIPPING_RATES;

    for (var i = 0; i < rates.length; i++) {
      var rate = rates[i];
      if (rate.sku.toLowerCase() === normalized) return rate;
      if (rate.exactNames && rate.exactNames.indexOf(normalized) !== -1) {
        return rate;
      }
      if (rate.patterns) {
        for (var j = 0; j < rate.patterns.length; j++) {
          if (rate.patterns[j].test(normalized)) return rate;
        }
      }
    }
    return null;
  };
})(typeof window !== 'undefined' ? window : globalThis);
