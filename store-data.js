/**
 * Shared Product Catalog, Orders & Inquiries Data Layer
 *
 * Automatically uses Firebase Firestore when AppFirebase.enabled === true,
 * and falls back cleanly to localStorage for offline / local testing.
 */
(function (global) {
  'use strict';

  var StoreData = (global.StoreData = global.StoreData || {});
  var PRODUCTS_KEY = '3dkaki-products';
  var ORDERS_KEY = '3dkaki-orders';
  var INQUIRIES_KEY = '3dkaki-inquiries';
  var SETTINGS_KEY = '3dkaki-site-settings';

  StoreData.DEFAULT_SETTINGS = {
    topnoteText: 'Kuching Self-Pickup FREE · Bus Asia Cargo & GDEX available',
    topnoteLinkText: 'Shop now →',
    topnoteLinkUrl: 'store.html',
    topnoteVisible: true,
  };

  StoreData.DEFAULT_PRODUCTS = [
    { id: 'a2l', sortOrder: 1, name: 'Bambu Lab A2L', category: '3D Printers', price: 2099, desc: 'The Mega-Size 3D Printer for Everyone', tag: 'New', image: 'assets/a2l/1.png', active: true },
    { id: 'a2l-combo', sortOrder: 2, name: 'Bambu Lab A2L Combo', category: '3D Printers', price: 2599, desc: 'The Mega-Size 3D Printer for Everyone with AMS.', tag: 'Multicolor combo', image: 'assets/a2l/2.png', active: true },
    { id: 'a1-mini', sortOrder: 3, name: 'Bambu Lab A1 Mini', category: '3D Printers', price: 999, desc: 'The G.O.A.T of Entry-Level 3D Printers', tag: 'Great for beginners', image: 'assets/a1-mini/2.png', active: true },
    { id: 'a1-mini-combo', sortOrder: 4, name: 'Bambu Lab A1 Mini Combo', category: '3D Printers', price: 1499, desc: 'The G.O.A.T of Entry-Level 3D Printers with AMS lite.', tag: 'Multicolor combo', image: 'assets/a1-mini/1.png', active: true },
    { id: 'a1', sortOrder: 5, name: 'Bambu Lab A1', category: '3D Printers', price: 1299, desc: 'Full-Sized Gateway 3D Printer', tag: 'Best value', image: 'assets/a1/2.png', active: true },
    { id: 'a1-combo', sortOrder: 6, name: 'Bambu Lab A1 Combo', category: '3D Printers', price: 1899, desc: 'Full-Sized Gateway 3D Printer with AMS lite.', tag: 'Multicolor combo', image: 'assets/a1/1.png', active: true },
    { id: 'p2s', sortOrder: 7, name: 'Bambu Lab P2S', category: '3D Printers', price: 2599, desc: 'Flagship Performance. Mid-Range Price', tag: 'Flagship performance', image: 'assets/p2s/1.png', active: true },
    { id: 'p2s-combo', sortOrder: 8, name: 'Bambu Lab P2S Combo', category: '3D Printers', price: 3699, desc: 'Flagship Performance. Mid-Range Price with AMS 2.', tag: 'Multicolor combo', image: 'assets/p2s/2.png', active: true },
    { id: 'x2d', sortOrder: 9, name: 'Bambu Lab X2D', category: '3D Printers', price: 3599, desc: 'The Dual-Nozzle 3D Printer for Everyone', tag: 'Dual-nozzle', image: 'assets/x2d/1.png', active: true },
    { id: 'x2d-ams-combo', sortOrder: 10, name: 'Bambu Lab X2D AMS Combo', category: '3D Printers', price: 4699, desc: 'The Dual-Nozzle 3D Printer for Everyone with AMS.', tag: 'Multicolor combo', image: 'assets/x2d/2.png', active: true },
    { id: 'p1s', sortOrder: 11, name: 'Bambu Lab P1S', category: '3D Printers', price: 1699, desc: 'A versatile enclosed workhorse.', tag: 'Maker favorite', image: 'https://portal.bblmw.com/home/banner/mo-P1S.jpg', active: true },
    { id: 'h2d', sortOrder: 12, name: 'Bambu Lab H2D', category: '3D Printers', price: 7299, desc: 'Your personal manufacturing hub.', tag: 'Multi-function', image: 'assets/h2d/1.png', active: true },
    { id: 'x1-carbon', sortOrder: 13, name: 'Bambu Lab X1 Carbon', category: '3D Printers', price: 2799, desc: 'Advanced printing, made approachable.', tag: 'Advanced', image: 'https://portal.bblmw.com/home/banner/H2D-mo-139c8d33e2ed.jpg', active: true },
    { id: 'pla-basic', sortOrder: 14, name: 'PLA Basic Filament', category: 'Filament', price: 89, desc: 'Everyday PLA · 1 kg spool.', tag: 'Bestseller', image: 'assets/pla-basic/jade-white.jpg', active: true },
    { id: 'pla-matte', sortOrder: 15, name: 'PLA Matte Filament', category: 'Filament', price: 89, desc: 'Matte finish PLA filament in multiple colors.', tag: 'Popular', image: 'assets/pla-matte/bone-white.jpg', active: true },
    { id: 'petg-hf', sortOrder: 16, name: 'PETG HF Filament', category: 'Filament', price: 89, desc: 'Tough, reliable and easy to print.', tag: 'New', image: 'assets/petg-basic/gray.jpg', active: true },
    { id: 'support-pla', sortOrder: 17, name: 'Support for PLA', category: 'Filament', price: 99, desc: 'Clean support removal for PLA prints.', tag: 'For better prints', image: 'https://portal.bblmw.com/home/quickLink/Filament-pc.jpg', active: true },
    { id: 'ams-lite', sortOrder: 18, name: 'AMS lite', category: 'Accessories', price: 599, desc: 'Bring multicolor printing to your A1.', tag: 'Multicolor', image: 'assets/ams/ams-lite/01-ams-lite-clean.png', active: true },
    { id: 'pei-plate', sortOrder: 19, name: 'Textured PEI Build Plate', category: 'Accessories', price: 99, desc: 'A dependable surface for everyday printing.', tag: 'Essential', image: 'https://portal.bblmw.com/home/quickLink/a2l-hl38wbwrmum.jpg', active: true },
    { id: 'hotend-assembly', sortOrder: 20, name: 'Hotend Assembly', category: 'Accessories', price: 119, desc: 'Keep your printer ready for the next project.', tag: 'Printer accessory', image: 'https://portal.bblmw.com/home/quickLink/PC/MS-PC.jpg', active: true },
    { id: 'makers-starter', sortOrder: 21, name: "Maker's Supply Starter Kit", category: "Maker's Supply", price: 89, desc: 'Useful hardware for your next build.', tag: 'Build something', image: 'https://portal.bblmw.com/home/quickLink/PC/MS-PC.jpg', active: true },
    { id: 'makers-fastener', sortOrder: 22, name: "Maker's Supply Fastener Set", category: "Maker's Supply", price: 39, desc: 'Small parts that make projects work.', tag: 'Workshop essential', image: 'https://portal.bblmw.com/home/quickLink/PC/MS-PC.jpg', active: true },
    { id: 'a1-wiper', sortOrder: 23, name: 'A1 Nozzle Wiper', category: 'Spare Parts', price: 19, desc: 'A simple replacement part for your A1.', tag: 'Spare part', image: 'https://portal.bblmw.com/home/quickLink/PC/MS-PC.jpg', active: true },
    { id: 'p1-hotend', sortOrder: 24, name: 'P1 Series Hotend', category: 'Spare Parts', price: 109, desc: 'Replacement hotend assembly for P1 series.', tag: 'Spare part', image: 'https://portal.bblmw.com/home/quickLink/PC/MS-PC.jpg', active: true },
    { id: 's1-scanner', sortOrder: 25, name: 'Bambu Lab S1 3D Scanner', category: 'Accessories', price: 7999, desc: 'Easy in hand. Pro in every scan.', tag: '3D Scanner', image: 'assets/s1-scanner/1.jpg', active: true },
  ];

  function getDb() {
    return global.AppFirebase && global.AppFirebase.enabled && global.AppFirebase.db
      ? global.AppFirebase.db
      : null;
  }

  StoreData.isFirebaseEnabled = function () {
    return !!getDb();
  };

  // ---------------- LOCAL HELPERS ----------------
  StoreData.getProducts = function () {
    try {
      var raw = localStorage.getItem(PRODUCTS_KEY);
      if (!raw) return StoreData.DEFAULT_PRODUCTS.slice();
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length > 0
        ? parsed
        : StoreData.DEFAULT_PRODUCTS.slice();
    } catch (e) {
      return StoreData.DEFAULT_PRODUCTS.slice();
    }
  };

  StoreData.saveProducts = function (list) {
    try {
      localStorage.setItem(PRODUCTS_KEY, JSON.stringify(list));
    } catch (e) {}
    return list;
  };

  StoreData.resetProducts = function () {
    try {
      localStorage.removeItem(PRODUCTS_KEY);
    } catch (e) {}
    return StoreData.DEFAULT_PRODUCTS.slice();
  };

  StoreData.getOrders = function () {
    try {
      var raw = localStorage.getItem(ORDERS_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  };

  StoreData.saveOrders = function (orders) {
    try {
      localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    } catch (e) {}
    return orders;
  };

  // ---------------- ASYNC FIREBASE + FALLBACK API ----------------

  StoreData.loadProducts = async function () {
    var db = getDb();
    if (!db) return StoreData.getProducts();
    try {
      var snap = await db.collection('products').get();
      if (snap.empty) {
        return StoreData.DEFAULT_PRODUCTS.slice();
      }
      var list = snap.docs
        .map(function (doc) {
          var data = doc.data() || {};
          data.id = data.id || doc.id;
          return data;
        })
        .sort(function (a, b) {
          var ao = typeof a.sortOrder === 'number' ? a.sortOrder : 9999;
          var bo = typeof b.sortOrder === 'number' ? b.sortOrder : 9999;
          return ao !== bo ? ao - bo : String(a.name || '').localeCompare(String(b.name || ''));
        });
      StoreData.saveProducts(list);
      return list;
    } catch (err) {
      console.warn('Firestore loadProducts fallback to local cache:', err);
      return StoreData.getProducts();
    }
  };

  StoreData.upsertProduct = async function (product) {
    var entry = Object.assign({}, product);
    if (!entry.id) {
      entry.id =
        String(entry.name || 'product')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-') +
        '-' +
        Date.now().toString().slice(-4);
    }
    entry.updatedAt = new Date().toISOString();

    var db = getDb();
    if (db) {
      await db.collection('products').doc(entry.id).set(entry, { merge: true });
    }

    var localList = StoreData.getProducts();
    var idx = localList.findIndex(function (p) {
      return p.id === entry.id;
    });
    if (idx >= 0) localList[idx] = entry;
    else localList.unshift(entry);
    StoreData.saveProducts(localList);
    return entry;
  };

  StoreData.deleteProductById = async function (productId) {
    var db = getDb();
    if (db) {
      await db.collection('products').doc(productId).delete();
    }
    var next = StoreData.getProducts().filter(function (p) {
      return p.id !== productId;
    });
    StoreData.saveProducts(next);
    return next;
  };

  StoreData.resetProductsToDefault = async function () {
    var db = getDb();
    if (db) {
      var existing = await db.collection('products').get();
      var batch = db.batch();
      existing.docs.forEach(function (doc) {
        batch.delete(doc.ref);
      });
      StoreData.DEFAULT_PRODUCTS.forEach(function (prod) {
        batch.set(db.collection('products').doc(prod.id), Object.assign({}, prod));
      });
      await batch.commit();
    }
    return StoreData.resetProducts();
  };

  function buildTrackingSummary(record) {
    var phoneDigits = String((record.customer && record.customer.phone) || '').replace(/\D/g, '');
    var emailLower = String((record.customer && record.customer.email) || '').trim().toLowerCase();
    var firstName = String((record.customer && record.customer.name) || 'Customer').trim().split(/\s+/)[0];
    return {
      id: record.id,
      status: record.status || 'Pending Payment',
      paymentMethod: record.paymentMethod || 'Manual Transfer / DuitNow QR',
      createdAt: record.createdAt || new Date().toISOString(),
      updatedAt: record.updatedAt || record.createdAt || new Date().toISOString(),
      customerFirstName: firstName,
      phoneLast4: phoneDigits.slice(-4),
      emailLower: emailLower,
      shippingMethod: (record.shipping && record.shipping.methodLabel) || 'Standard',
      postcode: (record.shipping && record.shipping.postcode) || '',
      locationLabel: (record.shipping && record.shipping.locationLabel) || '',
      collectionDestination: (record.shipping && record.shipping.collectionDestination) || null,
      trackingNumber: record.trackingNumber || '',
      trackingCarrier: record.trackingCarrier || '',
      itemsCount: Array.isArray(record.items) ? record.items.reduce(function (s, it) { return s + (Number(it.qty) || 1); }, 0) : 0,
      itemNames: Array.isArray(record.items) ? record.items.map(function (it) { return (it.qty || 1) + '× ' + it.name; }) : [],
      grandTotal: Number(record.grandTotal) || 0,
    };
  }

  StoreData.addOrder = async function (order) {
    var record = Object.assign({}, order);
    var trackingDoc = buildTrackingSummary(record);
    var db = getDb();
    if (db) {
      await db.collection('orders').doc(record.id).set(record);
      try {
        await db.collection('order_tracking').doc(record.id).set(trackingDoc);
      } catch (e) {}
    }
    var localOrders = StoreData.getOrders().filter(function (o) {
      return o.id !== record.id;
    });
    localOrders.unshift(record);
    StoreData.saveOrders(localOrders);
    return record;
  };

  StoreData.loadOrders = async function () {
    var db = getDb();
    if (!db) return StoreData.getOrders();
    var snap = await db.collection('orders').orderBy('createdAt', 'desc').get();
    var orders = snap.docs.map(function (doc) {
      var data = doc.data() || {};
      data.id = data.id || doc.id;
      return data;
    });
    StoreData.saveOrders(orders);
    return orders;
  };

  StoreData.updateOrderStatus = async function (orderId, newStatus) {
    var updatedAt = new Date().toISOString();
    var db = getDb();
    if (db) {
      await db.collection('orders').doc(orderId).update({
        status: newStatus,
        updatedAt: updatedAt,
      });
      try {
        await db.collection('order_tracking').doc(orderId).set({
          id: orderId,
          status: newStatus,
          updatedAt: updatedAt,
        }, { merge: true });
      } catch (e) {}
    }
    var orders = StoreData.getOrders();
    for (var i = 0; i < orders.length; i++) {
      if (orders[i].id === orderId) {
        orders[i].status = newStatus;
        orders[i].updatedAt = updatedAt;
        break;
      }
    }
    StoreData.saveOrders(orders);
    return orders;
  };

  StoreData.updateOrderTracking = async function (orderId, trackingNumber, trackingCarrier) {
    var updatedAt = new Date().toISOString();
    var tn = String(trackingNumber || '').trim();
    var tc = String(trackingCarrier || '').trim();
    var db = getDb();
    if (db) {
      await db.collection('orders').doc(orderId).update({
        trackingNumber: tn,
        trackingCarrier: tc,
        updatedAt: updatedAt,
      });
      try {
        await db.collection('order_tracking').doc(orderId).set({
          id: orderId,
          trackingNumber: tn,
          trackingCarrier: tc,
          updatedAt: updatedAt,
        }, { merge: true });
      } catch (e) {}
    }
    var orders = StoreData.getOrders();
    for (var i = 0; i < orders.length; i++) {
      if (orders[i].id === orderId) {
        orders[i].trackingNumber = tn;
        orders[i].trackingCarrier = tc;
        orders[i].updatedAt = updatedAt;
        break;
      }
    }
    StoreData.saveOrders(orders);
    return orders;
  };

  /**
   * Public Order Tracking lookup (requires exact Order ID + matching phone last-4 or email).
   * Reads non-PII `order_tracking/{orderId}` in Firestore (no login required), with localStorage fallback.
   */
  StoreData.lookupOrderTracking = async function (orderId, verifyInput) {
    var cleanId = String(orderId || '').trim().toUpperCase();
    var verifyRaw = String(verifyInput || '').trim().toLowerCase();
    var verifyDigits = verifyRaw.replace(/\D/g, '');
    if (!cleanId) return { ok: false, error: 'Please enter your Order ID (e.g. 3DK-123456).' };
    if (!verifyRaw) return { ok: false, error: 'Please enter your email address or the last 4 digits of your phone number.' };

    var data = null;
    var db = getDb();
    if (db) {
      try {
        var doc = await db.collection('order_tracking').doc(cleanId).get();
        if (doc.exists) data = doc.data();
      } catch (e) {}
    }
    if (!data) {
      var local = StoreData.getOrders().find(function (o) {
        return String(o.id || '').toUpperCase() === cleanId;
      });
      if (local) data = buildTrackingSummary(local);
    }
    if (!data) {
      return { ok: false, error: 'Order "' + cleanId + '" was not found. Please check your Order ID or contact us on WhatsApp (018-2868038).' };
    }

    var emailMatch = data.emailLower && verifyRaw === data.emailLower;
    var phoneMatch = data.phoneLast4 && verifyDigits.length >= 4 && verifyDigits.slice(-4) === data.phoneLast4;
    if (!emailMatch && !phoneMatch) {
      return { ok: false, error: 'Verification failed. The email or phone number does not match Order "' + cleanId + '".' };
    }
    return { ok: true, order: data };
  };

  StoreData.deleteOrder = async function (orderId) {
    var db = getDb();
    if (db) {
      await db.collection('orders').doc(orderId).delete();
      try {
        await db.collection('order_tracking').doc(orderId).delete();
      } catch (e) {}
    }
    var orders = StoreData.getOrders().filter(function (o) {
      return o.id !== orderId;
    });
    StoreData.saveOrders(orders);
    return orders;
  };

  StoreData.ADMIN_NOTIFICATION_EMAIL = '3dkakisarawak@gmail.com';

  /**
   * Sends customer messages / order notifications directly to 3dkakisarawak@gmail.com
   * via FormSubmit AJAX endpoint (zero backend server required).
   */
  StoreData.sendEmailToAdmin = async function (payload) {
    if (typeof fetch !== 'function') return { ok: false, skipped: true };
    try {
      var body = Object.assign(
        {
          _captcha: 'false',
          _template: 'table',
        },
        payload || {}
      );
      var res = await fetch(
        'https://formsubmit.co/ajax/' + encodeURIComponent(StoreData.ADMIN_NOTIFICATION_EMAIL),
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(body),
        }
      );
      return { ok: res.ok };
    } catch (err) {
      return { ok: false, error: err && err.message ? err.message : String(err) };
    }
  };

  StoreData.addInquiry = async function (inquiry) {
    var record = Object.assign(
      { createdAt: new Date().toISOString(), status: 'New' },
      inquiry || {}
    );
    var db = getDb();
    if (db) {
      await db.collection('inquiries').add(record);
    }
    try {
      var list = JSON.parse(localStorage.getItem(INQUIRIES_KEY) || '[]');
      list.unshift(record);
      localStorage.setItem(INQUIRIES_KEY, JSON.stringify(list));
    } catch (e) {}

    // Automatically email 3dkakisarawak@gmail.com whenever a customer submits a website message
    StoreData.sendEmailToAdmin({
      _subject:
        record.type === 'kol_b2b'
          ? '[3DKaki Website] New KOL / B2B Inquiry from ' + (record.name || 'Customer')
          : record.type === 'custom_print'
            ? '[3DKaki Website] Custom 3D Printing Quote from ' + (record.name || 'Customer')
            : '[3DKaki Website] New Customer Message from ' + (record.name || 'Customer'),
      _replyto: record.email || '',
      Name: record.name || '',
      Phone: record.phone || '',
      Email: record.email || '',
      Organization: record.organization || '-',
      Topic: record.topic || record.partnershipType || 'General Inquiry',
      Message: record.message || '',
      SubmittedAt: record.createdAt,
    }).catch(function () {});

    return record;
  };

  StoreData.getSiteSettings = function () {
    try {
      var raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return Object.assign({}, StoreData.DEFAULT_SETTINGS);
      return Object.assign({}, StoreData.DEFAULT_SETTINGS, JSON.parse(raw) || {});
    } catch (e) {
      return Object.assign({}, StoreData.DEFAULT_SETTINGS);
    }
  };

  StoreData.loadSiteSettings = async function () {
    var db = getDb();
    if (!db) return StoreData.getSiteSettings();
    try {
      var doc = await db.collection('settings').doc('site').get();
      if (!doc.exists) return StoreData.getSiteSettings();
      var merged = Object.assign({}, StoreData.DEFAULT_SETTINGS, doc.data() || {});
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(merged));
      } catch (e) {}
      return merged;
    } catch (err) {
      return StoreData.getSiteSettings();
    }
  };

  StoreData.saveSiteSettings = async function (settings) {
    var next = Object.assign({}, StoreData.DEFAULT_SETTINGS, settings || {}, {
      updatedAt: new Date().toISOString(),
    });
    var db = getDb();
    if (db) {
      await db.collection('settings').doc('site').set(next, { merge: true });
    }
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    } catch (e) {}
    return next;
  };

  // ---------------- HERO SLIDES (settings/hero) ----------------
  var HERO_KEY = '3dkaki-hero-slides';
  StoreData.DEFAULT_HERO_SLIDES = [
    { title: 'Make it real.', sub: 'Your next big idea starts with the right tools.', image: 'assets/home-carousel/bambu-a1-pc.jpg', eyebrow: 'Made for makers in Sarawak', pos: 'center 50%', dark: false, categoryUrl: 'store.html?category=3D%20Printers#products', learnUrl: 'a-series.html' },
    { title: 'Big ideas. Beautiful prints.', sub: 'Your creativity deserves a printer that can keep up.', image: 'assets/home-carousel/bambu-h2d-pc.jpg', eyebrow: 'Meet your new creative partner', pos: 'center 50%', dark: true, categoryUrl: 'store.html?category=3D%20Printers#products', learnUrl: 'h-series.html' },
    { title: 'Bambu Lab P2S', sub: 'The Icon, Redefined.', image: 'assets/home-carousel/bambu-p2s-pc.jpg', eyebrow: 'Flagship performance. Mid-range price.', pos: 'center 50%', dark: false, categoryUrl: 'store.html?category=3D%20Printers#products', learnUrl: 'p-series.html' },
    { title: 'Start making today.', sub: 'Easy to start. Impossible to put down.', image: 'assets/home-carousel/bambu-a1-mini-pc.jpeg', eyebrow: 'Your first print starts here', pos: 'center 50%', dark: true, categoryUrl: 'store.html?category=3D%20Printers#products', learnUrl: 'a-series.html' },
    { title: 'Bambu Lab P3C', sub: 'Bring H3C technology home.', image: 'assets/home-carousel/bambu-p3c.jpg', eyebrow: 'New generation printing', pos: 'center 50%', dark: false, categoryUrl: 'store.html?category=3D%20Printers#products', learnUrl: 'p-series.html' },
    { title: 'Bambu Lab H3C', sub: 'Tool changer. Game changer.', image: 'assets/home-carousel/bambu-h3c.jpg', eyebrow: 'A defining new generation', pos: 'center 50%', dark: true, categoryUrl: 'store.html?category=3D%20Printers#products', learnUrl: 'h-series.html' },
    { title: 'Bambu Lab S1', sub: 'Easy in hand. Pro in every scan.', image: 'assets/home-carousel/bambu-s1.jpg', eyebrow: 'Meet the 3D scanner', pos: 'center 50%', dark: false, categoryUrl: 'store.html?category=Accessories#products', learnUrl: 's1-3d-scanner.html' },
    { title: 'Bambu Lab R1', sub: 'Big job. Light work.', image: 'assets/home-carousel/bambu-r1.jpg', eyebrow: '55W CO₂ laser cutter & engraver', pos: 'center 50%', dark: true, categoryUrl: 'co2-laser.html', learnUrl: 'co2-laser.html' },
  ];

  StoreData.loadHeroSlides = async function () {
    var db = getDb();
    if (db) {
      try {
        var doc = await db.collection('settings').doc('hero').get();
        if (doc.exists && Array.isArray(doc.data().slides)) {
          var s = doc.data().slides;
          try { localStorage.setItem(HERO_KEY, JSON.stringify({ slides: s })); } catch (e) {}
          return s;
        }
      } catch (e) {}
    }
    try {
      var cached = JSON.parse(localStorage.getItem(HERO_KEY) || 'null');
      if (cached && Array.isArray(cached.slides)) return cached.slides;
    } catch (e) {}
    return StoreData.DEFAULT_HERO_SLIDES.slice();
  };

  StoreData.saveHeroSlides = async function (slides) {
    var payload = { slides: Array.isArray(slides) ? slides : [], updatedAt: new Date().toISOString() };
    var db = getDb();
    if (db) {
      await db.collection('settings').doc('hero').set(payload);
    }
    try { localStorage.setItem(HERO_KEY, JSON.stringify(payload)); } catch (e) {}
    return payload.slides;
  };

  // ---------------- FILAMENT COLOR STOCK (settings/filaments) ----------------
  var FIL_STOCK_KEY = '3dkaki-filament-stock';

  StoreData.loadFilamentStock = async function () {
    var db = getDb();
    if (db) {
      try {
        var doc = await db.collection('settings').doc('filaments').get();
        if (doc.exists && doc.data().stock && typeof doc.data().stock === 'object') {
          var st = doc.data().stock;
          try { localStorage.setItem(FIL_STOCK_KEY, JSON.stringify(st)); } catch (e) {}
          return st;
        }
      } catch (e) {}
    }
    try {
      return JSON.parse(localStorage.getItem(FIL_STOCK_KEY) || '{}') || {};
    } catch (e) {
      return {};
    }
  };

  StoreData.saveFilamentStock = async function (stockMap) {
    var payload = { stock: stockMap || {}, updatedAt: new Date().toISOString() };
    var db = getDb();
    if (db) {
      await db.collection('settings').doc('filaments').set(payload);
    }
    try { localStorage.setItem(FIL_STOCK_KEY, JSON.stringify(payload.stock)); } catch (e) {}
    return payload.stock;
  };

  // ---------------- TERMS & POLICIES + COMPANY PAGES (settings/pages) ----------------
  var PAGES_KEY = '3dkaki-site-pages';
  StoreData.DEFAULT_FOOTER_PAGES = [
    { slug: 'return-refund-policy', group: 'terms', label: 'Return & Refund Policy', url: 'return-refund-policy.html', title: 'Return & Refund Policy', subtitle: '7-day return window and warranty support in Sarawak.', content: '', visible: true, customOverride: false },
    { slug: 'shipping-policy', group: 'terms', label: 'Shipping Policy', url: 'shipping-policy.html', title: 'Shipping Policy', subtitle: 'Kuching Self-Pickup FREE, Bus Asia Cargo, and GDEX quotation.', content: '', visible: true, customOverride: false },
    { slug: 'privacy-policy', group: 'terms', label: 'Privacy Policy', url: 'privacy-policy.html', title: 'Privacy Policy', subtitle: 'Malaysian PDPA-aligned handling of customer contact and order data.', content: '', visible: true, customOverride: false },
    { slug: 'terms-of-service', group: 'terms', label: 'Terms of Service', url: 'terms-of-service.html', title: 'Terms of Service', subtitle: 'Terms governing purchases at 3DKaki Sarawak.', content: '', visible: true, customOverride: false },
    { slug: 'contact-information', group: 'terms', label: 'Contact Information', url: 'contact-information.html', title: 'Contact Information', subtitle: 'Email: hello@3dkaki.com · Phone / WhatsApp: 018-2868038', content: '', visible: true, customOverride: false },
    { slug: 'about-us', group: 'company', label: 'About Us', url: 'about-us.html', title: 'About 3DKaki Sarawak', subtitle: 'Your local Sarawak partner for 3D printing and maker tools.', content: '', visible: true, customOverride: false },
    { slug: 'contact-us', group: 'company', label: 'Contact Us', url: 'contact-us.html', title: 'Contact Us', subtitle: 'Reach our Kuching team via form, email, or WhatsApp.', content: '', visible: true, customOverride: false },
    { slug: 'careers', group: 'company', label: 'Career with Us', url: 'careers.html', title: 'Career with Us', subtitle: 'Join the 3DKaki Sarawak team in Kuching.', content: '', visible: true, customOverride: false },
    { slug: 'financing-options', group: 'company', label: 'Financing Options', url: 'financing-options.html', title: 'Financing Options', subtitle: 'Installment plans and corporate/education PO support.', content: '', visible: true, customOverride: false },
    { slug: 'news-insights', group: 'company', label: 'News & Insights', url: 'news-insights.html', title: 'News & Insights', subtitle: 'Maker tips, product launches, and store announcements.', content: '', visible: true, customOverride: false },
    { slug: 'kol-b2b-portal', group: 'company', label: '🤝 KOL & B2B Portal', url: 'kol-b2b-portal.html', title: '🤝 KOL & B2B Portal', subtitle: 'Creator collaborations and institutional/B2B procurement.', content: '', visible: true, customOverride: false },
  ];

  StoreData.loadSitePages = async function () {
    var db = getDb();
    if (db) {
      try {
        var doc = await db.collection('settings').doc('pages').get();
        if (doc.exists && Array.isArray(doc.data().items)) {
          var items = doc.data().items;
          try { localStorage.setItem(PAGES_KEY, JSON.stringify({ items: items })); } catch (e) {}
          return items;
        }
      } catch (e) {}
    }
    try {
      var cached = JSON.parse(localStorage.getItem(PAGES_KEY) || 'null');
      if (cached && Array.isArray(cached.items)) return cached.items;
    } catch (e) {}
    return StoreData.DEFAULT_FOOTER_PAGES.slice();
  };

  StoreData.saveSitePages = async function (items) {
    var payload = { items: Array.isArray(items) ? items : [], updatedAt: new Date().toISOString() };
    var db = getDb();
    if (db) {
      await db.collection('settings').doc('pages').set(payload);
    }
    try { localStorage.setItem(PAGES_KEY, JSON.stringify(payload)); } catch (e) {}
    return payload.items;
  };

  // ---------------- SHIPPING POSTCODES & GDEX LIGHT RULES (settings/shipping) ----------------
  var SHIPPING_CFG_KEY = '3dkaki-shipping-config';

  StoreData.loadShippingConfig = async function () {
    var fallback = {
      postcodes: (global.Shipping && global.Shipping.DEFAULT_POSTCODE_COVERAGE) ? Object.assign({}, global.Shipping.DEFAULT_POSTCODE_COVERAGE) : {},
      gdexLight: (global.Shipping && global.Shipping.DEFAULT_GDEX_LIGHT_RULES) ? Object.assign({}, global.Shipping.DEFAULT_GDEX_LIGHT_RULES) : { enabled: true, maxWeightKg: 5, baseWeightKg: 2, baseFee: 12, extraPerKgFee: 4 },
    };
    var db = getDb();
    if (db) {
      try {
        var doc = await db.collection('settings').doc('shipping').get();
        if (doc.exists && doc.data()) {
          var d = doc.data();
          var merged = {
            postcodes: d.postcodes && Object.keys(d.postcodes).length ? d.postcodes : fallback.postcodes,
            gdexLight: Object.assign({}, fallback.gdexLight, d.gdexLight || {}),
          };
          try { localStorage.setItem(SHIPPING_CFG_KEY, JSON.stringify(merged)); } catch (e) {}
          if (global.Shipping && global.Shipping.applyLiveConfig) global.Shipping.applyLiveConfig(merged);
          return merged;
        }
      } catch (e) {}
    }
    try {
      var cached = JSON.parse(localStorage.getItem(SHIPPING_CFG_KEY) || 'null');
      if (cached && cached.postcodes) {
        return {
          postcodes: cached.postcodes,
          gdexLight: Object.assign({}, fallback.gdexLight, cached.gdexLight || {}),
        };
      }
    } catch (e) {}
    return fallback;
  };

  StoreData.saveShippingConfig = async function (cfg) {
    var payload = {
      postcodes: (cfg && cfg.postcodes) || {},
      gdexLight: (cfg && cfg.gdexLight) || {},
      updatedAt: new Date().toISOString(),
    };
    var db = getDb();
    if (db) {
      await db.collection('settings').doc('shipping').set(payload);
    }
    try { localStorage.setItem(SHIPPING_CFG_KEY, JSON.stringify(payload)); } catch (e) {}
    if (global.Shipping && global.Shipping.applyLiveConfig) global.Shipping.applyLiveConfig(payload);
    return payload;
  };

  // ---------------- PROMOTIONS (settings/promotions) ----------------
  var PROMOS_KEY = '3dkaki-promotions';

  StoreData.getTodayIso = function () {
    var d = new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  };

  StoreData.getPromotionStatus = function (promo, todayIso) {
    if (!promo || !promo.active) return 'PAUSED';
    var today = todayIso || StoreData.getTodayIso();
    if (promo.startDate && today < promo.startDate) return 'SCHEDULED';
    if (promo.endDate && today > promo.endDate) return 'EXPIRED';
    return 'LIVE';
  };

  StoreData.getPromotions = function () {
    try {
      var parsed = JSON.parse(localStorage.getItem(PROMOS_KEY) || 'null');
      if (parsed && Array.isArray(parsed.items)) return parsed.items;
      if (Array.isArray(parsed)) return parsed;
    } catch (e) {}
    return [];
  };

  StoreData.loadPromotions = async function () {
    var db = getDb();
    if (db) {
      try {
        var doc = await db.collection('settings').doc('promotions').get();
        if (doc.exists && Array.isArray(doc.data().items)) {
          var items = doc.data().items;
          try { localStorage.setItem(PROMOS_KEY, JSON.stringify({ items: items })); } catch (e) {}
          return items;
        }
      } catch (e) {}
    } else if (global.AppFirestorePublic && global.AppFirestorePublic.fetchSettingsDoc) {
      try {
        var pubDoc = await global.AppFirestorePublic.fetchSettingsDoc('promotions');
        if (pubDoc && Array.isArray(pubDoc.items)) {
          try { localStorage.setItem(PROMOS_KEY, JSON.stringify({ items: pubDoc.items })); } catch (e) {}
          return pubDoc.items;
        }
      } catch (e) {}
    }
    return StoreData.getPromotions();
  };

  StoreData.savePromotions = async function (items) {
    var payload = {
      items: Array.isArray(items) ? items : [],
      updatedAt: new Date().toISOString(),
    };
    var db = getDb();
    if (db) {
      await db.collection('settings').doc('promotions').set(payload);
    }
    try { localStorage.setItem(PROMOS_KEY, JSON.stringify(payload)); } catch (e) {}
    return payload.items;
  };

  StoreData.getActivePromotions = function (list, todayIso) {
    var promos = Array.isArray(list) ? list : StoreData.getPromotions();
    var today = todayIso || StoreData.getTodayIso();
    return promos.filter(function (p) {
      return StoreData.getPromotionStatus(p, today) === 'LIVE';
    });
  };

  StoreData.getPromoForProduct = function (product, list, todayIso) {
    if (!product) return null;
    var activePromos = StoreData.getActivePromotions(list, todayIso);
    var pId = String(product.id || '').toLowerCase();
    var pName = String(product.name || product).trim().toLowerCase();
    var best = null;

    activePromos.forEach(function (promo) {
      (promo.items || []).forEach(function (item) {
        var matchId = pId && item.productId && String(item.productId).toLowerCase() === pId;
        var matchName = pName && item.productName && String(item.productName).trim().toLowerCase() === pName;
        if (!matchId && !matchName) return;
        var promoPrice = Number(item.promoPrice);
        var origPrice = Number(product.price || item.originalPrice || 0);
        if (!(promoPrice >= 0)) return;
        if (!best || promoPrice < best.promoPrice) {
          var savings = Math.max(0, origPrice - promoPrice);
          var pct = origPrice > 0 ? Math.round((savings / origPrice) * 100) : 0;
          best = {
            promoId: promo.id,
            promoName: promo.name,
            badge: promo.badge || 'PROMO',
            startDate: promo.startDate || '',
            endDate: promo.endDate || '',
            originalPrice: origPrice,
            promoPrice: promoPrice,
            savings: savings,
            discountPct: pct,
          };
        }
      });
    });
    return best;
  };
})(typeof window !== 'undefined' ? window : globalThis);
