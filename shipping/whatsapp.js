/**
 * WhatsApp Prefilled Message Generator for Manual Shipping (GDEX) & Kuching Delivery
 */
(function (global) {
  'use strict';

  var Shipping = (global.Shipping = global.Shipping || {});

  function formatOrderDetails(cartItems) {
    if (!Array.isArray(cartItems) || cartItems.length === 0) {
      return '- (No items)';
    }
    return cartItems
      .filter(function (item) {
        return item && Number(item.qty) > 0;
      })
      .map(function (item) {
        return '- ' + item.qty + ' x ' + item.name;
      })
      .join('\n');
  }

  function formatWeight(totalWeightKg, unconfiguredProducts) {
    var w = (Number(totalWeightKg) || 0).toFixed(2);
    if (unconfiguredProducts && unconfiguredProducts.length > 0) {
      return Number(totalWeightKg) > 0
        ? w + ' kg (excluding unweighed items)'
        : 'Pending verification';
    }
    return w + ' kg';
  }

  /**
   * Builds the exact required GDEX manual shipping WhatsApp message.
   */
  Shipping.buildGdexWhatsAppMessage = function (opts) {
    var postcode = opts.postcode || 'Not provided';
    var orderLines = formatOrderDetails(opts.cartItems);
    var weightText = formatWeight(opts.totalWeightKg, opts.unconfiguredProducts);
    var subtotal = (Number(opts.subtotal) || 0).toFixed(2);

    return (
      'Hi, I would like to arrange shipping via GDEX for my order.\n\n' +
      'Postcode: ' +
      postcode +
      '\n\n' +
      'Order Details:\n' +
      orderLines +
      '\n\n' +
      'Total Weight: ' +
      weightText +
      '\n' +
      'Order Subtotal: RM' +
      subtotal +
      '\n\n' +
      'Please provide me with the shipping quotation and delivery arrangements. Thank you.'
    );
  };

  /**
   * Builds a WhatsApp message for Kuching customers who prefer local delivery over self-pickup.
   */
  Shipping.buildKuchingDeliveryMessage = function (opts) {
    var postcode = opts.postcode || 'Kuching';
    var orderLines = formatOrderDetails(opts.cartItems);
    var subtotal = (Number(opts.subtotal) || 0).toFixed(2);

    return (
      'Hi, I am located in Kuching (Postcode: ' +
      postcode +
      ') and would like to arrange local delivery for my order instead of self-pickup.\n\n' +
      'Order Details:\n' +
      orderLines +
      '\n\n' +
      'Order Subtotal: RM' +
      subtotal +
      '\n\n' +
      'Please let me know the delivery options and charges. Thank you.'
    );
  };

  /**
   * Returns a wa.me URL for GDEX manual shipping.
   */
  Shipping.getGdexWhatsAppUrl = function (opts) {
    var number = (Shipping.BUSINESS_CONFIG && Shipping.BUSINESS_CONFIG.whatsappNumber) || '60128883352';
    var message = Shipping.buildGdexWhatsAppMessage(opts || {});
    return 'https://wa.me/' + encodeURIComponent(number) + '?text=' + encodeURIComponent(message);
  };

  /**
   * Returns a wa.me URL for Kuching local delivery inquiries.
   */
  Shipping.getKuchingDeliveryWhatsAppUrl = function (opts) {
    var number = (Shipping.BUSINESS_CONFIG && Shipping.BUSINESS_CONFIG.whatsappNumber) || '60128883352';
    var message = Shipping.buildKuchingDeliveryMessage(opts || {});
    return 'https://wa.me/' + encodeURIComponent(number) + '?text=' + encodeURIComponent(message);
  };
})(typeof window !== 'undefined' ? window : globalThis);
