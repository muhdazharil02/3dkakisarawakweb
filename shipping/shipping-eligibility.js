/**
 * Shipping Eligibility & Postcode Validation Module
 */
(function (global) {
  'use strict';

  var Shipping = (global.Shipping = global.Shipping || {});

  /**
   * Validates that input is a 5-digit Malaysian postcode.
   */
  Shipping.validatePostcode = function (rawPostcode) {
    var cleaned = String(rawPostcode == null ? '' : rawPostcode).trim();
    if (!cleaned) {
      return {
        valid: false,
        postcode: '',
        error: 'Please enter a 5-digit Malaysian postcode.',
      };
    }
    if (!/^\d{5}$/.test(cleaned)) {
      return {
        valid: false,
        postcode: cleaned,
        error: 'Invalid postcode. Please enter a valid 5-digit Malaysian postcode (e.g. 93000, 96000).',
      };
    }
    return {
      valid: true,
      postcode: cleaned,
      error: null,
    };
  };

  /**
   * Looks up postcode coverage. Any valid but unrecognised 5-digit postcode
   * defaults to MANUAL_GDEX (never assumed eligible for Bus Asia Cargo).
   */
  Shipping.lookupPostcode = function (rawPostcode) {
    var validation = Shipping.validatePostcode(rawPostcode);
    if (!validation.valid) {
      return {
        valid: false,
        postcode: validation.postcode,
        error: validation.error,
        coverage: null,
      };
    }

    var record = Shipping.POSTCODE_COVERAGE[validation.postcode];
    if (record) {
      return {
        valid: true,
        postcode: validation.postcode,
        error: null,
        recognized: true,
        coverage: {
          postcode: record.postcode,
          city: record.city,
          state: record.state,
          category: record.category,
          collectionDestination: record.collectionDestination || null,
        },
      };
    }

    return {
      valid: true,
      postcode: validation.postcode,
      error: null,
      recognized: false,
      coverage: {
        postcode: validation.postcode,
        city: 'Unlisted area',
        state: 'Malaysia',
        category: Shipping.CATEGORIES.MANUAL_GDEX,
        collectionDestination: null,
      },
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
