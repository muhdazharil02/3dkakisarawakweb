/**
 * Temporary Local Postcode Coverage & Business Contact Configuration
 *
 * NOTE: These postcodes are illustrative test fixtures only, not verified
 * Bus Asia service coverage. Designed to be replaced later by database-driven
 * postcode tables managed via an admin dashboard.
 */
(function (global) {
  'use strict';

  var Shipping = (global.Shipping = global.Shipping || {});

  Shipping.CATEGORIES = Object.freeze({
    KUCHING_PICKUP: 'KUCHING_PICKUP',
    BUS_ASIA_CARGO: 'BUS_ASIA_CARGO',
    MANUAL_GDEX: 'MANUAL_GDEX',
  });

  /**
   * Business contact configuration for WhatsApp manual shipping / delivery inquiries.
   * Replace `whatsappNumber` with the live production business number when deploying.
   */
  Shipping.BUSINESS_CONFIG = {
    storeName: '3DKaki Sarawak',
    pickupLocation: '3DKaki Sarawak Store, Kuching, Sarawak',
    whatsappNumber: '60128883352', // Local test business WhatsApp number (international format, no +)
    supportEmail: 'hello@3dkaki.com',
  };

  /**
   * Temporary postcode coverage fixtures keyed by 5-digit Malaysian postcode.
   */
  Shipping.POSTCODE_COVERAGE = {
    '93000': {
      postcode: '93000',
      city: 'Kuching',
      state: 'Sarawak',
      category: Shipping.CATEGORIES.KUCHING_PICKUP,
      collectionDestination: Shipping.BUSINESS_CONFIG.pickupLocation,
    },
    '93100': {
      postcode: '93100',
      city: 'Kuching',
      state: 'Sarawak',
      category: Shipping.CATEGORIES.KUCHING_PICKUP,
      collectionDestination: Shipping.BUSINESS_CONFIG.pickupLocation,
    },
    '93200': {
      postcode: '93200',
      city: 'Kuching',
      state: 'Sarawak',
      category: Shipping.CATEGORIES.KUCHING_PICKUP,
      collectionDestination: Shipping.BUSINESS_CONFIG.pickupLocation,
    },
    '93300': {
      postcode: '93300',
      city: 'Kuching',
      state: 'Sarawak',
      category: Shipping.CATEGORIES.KUCHING_PICKUP,
      collectionDestination: Shipping.BUSINESS_CONFIG.pickupLocation,
    },
    '96000': {
      postcode: '96000',
      city: 'Sibu',
      state: 'Sarawak',
      category: Shipping.CATEGORIES.BUS_ASIA_CARGO,
      collectionDestination: 'Bus Asia Sibu Cargo Terminal (Sibu Sentral)',
    },
    '97000': {
      postcode: '97000',
      city: 'Bintulu',
      state: 'Sarawak',
      category: Shipping.CATEGORIES.BUS_ASIA_CARGO,
      collectionDestination: 'Bus Asia Bintulu Cargo Terminal (Bintulu Sentral)',
    },
    '98000': {
      postcode: '98000',
      city: 'Miri',
      state: 'Sarawak',
      category: Shipping.CATEGORIES.BUS_ASIA_CARGO,
      collectionDestination: 'Bus Asia Miri Cargo Terminal (Pujut Corner)',
    },
    '98850': {
      postcode: '98850',
      city: 'Lawas',
      state: 'Sarawak',
      category: Shipping.CATEGORIES.MANUAL_GDEX,
      collectionDestination: null,
    },
    '50000': {
      postcode: '50000',
      city: 'Kuala Lumpur',
      state: 'Kuala Lumpur',
      category: Shipping.CATEGORIES.MANUAL_GDEX,
      collectionDestination: null,
    },
    '88000': {
      postcode: '88000',
      city: 'Kota Kinabalu',
      state: 'Sabah',
      category: Shipping.CATEGORIES.MANUAL_GDEX,
      collectionDestination: null,
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
