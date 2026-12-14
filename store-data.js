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
    { id: 'h2d', sortOrder: 12, name: 'Bambu Lab H2D', category: '3D Printers', price: 4999, desc: 'Your personal manufacturing hub.', tag: 'Multi-function', image: 'assets/h2d/1.png', active: true },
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

  StoreData.addOrder = async function (order) {
    var record = Object.assign({}, order);
    var db = getDb();
    if (db) {
      await db.collection('orders').doc(record.id).set(record);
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

  StoreData.deleteOrder = async function (orderId) {
    var db = getDb();
    if (db) {
      await db.collection('orders').doc(orderId).delete();
    }
    var orders = StoreData.getOrders().filter(function (o) {
      return o.id !== orderId;
    });
    StoreData.saveOrders(orders);
    return orders;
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
})(typeof window !== 'undefined' ? window : globalThis);
