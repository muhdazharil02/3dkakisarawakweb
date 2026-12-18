/**
 * Postcode Coverage, GDEX Light-Parcel Rules & Business Contact Configuration
 *
 * Supports live overrides from Firebase Firestore (settings/shipping) + localStorage
 * managed via Admin Portal -> Shipping & Postcodes.
 */
(function (global) {
  'use strict';

  var Shipping = (global.Shipping = global.Shipping || {});
  var SHIPPING_CFG_KEY = '3dkaki-shipping-config';

  Shipping.CATEGORIES = Object.freeze({
    KUCHING_PICKUP: 'KUCHING_PICKUP',
    BUS_ASIA_CARGO: 'BUS_ASIA_CARGO',
    GDEX_DOORSTEP: 'GDEX_DOORSTEP',
    MANUAL_GDEX: 'MANUAL_GDEX',
  });

  Shipping.BUSINESS_CONFIG = {
    storeName: '3DKaki Sarawak',
    pickupLocation: '3DKaki Sarawak (Pines Square Parade) / Droneskaki Sarawak (Soho 188), Kuching',
    contactPhone: '018-2868038',
    whatsappNumber: '60182868038',
    supportEmail: 'hello@3dkaki.com',
  };

  /**
   * Official Kuching Self-Pickup Locations (FREE — RM 0.00)
   */
  Shipping.PICKUP_LOCATIONS = [
    {
      id: 'droneskaki-soho188',
      name: 'Droneskaki Sarawak',
      address: 'SE2H, Lot 18474, Block 11, Soho 188 (MTLD Soho 188 East), Lorong 5, Jalan Wan Alwi, 93350 Kuching',
      postcode: '93350',
      city: 'Kuching, Sarawak',
    },
    {
      id: '3dkaki-pines-square',
      name: '3DKaki Sarawak',
      address: 'No. 34, Lot 6732, Block 225, Pines Square Parade, 93250, Kuching, Sarawak',
      postcode: '93250',
      city: 'Kuching, Sarawak',
    },
  ];

  Shipping.getBusAsiaTerminals = function () {
    var cov = Shipping.POSTCODE_COVERAGE || Shipping.DEFAULT_POSTCODE_COVERAGE;
    return Object.keys(cov)
      .map(function (pc) { return cov[pc]; })
      .filter(function (entry) {
        return entry && entry.category === Shipping.CATEGORIES.BUS_ASIA_CARGO;
      })
      .sort(function (a, b) {
        return String(a.city || '').localeCompare(String(b.city || ''));
      });
  };

  /**
   * Default light-parcel GDEX doorstep delivery rules (within Sarawak Bus Asia routes).
   * When a parcel is light (< maxWeightKg) and has no bulky printer boxes,
   * customers can choose between GDEX Doorstep Delivery or Bus Asia Cargo.
   */
  Shipping.DEFAULT_GDEX_LIGHT_RULES = {
    enabled: true,
    maxWeightKg: 5.0,
    baseWeightKg: 2.0,
    baseFee: 12.0,
    extraPerKgFee: 4.0,
  };

  /**
   * Default postcode coverage table keyed by 5-digit Malaysian postcode.
   * Admin can add, edit, or delete postcodes live in Admin Portal -> Shipping & Postcodes.
   */
  Shipping.DEFAULT_POSTCODE_COVERAGE = {
    '93000': { postcode: '93000', city: 'Kuching', state: 'Sarawak', category: Shipping.CATEGORIES.KUCHING_PICKUP, collectionDestination: Shipping.BUSINESS_CONFIG.pickupLocation },
    '93100': { postcode: '93100', city: 'Kuching', state: 'Sarawak', category: Shipping.CATEGORIES.KUCHING_PICKUP, collectionDestination: Shipping.BUSINESS_CONFIG.pickupLocation },
    '93200': { postcode: '93200', city: 'Kuching', state: 'Sarawak', category: Shipping.CATEGORIES.KUCHING_PICKUP, collectionDestination: Shipping.BUSINESS_CONFIG.pickupLocation },
    '93300': { postcode: '93300', city: 'Kuching', state: 'Sarawak', category: Shipping.CATEGORIES.KUCHING_PICKUP, collectionDestination: Shipping.BUSINESS_CONFIG.pickupLocation },
    '94300': { postcode: '94300', city: 'Kota Samarahan', state: 'Sarawak', category: Shipping.CATEGORIES.KUCHING_PICKUP, collectionDestination: Shipping.BUSINESS_CONFIG.pickupLocation },
    '94700': { postcode: '94700', city: 'Serian', state: 'Sarawak', category: Shipping.CATEGORIES.BUS_ASIA_CARGO, collectionDestination: 'Bus Asia Serian Terminal' },
    '95000': { postcode: '95000', city: 'Sri Aman', state: 'Sarawak', category: Shipping.CATEGORIES.BUS_ASIA_CARGO, collectionDestination: 'Bus Asia Sri Aman Terminal' },
    '96100': { postcode: '96100', city: 'Sarikei', state: 'Sarawak', category: Shipping.CATEGORIES.BUS_ASIA_CARGO, collectionDestination: 'Bus Asia Sarikei Terminal' },
    '96000': { postcode: '96000', city: 'Sibu', state: 'Sarawak', category: Shipping.CATEGORIES.BUS_ASIA_CARGO, collectionDestination: 'Bus Asia Sibu Cargo Terminal (Sibu Sentral)' },
    '96400': { postcode: '96400', city: 'Mukah', state: 'Sarawak', category: Shipping.CATEGORIES.BUS_ASIA_CARGO, collectionDestination: 'Bus Asia Mukah Terminal' },
    '97000': { postcode: '97000', city: 'Bintulu', state: 'Sarawak', category: Shipping.CATEGORIES.BUS_ASIA_CARGO, collectionDestination: 'Bus Asia Bintulu Cargo Terminal (Bintulu Sentral)' },
    '98000': { postcode: '98000', city: 'Miri', state: 'Sarawak', category: Shipping.CATEGORIES.BUS_ASIA_CARGO, collectionDestination: 'Bus Asia Miri Cargo Terminal (Pujut Corner)' },
    '98850': { postcode: '98850', city: 'Lawas', state: 'Sarawak', category: Shipping.CATEGORIES.MANUAL_GDEX, collectionDestination: null },
    '50000': { postcode: '50000', city: 'Kuala Lumpur', state: 'Kuala Lumpur', category: Shipping.CATEGORIES.MANUAL_GDEX, collectionDestination: null },
    '88000': { postcode: '88000', city: 'Kota Kinabalu', state: 'Sabah', category: Shipping.CATEGORIES.MANUAL_GDEX, collectionDestination: null },
  };

  // Active runtime config (initialized from localStorage override or defaults)
  Shipping.POSTCODE_COVERAGE = Object.assign({}, Shipping.DEFAULT_POSTCODE_COVERAGE);
  Shipping.GDEX_LIGHT_RULES = Object.assign({}, Shipping.DEFAULT_GDEX_LIGHT_RULES);

  Shipping.applyLiveConfig = function (cfg) {
    if (!cfg || typeof cfg !== 'object') return;
    if (cfg.postcodes && typeof cfg.postcodes === 'object' && Object.keys(cfg.postcodes).length > 0) {
      Shipping.POSTCODE_COVERAGE = Object.assign({}, cfg.postcodes);
    } else {
      Shipping.POSTCODE_COVERAGE = Object.assign({}, Shipping.DEFAULT_POSTCODE_COVERAGE);
    }
    if (cfg.gdexLight && typeof cfg.gdexLight === 'object') {
      Shipping.GDEX_LIGHT_RULES = Object.assign({}, Shipping.DEFAULT_GDEX_LIGHT_RULES, cfg.gdexLight);
    } else {
      Shipping.GDEX_LIGHT_RULES = Object.assign({}, Shipping.DEFAULT_GDEX_LIGHT_RULES);
    }
  };

  // Hydrate immediately from localStorage cache if admin updated it
  try {
    var cached = JSON.parse(localStorage.getItem(SHIPPING_CFG_KEY) || 'null');
    if (cached) Shipping.applyLiveConfig(cached);
  } catch (e) {}

  Shipping.loadLiveConfig = function () {
    if (global.AppFirestorePublic && global.AppFirestorePublic.fetchSettingsDoc) {
      return global.AppFirestorePublic.fetchSettingsDoc('shipping').then(function (doc) {
        if (doc && (doc.postcodes || doc.gdexLight)) {
          try {
            localStorage.setItem(SHIPPING_CFG_KEY, JSON.stringify(doc));
          } catch (e) {}
          Shipping.applyLiveConfig(doc);
        }
        return {
          postcodes: Shipping.POSTCODE_COVERAGE,
          gdexLight: Shipping.GDEX_LIGHT_RULES,
        };
      });
    }
    return Promise.resolve({
      postcodes: Shipping.POSTCODE_COVERAGE,
      gdexLight: Shipping.GDEX_LIGHT_RULES,
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
