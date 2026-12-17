/**
 * Bambu Lab Filament Catalog (PLA, PETG, ABS/ASA, TPU)
 * Inspired by https://asia.store.bambulab.com/collections/bambu-lab-3d-printer-filament
 *
 * Includes all individual filament types and colors with live stock status
 * synced via Firebase Firestore (settings/filaments) + localStorage cache.
 */
(function (global) {
  'use strict';

  var FilamentCatalog = (global.FilamentCatalog = global.FilamentCatalog || {});
  var STOCK_KEY = '3dkaki-filament-stock';

  function slug(s) {
    return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  function c(name, hex, inStock, imgFolder) {
    var available = inStock !== false;
    var obj = {
      id: slug(name),
      name: name,
      hex: hex,
      inStock: available,
      defaultQty: available ? 12 : 0,
    };
    if (imgFolder) {
      obj.image = 'assets/' + imgFolder + '/' + slug(name) + '.jpg';
    }
    return obj;
  }

  FilamentCatalog.FAMILIES = ['All', 'PLA', 'PETG', 'ABS / ASA', 'TPU'];

  FilamentCatalog.FILAMENTS = [
    // ======================== PLA ========================
    {
      id: 'pla-basic',
      family: 'PLA',
      name: 'PLA Basic',
      price: 89,
      refillPrice: 79,
      weightKg: 1.0,
      hasRefill: true,
      badge: 'Bestseller',
      desc: 'Everyday high-speed PLA with smooth surface finish and effortless beginner-friendly printing.',
      tags: ['AMS Compatible', '190–230°C', 'Beginner Friendly'],
      colors: [
        c('Jade White', '#f5f6f2', true, 'pla-basic'),
        c('Beige', '#dfd3be', true, 'pla-basic'),
        c('Light Gray', '#c7c9cc', true, 'pla-basic'),
        c('Yellow', '#f4d03f', true, 'pla-basic'),
        c('Sunflower Yellow', '#f2b705', true, 'pla-basic'),
        c('Gold', '#c9a24b', false, 'pla-basic'),
        c('Pumpkin Orange', '#e67e22', true, 'pla-basic'),
        c('Orange', '#f97316', true, 'pla-basic'),
        c('Pink', '#f4a6b8', true, 'pla-basic'),
        c('Hot Pink', '#e83e8c', false, 'pla-basic'),
        c('Magenta', '#c2185b', true, 'pla-basic'),
        c('Red', '#c81d25', true, 'pla-basic'),
        c('Maroon Red', '#7b1e26', true, 'pla-basic'),
        c('Bright Green', '#4cd964', true, 'pla-basic'),
        c('Bambu Green', '#00ae42', true, 'pla-basic'),
        c('Mistletoe Green', '#3f6a4e', true, 'pla-basic'),
        c('Turquoise', '#2ec4b6', true, 'pla-basic'),
        c('Cyan', '#00a8e8', true, 'pla-basic'),
        c('Cobalt Blue', '#1d4ed8', true, 'pla-basic'),
        c('Blue', '#1e64c8', true, 'pla-basic'),
        c('Purple', '#6c3fb5', true, 'pla-basic'),
        c('Indigo Purple', '#4b3b8c', false, 'pla-basic'),
        c('Brown', '#7a4b2b', true, 'pla-basic'),
        c('Cocoa Brown', '#4e3222', true, 'pla-basic'),
        c('Bronze', '#8b6a47', false, 'pla-basic'),
        c('Gray', '#8b8f94', true, 'pla-basic'),
        c('Silver', '#a8aeb4', true, 'pla-basic'),
        c('Blue Grey', '#64748b', true, 'pla-basic'),
        c('Dark Gray', '#4a4d52', true, 'pla-basic'),
        c('Black', '#161616', true, 'pla-basic'),
      ],
    },
    {
      id: 'pla-matte',
      family: 'PLA',
      name: 'PLA Matte',
      price: 89,
      refillPrice: 79,
      weightKg: 1.0,
      hasRefill: true,
      badge: 'Popular',
      desc: 'Low-sheen matte texture that hides layer lines cleanly for architectural and aesthetic prints.',
      tags: ['AMS Compatible', '190–230°C', 'Matte Finish'],
      colors: [
        c('Ivory White', '#f4f1ea', true, 'pla-matte'),
        c('Bone White', '#e6dfd3', true, 'pla-matte'),
        c('Ash Gray', '#a7aaa9', true, 'pla-matte'),
        c('Nardo Gray', '#7d8285', true, 'pla-matte'),
        c('Charcoal', '#262729', true, 'pla-matte'),
        c('Mandarin Orange', '#e86f34', true, 'pla-matte'),
        c('Sakura Pink', '#eab6be', true, 'pla-matte'),
        c('Lemon Yellow', '#efe06c', true, 'pla-matte'),
        c('Scarlet Red', '#c93434', true, 'pla-matte'),
        c('Dark Red', '#7c2529', false, 'pla-matte'),
        c('Plum', '#6d3955', false, 'pla-matte'),
        c('Lilac Purple', '#a58ec4', true, 'pla-matte'),
        c('Ice Blue', '#a8cfe3', true, 'pla-matte'),
        c('Sky Blue', '#5da9d9', true, 'pla-matte'),
        c('Marine Blue', '#1f5e8c', true, 'pla-matte'),
        c('Dark Blue', '#1c3557', true, 'pla-matte'),
        c('Apple Green', '#8ec45d', true, 'pla-matte'),
        c('Grass Green', '#4f9c54', true, 'pla-matte'),
        c('Dark Green', '#27533b', true, 'pla-matte'),
        c('Desert Tan', '#ccb395', true, 'pla-matte'),
        c('Latte Brown', '#b59472', true, 'pla-matte'),
        c('Caramel', '#9d6b43', true, 'pla-matte'),
        c('Terracotta', '#b85c42', false, 'pla-matte'),
        c('Dark Brown', '#5b3f2f', true, 'pla-matte'),
        c('Dark Chocolate', '#3c2920', true, 'pla-matte'),
      ],
    },
    {
      id: 'pla-silk-plus',
      family: 'PLA',
      name: 'PLA Silk+',
      price: 89,
      refillPrice: 79,
      weightKg: 1.0,
      hasRefill: true,
      badge: 'Glossy Silk',
      desc: 'Chrome-like silky gloss with reinforced layer adhesion for decorative props and gifts.',
      tags: ['AMS Compatible', '210–240°C', 'High Gloss'],
      colors: [
        c('Gold', '#d4af37', true, 'pla-silk-plus'),
        c('Silver', '#bfc5cc', true, 'pla-silk-plus'),
        c('Titan Gray', '#6b727a', true, 'pla-silk-plus'),
        c('White', '#f4f4f2', true, 'pla-silk-plus'),
        c('Champagne', '#dec7a4', true, 'pla-silk-plus'),
        c('Rose Gold', '#d89b92', true, 'pla-silk-plus'),
        c('Pink', '#ea8eb0', false, 'pla-silk-plus'),
        c('Candy Red', '#c92a35', true, 'pla-silk-plus'),
        c('Candy Green', '#27a86b', true, 'pla-silk-plus'),
        c('Mint', '#8cd4bc', true, 'pla-silk-plus'),
        c('Baby Blue', '#84bce0', true, 'pla-silk-plus'),
        c('Blue', '#2463b8', true, 'pla-silk-plus'),
        c('Purple', '#764ba2', false, 'pla-silk-plus'),
      ],
    },
    {
      id: 'pla-tough-plus',
      family: 'PLA',
      name: 'PLA Tough+',
      price: 109,
      refillPrice: 99,
      weightKg: 1.0,
      hasRefill: true,
      badge: 'Impact Resistant',
      desc: 'Enhanced toughness and impact resistance while keeping the easy printability of standard PLA.',
      tags: ['AMS Compatible', '190–230°C', 'High Toughness'],
      colors: [
        c('White', '#f5f5f3', true),
        c('Black', '#1b1b1b', true),
        c('Gray', '#8c9096', true),
        c('Silver', '#b6bcc2', false),
        c('Yellow', '#f2ca30', true),
        c('Orange', '#f97316', true),
        c('Cyan', '#12a4d9', false),
        c('Blue', '#2558b5', true),
      ],
    },
    {
      id: 'pla-metal',
      family: 'PLA',
      name: 'PLA Metal',
      price: 109,
      refillPrice: 99,
      weightKg: 1.0,
      hasRefill: true,
      badge: 'Metallic Sheen',
      desc: 'Fine metallic powder luster that gives parts a forged metal aesthetic without abrasive wear.',
      tags: ['AMS Compatible', '190–230°C', 'Metallic Finish'],
      colors: [
        c('Iridium Gold', '#b8974e', true),
        c('Copper Brown', '#9c5a3c', true),
        c('Oxide Green', '#33594a', false),
        c('Cobalt Blue', '#294c7a', true),
        c('Iron Gray', '#4e5257', true),
      ],
    },
    {
      id: 'pla-marble',
      family: 'PLA',
      name: 'PLA Marble',
      price: 109,
      refillPrice: 99,
      weightKg: 1.0,
      hasRefill: true,
      badge: 'Stone Texture',
      desc: 'Realistic speckled marble and granite stone finish ideal for sculptures, vases, and architectural models.',
      tags: ['AMS Compatible', '0.4mm+ Nozzle', 'Stone Finish'],
      colors: [
        c('White Marble', '#eae8e1', true),
        c('Red Granite', '#9e5952', false),
      ],
    },
    {
      id: 'pla-sparkle',
      family: 'PLA',
      name: 'PLA Sparkle',
      price: 109,
      refillPrice: 99,
      weightKg: 1.0,
      hasRefill: true,
      badge: 'Glitter Effect',
      desc: 'Infused with subtle shimmer flecks that sparkle under light and conceal layer lines.',
      tags: ['AMS Compatible', '190–230°C', 'Shimmer'],
      colors: [
        c('Onyx Black', '#222428', true),
        c('Slate Gray', '#606770', true),
        c('Classic Gold', '#b89843', true),
        c('Crimson Red', '#8f2431', false),
        c('Alpine Green', '#275946', true),
        c('Royal Purple', '#4e347a', false),
      ],
    },
    {
      id: 'pla-glow',
      family: 'PLA',
      name: 'PLA Glow',
      price: 119,
      refillPrice: 109,
      weightKg: 1.0,
      hasRefill: true,
      badge: 'Glow in Dark',
      desc: 'Luminous phosphorescent PLA that charges in UV or daylight and glows brightly in the dark.',
      tags: ['Hardened Nozzle', 'AMS Compatible', 'Luminous'],
      colors: [
        c('Glow Green', '#8cf29b', true),
        c('Glow Blue', '#6ec4ff', true),
        c('Glow Yellow', '#f7f07a', false),
        c('Glow Pink', '#ff99c8', false),
        c('Glow Orange', '#ff9f5a', true),
      ],
    },
    {
      id: 'pla-galaxy',
      family: 'PLA',
      name: 'PLA Galaxy',
      price: 119,
      refillPrice: 109,
      weightKg: 1.0,
      hasRefill: true,
      badge: 'Starry Shimmer',
      desc: 'Deep cosmic pigments with multicolored glass-bead sparkle for sci-fi and display pieces.',
      tags: ['AMS Compatible', '190–230°C', 'Multi-Tone'],
      colors: [
        c('Purple', '#482a6b', true),
        c('Nebulae', '#2f4566', true),
        c('Green', '#235244', false),
        c('Brown', '#593b2c', false),
      ],
    },
    {
      id: 'pla-wood',
      family: 'PLA',
      name: 'PLA Wood',
      price: 109,
      refillPrice: 99,
      weightKg: 1.0,
      hasRefill: true,
      badge: 'Natural Wood',
      desc: 'Blended with fine wood powder for warm organic texture and natural matte grain.',
      tags: ['AMS Compatible', 'Dry Recommended', 'Wood Feel'],
      colors: [
        c('Classic Birch', '#e3cfa9', true),
        c('White Oak', '#c9ae85', true),
        c('Ochre Yellow', '#c7974f', false),
        c('Clay Brown', '#9c6c4a', true),
        c('Rosewood', '#6e3a2f', false),
        c('Black Walnut', '#473124', true),
      ],
    },
    {
      id: 'pla-translucent',
      family: 'PLA',
      name: 'PLA Translucent',
      price: 119,
      refillPrice: 109,
      weightKg: 1.0,
      hasRefill: true,
      badge: 'Light Diffusing',
      desc: 'Frosted semi-transparent PLA engineered for lampshades, lightboxes, and translucent enclosures.',
      tags: ['AMS Compatible', '190–230°C', 'Translucent'],
      colors: [
        c('Ice Blue', '#bae6fd', true),
        c('Teal', '#5eead4', true),
        c('Light Jade', '#bbf7d0', true),
        c('Mellow Yellow', '#fef08a', false),
        c('Orange', '#fdba74', true),
        c('Cherry Pink', '#f9a8d4', true),
        c('Red', '#fca5a5', false),
        c('Lavender', '#ddd6fe', true),
        c('Purple', '#c084fc', false),
        c('Blue', '#93c5fd', true),
      ],
    },
    {
      id: 'pla-cf',
      family: 'PLA',
      name: 'PLA-CF',
      price: 129,
      refillPrice: 119,
      weightKg: 1.0,
      hasRefill: true,
      badge: 'Carbon Fiber',
      desc: 'Carbon-fiber reinforced PLA with high stiffness, low warping, and stealth matte finish.',
      tags: ['Hardened Nozzle', 'AMS Compatible', 'High Stiffness'],
      colors: [
        c('Black', '#1c1c1e', true),
        c('Lava Gray', '#585b61', true),
        c('Matcha Green', '#597856', true),
        c('Royal Blue', '#264473', false),
        c('Jeans Blue', '#46617d', true),
        c('Burgundy Red', '#6e2832', false),
        c('Iris Purple', '#4e3c6b', false),
      ],
    },
    {
      id: 'pla-aero',
      family: 'PLA',
      name: 'PLA Aero',
      price: 159,
      refillPrice: 149,
      weightKg: 1.0,
      hasRefill: false,
      badge: 'Lightweight',
      desc: 'Active foaming lightweight PLA that reduces part weight by up to 50% for RC aircraft and drones.',
      tags: ['Foaming PLA', '220–260°C', 'RC & Drones'],
      colors: [
        c('White', '#f4f4f0', true),
        c('Gray', '#94989e', false),
        c('Black', '#212224', true),
      ],
    },
    {
      id: 'pla-basic-gradient',
      family: 'PLA',
      name: 'PLA Basic Gradient',
      price: 109,
      refillPrice: 99,
      weightKg: 1.0,
      hasRefill: false,
      badge: 'Color Transition',
      desc: 'Smooth continuous gradient transitions along the spool for eye-catching single-extruder prints.',
      tags: ['AMS Compatible', '190–230°C', 'Gradient'],
      colors: [
        c('Solar Breeze', '#f97316', true),
        c('Ocean to Meadow', '#14b8a6', true),
        c('Arctic Whisper', '#93c5fd', true),
        c('Cotton Candy Cloud', '#f472b6', false),
        c('Dusk Glare', '#a855f7', true),
        c('Blueberry Bubblegum', '#6366f1', false),
        c('Mint Lime', '#4ade80', true),
      ],
    },

    // ======================== PETG ========================
    {
      id: 'petg-hf',
      family: 'PETG',
      name: 'PETG HF',
      price: 89,
      refillPrice: 79,
      weightKg: 1.0,
      hasRefill: true,
      badge: 'High Speed',
      desc: 'High-flow PETG engineered for 2× faster printing with low stringing, smooth matte-satin luster, and outdoor durability.',
      tags: ['AMS Compatible', 'Dry Before Use', '230–260°C'],
      colors: [
        c('White', '#f6f6f4', true),
        c('Cream', '#ede3cf', true),
        c('Yellow', '#f4cd3b', true),
        c('Orange', '#f97316', true),
        c('Red', '#c92a2a', true),
        c('Lime Green', '#7bc950', false),
        c('Green', '#1e8e4e', true),
        c('Forest Green', '#245238', false),
        c('Lake Blue', '#38a3d1', true),
        c('Blue', '#1f5fb8', true),
        c('Peanut Brown', '#8a5d3b', false),
        c('Gray', '#8c9196', true),
        c('Dark Gray', '#4a4e54', true),
        c('Black', '#171717', true),
      ],
    },
    {
      id: 'petg-basic',
      family: 'PETG',
      name: 'PETG Basic',
      price: 49,
      refillPrice: 45,
      weightKg: 1.0,
      hasRefill: true,
      badge: 'Best Value',
      desc: 'Cost-effective, water- and weather-resistant PETG for functional outdoor brackets and enclosures.',
      tags: ['AMS Compatible', 'Dry Before Use', 'Outdoor Ready'],
      colors: [
        c('Black', '#181818', true, 'petg-basic'),
        c('White', '#f5f5f3', true, 'petg-basic'),
        c('Gray', '#8d9196', true, 'petg-basic'),
        c('Yellow', '#f2cf3d', true, 'petg-basic'),
        c('Orange', '#f37021', true, 'petg-basic'),
        c('Red', '#c82333', true, 'petg-basic'),
        c('Green', '#248f4c', true, 'petg-basic'),
        c('Pine Green', '#27593d', false, 'petg-basic'),
        c('Misty Blue', '#7da2b8', true, 'petg-basic'),
        c('Reflex Blue', '#1c4fb8', true, 'petg-basic'),
        c('Navy Blue', '#1d3257', true, 'petg-basic'),
        c('Dark Beige', '#b8a58b', false, 'petg-basic'),
        c('Dark Brown', '#523828', true, 'petg-basic'),
      ],
    },
    {
      id: 'petg-translucent',
      family: 'PETG',
      name: 'PETG Translucent',
      price: 99,
      refillPrice: 89,
      weightKg: 1.0,
      hasRefill: false,
      badge: 'Crystal Look',
      desc: 'Glass-like optical clarity combined with PETG toughness and chemical resistance.',
      tags: ['AMS Compatible', 'Dry Before Use', 'High Clarity'],
      colors: [
        c('Clear', '#eef2f5', true),
        c('Gray', '#9ca3af', true),
        c('Light Blue', '#7dd3fc', true),
        c('Teal', '#2dd4bf', true),
        c('Olive', '#84a955', false),
        c('Orange', '#fb923c', true),
        c('Pink', '#f472b6', false),
        c('Purple', '#a78bfa', true),
        c('Brown', '#92623c', false),
      ],
    },
    {
      id: 'petg-cf',
      family: 'PETG',
      name: 'PETG-CF',
      price: 139,
      refillPrice: 129,
      weightKg: 1.0,
      hasRefill: true,
      badge: 'Carbon Fiber',
      desc: 'Carbon-fiber reinforced PETG with superior mechanical strength, low creep, and matte carbon texture.',
      tags: ['Hardened Nozzle', 'AMS Compatible', 'High Strength'],
      colors: [
        c('Black', '#1d1e20', true),
        c('Titan Gray', '#5a5e66', true),
        c('Brick Red', '#8c3131', false),
        c('Malachite Green', '#20634d', true),
        c('Indigo Blue', '#294073', false),
        c('Violet Purple', '#523673', false),
      ],
    },

    // ======================== ABS / ASA ========================
    {
      id: 'abs',
      family: 'ABS / ASA',
      name: 'ABS',
      price: 89,
      refillPrice: 79,
      weightKg: 1.0,
      hasRefill: true,
      badge: 'Engineering',
      desc: 'High heat resistance (87°C HDT) and impact durability for automotive, workshop, and mechanical parts.',
      tags: ['Enclosure Required', 'AMS / AMS 2 Pro', '240–270°C'],
      colors: [
        c('Black', '#171717', true, 'abs'),
        c('White', '#f4f4f2', true, 'abs'),
        c('Silver', '#a8aeb5', true, 'abs'),
        c('Red', '#c92127', true, 'abs'),
        c('Orange', '#f37021', true, 'abs'),
        c('Tangerine Yellow', '#f5b82e', false, 'abs'),
        c('Bambu Green', '#00ae42', true, 'abs'),
        c('Olive', '#5e6b3b', false, 'abs'),
        c('Azure', '#38a1db', true, 'abs'),
        c('Blue', '#1e5bb8', true, 'abs'),
        c('Navy Blue', '#1c2f59', true, 'abs'),
      ],
    },
    {
      id: 'abs-gf',
      family: 'ABS / ASA',
      name: 'ABS-GF',
      price: 119,
      refillPrice: 109,
      weightKg: 1.0,
      hasRefill: false,
      badge: 'Glass Fiber',
      desc: 'Glass-fiber reinforced ABS with dramatically reduced warping, higher stiffness, and fine matte surface.',
      tags: ['Hardened Nozzle', 'Enclosure Required', 'Low Warp'],
      colors: [
        c('White', '#f2f2ee', true),
        c('Black', '#1f2022', true),
        c('Gray', '#7a7e85', true),
        c('Red', '#b8292f', false),
        c('Orange', '#e86820', true),
        c('Blue', '#245299', false),
        c('Green', '#2a7a48', false),
      ],
    },
    {
      id: 'asa',
      family: 'ABS / ASA',
      name: 'ASA',
      price: 119,
      refillPrice: 109,
      weightKg: 1.0,
      hasRefill: false,
      badge: 'UV & Weatherproof',
      desc: 'Superior UV, thermal (100°C), and weather resistance—built for long-term outdoor exposure in Sarawak sun & rain.',
      tags: ['Enclosure Required', 'UV Resistant', 'Outdoor Engineering'],
      colors: [
        c('White', '#f5f5f2', true),
        c('Gray', '#80848a', true),
        c('Black', '#18181a', true),
        c('Red', '#bd2626', true),
        c('Green', '#217346', false),
        c('Blue', '#1f539c', false),
      ],
    },
    {
      id: 'asa-aero',
      family: 'ABS / ASA',
      name: 'ASA Aero',
      price: 179,
      refillPrice: 169,
      weightKg: 1.0,
      hasRefill: false,
      badge: 'Outdoor Foaming',
      desc: 'Weather-resistant active foaming ASA combining extreme light weight with UV and heat stability.',
      tags: ['Enclosure Required', 'Foaming ASA', 'UV Resistant'],
      colors: [c('White', '#f3f3ef', false)],
    },
    {
      id: 'asa-cf',
      family: 'ABS / ASA',
      name: 'ASA-CF',
      price: 159,
      refillPrice: 149,
      weightKg: 1.0,
      hasRefill: false,
      badge: 'Outdoor Carbon',
      desc: 'Carbon-fiber reinforced ASA with exceptional outdoor rigidity and dimensional stability.',
      tags: ['Hardened Nozzle', 'Enclosure Required', 'UV + Carbon'],
      colors: [c('Black', '#1c1d1f', true)],
    },

    // ======================== TPU ========================
    {
      id: 'tpu-95a-hf',
      family: 'TPU',
      name: 'TPU 95A HF',
      price: 179,
      refillPrice: 169,
      weightKg: 1.0,
      hasRefill: false,
      badge: 'Flexible High-Speed',
      desc: 'High-flow 95A flexible elastomer that prints up to 3× faster than standard TPU with high tear strength.',
      tags: ['External Spool (No AMS)', 'Dry Before Use', '95A Flexible'],
      colors: [
        c('Black', '#181818', true, 'tpu-95a-hf'),
        c('White', '#f4f4f2', true, 'tpu-95a-hf'),
        c('Gray', '#8c9096', true, 'tpu-95a-hf'),
        c('Yellow', '#f2cf35', false, 'tpu-95a-hf'),
        c('Blue', '#1f64c7', true, 'tpu-95a-hf'),
        c('Red', '#c9252d', true, 'tpu-95a-hf'),
      ],
    },
    {
      id: 'tpu-for-ams',
      family: 'TPU',
      name: 'TPU for AMS',
      price: 189,
      refillPrice: 179,
      weightKg: 1.0,
      hasRefill: false,
      badge: 'AMS Ready TPU',
      desc: '68D Shore hardness flexible TPU specifically engineered for multi-color & multi-material feeding in AMS / AMS lite.',
      tags: ['AMS & AMS lite Ready', 'Dry Before Use', '68D Semi-Flex'],
      colors: [
        c('Black', '#1a1a1c', true),
        c('White', '#f5f5f3', true),
        c('Gray', '#8d9299', true),
        c('Red', '#cc2929', true),
        c('Yellow', '#f2cf30', false),
        c('Neon Green', '#4ade4a', false),
        c('Blue', '#1d5ec4', true),
      ],
    },
    {
      id: 'tpu-85a-90a',
      family: 'TPU',
      name: 'TPU 85A / 90A',
      price: 189,
      refillPrice: 179,
      weightKg: 1.0,
      hasRefill: false,
      badge: 'Ultra-Soft',
      desc: 'Extra-soft rubber-like elasticity for shock absorbers, wearable straps, grips, and soft robotics.',
      tags: ['External Spool (No AMS)', 'Dry Before Use', '85A / 90A Soft'],
      colors: [
        c('Black 90A', '#1c1c1e', true),
        c('White 90A', '#f2f2f0', true),
        c('Frozen 90A', '#cfe4f2', false),
        c('Blaze 90A', '#f97316', true),
        c('Black 85A', '#262628', false),
        c('Flesh 85A', '#e6bfa8', false),
        c('Light Cyan 85A', '#7dd3e8', false),
      ],
    },
  ];

  // Ensure every filament color across all 26 types uses a studio 3D-printed twisted-ball photo
  FilamentCatalog.FILAMENTS.forEach(function (fil) {
    fil.colors.forEach(function (col) {
      if (!col.image) {
        col.image = 'assets/filaments/' + fil.id + '/' + col.id + '.jpg';
      }
    });
  });

  // Stock override map: { "pla-basic::gold": false, ... }
  FilamentCatalog.colorKey = function (filamentId, colorId) {
    return filamentId + '::' + colorId;
  };

  FilamentCatalog.getStockOverrides = function () {
    try {
      return JSON.parse(localStorage.getItem(STOCK_KEY) || '{}') || {};
    } catch (e) {
      return {};
    }
  };

  FilamentCatalog.saveStockOverridesLocal = function (map) {
    try {
      localStorage.setItem(STOCK_KEY, JSON.stringify(map || {}));
    } catch (e) {}
  };

  FilamentCatalog.getColorStockQty = function (filamentId, colorObj, overrides) {
    var map = overrides || FilamentCatalog.getStockOverrides();
    var key = FilamentCatalog.colorKey(filamentId, colorObj.id);
    if (typeof map[key] === 'number' && !isNaN(map[key])) {
      return Math.max(0, Math.floor(map[key]));
    }
    if (typeof map[key] === 'boolean') {
      return map[key] ? (colorObj.defaultQty || 12) : 0;
    }
    return typeof colorObj.defaultQty === 'number'
      ? colorObj.defaultQty
      : (colorObj.inStock !== false ? 12 : 0);
  };

  FilamentCatalog.isColorInStock = function (filamentId, colorObj, overrides) {
    return FilamentCatalog.getColorStockQty(filamentId, colorObj, overrides) > 0;
  };

  FilamentCatalog.loadLiveStock = function () {
    if (global.AppFirestorePublic && global.AppFirestorePublic.fetchSettingsDoc) {
      return global.AppFirestorePublic.fetchSettingsDoc('filaments').then(function (doc) {
        if (doc && doc.stock && typeof doc.stock === 'object') {
          FilamentCatalog.saveStockOverridesLocal(doc.stock);
          return doc.stock;
        }
        return FilamentCatalog.getStockOverrides();
      });
    }
    return Promise.resolve(FilamentCatalog.getStockOverrides());
  };

  FilamentCatalog.findById = function (id) {
    return FilamentCatalog.FILAMENTS.find(function (f) {
      return f.id === id;
    });
  };

  FilamentCatalog.matchFromStoreProductName = function (prodName) {
    var s = String(prodName || '').toLowerCase();
    if (s.indexOf('pla basic') !== -1) return FilamentCatalog.findById('pla-basic');
    if (s.indexOf('pla matte') !== -1) return FilamentCatalog.findById('pla-matte');
    if (s.indexOf('pla silk') !== -1) return FilamentCatalog.findById('pla-silk-plus');
    if (s.indexOf('petg hf') !== -1) return FilamentCatalog.findById('petg-hf');
    if (s.indexOf('petg basic') !== -1) return FilamentCatalog.findById('petg-basic');
    if (s.indexOf('tpu for ams') !== -1) return FilamentCatalog.findById('tpu-for-ams');
    if (s.indexOf('tpu') !== -1) return FilamentCatalog.findById('tpu-95a-hf');
    if (s.indexOf('asa') !== -1) return FilamentCatalog.findById('asa');
    if (s.indexOf('abs') !== -1) return FilamentCatalog.findById('abs');
    return null;
  };

  /**
   * Generates a crisp SVG 3D spool illustration tinted to the exact filament hex color
   * for colors that do not have a local studio JPG photo.
   */
  FilamentCatalog.spoolSvgDataUri = function (hex, label) {
    var safeHex = /^#[0-9a-fA-F]{3,8}$/.test(hex || '') ? hex : '#f97316';
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 260">' +
      '<rect width="320" height="260" fill="#fff7ed"/>' +
      '<ellipse cx="160" cy="212" rx="84" ry="16" fill="#000" opacity="0.08"/>' +
      '<circle cx="160" cy="126" r="78" fill="#2b2b2e"/>' +
      '<circle cx="160" cy="126" r="70" fill="' + safeHex + '" stroke="#111" stroke-opacity="0.18" stroke-width="2"/>' +
      '<circle cx="160" cy="126" r="56" fill="none" stroke="#fff" stroke-opacity="0.22" stroke-width="2"/>' +
      '<circle cx="160" cy="126" r="44" fill="none" stroke="#000" stroke-opacity="0.12" stroke-width="1.5"/>' +
      '<circle cx="160" cy="126" r="32" fill="#f3f3f1" stroke="#d4d4d4" stroke-width="3"/>' +
      '<circle cx="160" cy="126" r="18" fill="#fff7ed" stroke="#ccc" stroke-width="2"/>' +
      '<text x="160" y="242" text-anchor="middle" font-family="Arial,sans-serif" font-size="12" font-weight="700" fill="#111">' +
      String(label || '').replace(/[<>&"]/g, '') +
      '</text>' +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  };
})(typeof window !== 'undefined' ? window : globalThis);
