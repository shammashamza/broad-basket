import { hashPassword } from './security.js';
import { TEMPLATE_DEFAULTS } from './notifications.js';

const DAY = 86400000;

function isoDaysAgo(days, hour = 10, minute = 30) {
  const date = new Date(Date.now() - days * DAY);
  date.setUTCHours(hour, minute, 0, 0);
  return date.toISOString();
}

function futureDays(days) {
  return new Date(Date.now() + days * DAY).toISOString();
}

const DEFAULT_SETTINGS = {
  store_name: 'Broad Basket',
  tagline: 'Little joys & lovely things.',
  support_email: 'hello@broadbasket.qa',
  support_phone: '+974 4444 0184',
  store_address: 'Building 12, Al Dafna, Doha, Qatar',
  currency: 'QAR',
  currency_symbol: 'QAR',
  locale: 'en-QA',
  tax_rate_bps: '0',
  tax_inclusive: '0',
  free_shipping_threshold_cents: '25000',
  low_stock_threshold: '5',
  announcement: 'Free Qatar delivery over QAR 250',
  announcement_enabled: '1',
  checkout_enabled: '1',
  order_timeline_enabled: '1',
  maintenance_mode: '0',
  payment_card: '1',
  payment_cod: '1',
  payment_bank: '0',
  bank_instructions: 'Transfer to Broad Basket, Qatar National Bank, Account 0000 1234 5678. Please include your order number.',
  order_prefix: 'BB',
  returns_window_days: '30',
  hero_kicker: 'New season · Doha',
  hero_title: 'Big joy. Little wonders.',
  hero_subtitle: 'Playful toys, tiny outfits and jewellery with a little sparkle — thoughtfully chosen for the everyday and the once-in-a-while.',
  hero_image: '/assets/editorial/hero.svg',
  story_title: 'Made for play. Chosen with love.',
  story_body: 'Broad Basket began in Doha with a simple idea: a shop where little ones and grown-ups could find something delightful in the same breath. We bring together beautifully made toys, soft everyday clothing, and jewellery with just enough sparkle.',
  story_image: '/assets/editorial/story.svg',
  instagram_url: 'https://instagram.com',
  pinterest_url: 'https://pinterest.com',
  footer_note: 'Curated in Doha. Loved everywhere.',
  meta_description: 'Broad Basket is a Doha concept store for playful toys, beautiful clothing, and fancy jewellery — little joys and lovely things.',
  hero_cta: 'Shop the new edit',
  notification_admin_email: 'hello@broadbasket.qa',
  notify_email_enabled: '0',
  notify_admin_new_order: '1',
  notify_admin_low_stock: '1',
  notify_admin_messages: '1',
  notify_admin_reviews: '1',
  notify_admin_returns: '1',
  notify_admin_accounts: '1',
  notify_customer_order_updates: '1',
  notify_customer_delivery: '1',
  notify_customer_offers: '1',
};

const CATEGORIES = [
  ["Kids' Toys", 'kids-toys', 'Small worlds, big imaginations — beautifully made toys for little hands.', '/assets/products/cloud-bunny.svg', 1],
  ['Clothing', 'clothing', 'Twirl-worthy dresses, soft knits, and everyday pieces for little and big moments.', '/assets/products/saffron-dress.svg', 2],
  ['Fancy Jewellery', 'jewellery', 'A little sparkle for every day — pearls, crystals, and gold-toned treasures.', '/assets/products/pearl-drops.svg', 3],
];

const PRODUCTS = [
  {
    name: 'Cloud Bunny Plush', slug: 'cloud-bunny-plush', sku: 'BB-TOY-001', category: 'kids-toys',
    price: 12900, compare: 15900, cost: 4800, stock: 26, featured: 1, badge: 'Bestseller',
    image: '/assets/products/cloud-bunny.svg',
    description: 'An impossibly soft bunny with long floppy ears, a gentle smile, and just enough fluff to become the favourite. Made for bedtime cuddles, pram adventures, and every quiet moment in between.',
    details: '28 cm tall. OEKO-TEX certified cotton outer. Recycled polyester fill. Embroidered face, no loose parts. Machine wash at 30°C on a gentle cycle. Suitable from birth.',
    tags: ['toys', 'plush', 'bunny', 'baby', 'gift', 'bestseller'],
    gallery: ['/assets/products/rainbow-stacker.svg'],
  },
  {
    name: 'Rainbow Stacker', slug: 'rainbow-stacker', sku: 'BB-TOY-002', category: 'kids-toys',
    price: 16500, compare: 0, cost: 6300, stock: 18, featured: 1, badge: 'Little classic',
    image: '/assets/products/rainbow-stacker.svg',
    description: 'Seven smooth arches in a joyful spectrum, ready to become tunnels, bridges, towers, and whatever else a small imagination decides. Beautiful enough to leave on the shelf.',
    details: 'FSC-certified beech wood. Non-toxic, water-based paint. 7 pieces. Largest arch 28 cm wide. Suitable from 18 months. Wipe clean with a damp cloth.',
    tags: ['toys', 'wooden', 'rainbow', 'montessori', 'toddler'],
    gallery: [],
  },
  {
    name: 'Little Studio Play Kitchen', slug: 'little-studio-play-kitchen', sku: 'BB-TOY-003', category: 'kids-toys',
    price: 49900, compare: 57500, cost: 24000, stock: 4, featured: 1, badge: 'Big love',
    image: '/assets/products/play-kitchen.svg',
    description: 'A proper little kitchen for serious play. Warm wood, soft sage cabinets, turning knobs, and a hob ready for imaginary feasts. Designed to be handed down.',
    details: 'FSC-certified wood with non-toxic finishes. 58 × 30 × 78 cm. Includes two wooden utensils. Some assembly required. Suitable from 3 years. Wipe clean.',
    tags: ['toys', 'play-kitchen', 'wooden', 'imaginative', 'big-gift'],
    gallery: [],
  },
  {
    name: 'Dino Stomp Set', slug: 'dino-stomp-set', sku: 'BB-TOY-004', category: 'kids-toys',
    price: 9500, compare: 0, cost: 3600, stock: 32, featured: 0, badge: '',
    image: '/assets/products/dino-set.svg',
    description: 'Six pocket-sized dinosaurs and a felt volcano for very big adventures. A sturdy little set that travels well and sparks hours of prehistoric storytelling.',
    details: 'Set of 6 wooden dinosaurs and 1 felt volcano. Largest piece 12 cm. Non-toxic paint. Cotton drawstring bag included. Suitable from 3 years.',
    tags: ['toys', 'dinosaurs', 'travel', 'small-world', 'stocking-filler'],
    gallery: [],
  },
  {
    name: 'Moonlight Projector', slug: 'moonlight-projector', sku: 'BB-TOY-005', category: 'kids-toys',
    price: 18900, compare: 21900, cost: 7200, stock: 9, featured: 1, badge: 'New',
    image: '/assets/products/moon-projector.svg',
    description: 'A glowing moon that turns bedtime into a tiny planetarium. Swap the discs to send stars, moons, or friendly sea creatures across the ceiling.',
    details: 'Rechargeable USB-C. 8 interchangeable projection discs. 30-minute auto timer. Warm-white LED. 12 cm diameter. Suitable from 3 years. Wipe clean.',
    tags: ['toys', 'night-light', 'projector', 'bedroom', 'new'],
    gallery: ['/assets/products/cloud-bunny.svg'],
  },
  {
    name: 'Saffron Wrap Dress', slug: 'saffron-wrap-dress', sku: 'BB-CLT-001', category: 'clothing',
    price: 42900, compare: 0, cost: 18500, stock: 12, featured: 1, badge: 'New in',
    image: '/assets/products/saffron-dress.svg',
    description: 'A warm saffron wrap dress with a soft drape and a waist that ties just so. The kind of piece that works for a long lunch, a school run, and everything after.',
    details: 'LENZING™ ECOVERO™ viscose satin. Midi length. True wrap silhouette with adjustable tie. Fully lined bodice. Sizes XS–XL. Hand wash cold or dry clean.',
    tags: ['clothing', 'dress', 'wrap', 'occasion', 'new'],
    gallery: [],
  },
  {
    name: 'Petal Party Dress', slug: 'petal-party-dress', sku: 'BB-CLT-002', category: 'clothing',
    price: 24900, compare: 0, cost: 9800, stock: 16, featured: 1, badge: 'Party ready',
    image: '/assets/products/petal-dress.svg',
    description: 'Layers of soft tulle, a bow at the back, and a swish that demands a twirl. Made for birthdays, celebrations, and all the ordinary days that deserve a little dressing up.',
    details: '100% recycled polyester tulle with cotton lining. Tiered skirt. Adjustable back bow. Sizes 2–8 years. Hand wash cold, line dry. Not intended for sleepwear.',
    tags: ['clothing', 'kids', 'dress', 'party', 'twirl'],
    gallery: [],
  },
  {
    name: 'Cloud Knit Cardigan', slug: 'cloud-knit-cardigan', sku: 'BB-CLT-003', category: 'clothing',
    price: 27900, compare: 0, cost: 11500, stock: 14, featured: 0, badge: '',
    image: '/assets/products/cloud-cardigan.svg',
    description: 'A cloud-soft cotton cardigan with a relaxed shape and delicate shell buttons. Light enough for air-conditioned days, warm enough for early mornings.',
    details: '100% organic cotton knit. Relaxed fit. Shell buttons. Ribbed cuffs and hem. Sizes XS–XL. Machine wash cold on a gentle cycle, dry flat.',
    tags: ['clothing', 'knitwear', 'cardigan', 'everyday', 'soft'],
    gallery: [],
  },
  {
    name: 'Mini Explorer Jacket', slug: 'mini-explorer-jacket', sku: 'BB-CLT-004', category: 'clothing',
    price: 22900, compare: 26900, cost: 9400, stock: 10, featured: 0, badge: '',
    image: '/assets/products/mini-jacket.svg',
    description: 'A sturdy little jacket for puddle jumps, desert evenings, and all the adventures in between. Water-resistant cotton, roomy pockets, and a corduroy collar.',
    details: 'Water-resistant cotton canvas. Corduroy collar. Two front pockets. Full zip with chin guard. Sizes 2–10 years. Machine wash cold, hang dry.',
    tags: ['clothing', 'kids', 'jacket', 'outerwear', 'adventure'],
    gallery: [],
  },
  {
    name: 'Linen Day Set', slug: 'linen-day-set', sku: 'BB-CLT-005', category: 'clothing',
    price: 31900, compare: 0, cost: 13200, stock: 8, featured: 1, badge: 'Softly does it',
    image: '/assets/products/linen-set.svg',
    description: 'A breathable linen top and wide-leg shorts, cut for slow mornings and warm afternoons. Relaxed, effortless, and better with every wash.',
    details: '100% European linen. Relaxed top with shell buttons. Elasticated wide-leg shorts. Sizes XS–XL. Machine wash cold, tumble dry low, warm iron if needed.',
    tags: ['clothing', 'linen', 'set', 'summer', 'everyday'],
    gallery: [],
  },
  {
    name: 'Pearl Drop Earrings', slug: 'pearl-drop-earrings', sku: 'BB-JWL-001', category: 'jewellery',
    price: 29500, compare: 0, cost: 9800, stock: 22, featured: 1, badge: 'Most loved',
    image: '/assets/products/pearl-drops.svg',
    description: 'A delicate gold hoop, a single freshwater pearl, and the kind of quiet shine that goes with everything. Light enough to forget you are wearing them.',
    details: '18k gold-plated brass. Freshwater pearls. 2.5 cm drop. Hypoallergenic sterling silver posts. Nickel-free. Store in the pouch provided. Keep away from perfume and water.',
    tags: ['jewellery', 'earrings', 'pearl', 'gold', 'gift', 'bestseller'],
    gallery: [],
  },
  {
    name: 'Aurora Crystal Necklace', slug: 'aurora-crystal-necklace', sku: 'BB-JWL-002', category: 'jewellery',
    price: 42500, compare: 49500, cost: 16000, stock: 6, featured: 1, badge: 'Limited',
    image: '/assets/products/aurora-necklace.svg',
    description: 'A faceted aurora crystal that catches the light from every angle, suspended on a fine chain. Understated by day, a little magical by night.',
    details: 'Rhodium-plated brass chain. Faceted aurora crystal pendant. 40 cm chain with 5 cm extender. Lobster clasp. Nickel-free. Presented in a Broad Basket gift box.',
    tags: ['jewellery', 'necklace', 'crystal', 'gift', 'occasion', 'limited'],
    gallery: ['/assets/products/pearl-drops.svg'],
  },
  {
    name: 'Gold Bloom Ring', slug: 'gold-bloom-ring', sku: 'BB-JWL-003', category: 'jewellery',
    price: 18500, compare: 0, cost: 5200, stock: 28, featured: 0, badge: '',
    image: '/assets/products/gold-bloom-ring.svg',
    description: 'A sculpted flower with softly folded petals, finished in warm gold. Substantial enough to wear alone, pretty enough to stack.',
    details: '18k gold-plated recycled brass. Adjustable band, fits most sizes. Flower motif 1.8 cm. Nickel-free. Keep dry and store in the pouch provided.',
    tags: ['jewellery', 'ring', 'gold', 'flower', 'gift'],
    gallery: [],
  },
  {
    name: 'Celeste Bracelet', slug: 'celeste-bracelet', sku: 'BB-JWL-004', category: 'jewellery',
    price: 24500, compare: 0, cost: 7800, stock: 15, featured: 0, badge: 'New',
    image: '/assets/products/celeste-bracelet.svg',
    description: 'Sea-glass blue beads threaded on a fine gold chain, with a tiny star charm that moves as you do. A little piece of the ocean for your wrist.',
    details: '18k gold-plated brass. Blue opal glass beads. 17 cm chain with 3 cm extender. Star charm. Nickel-free. Handle with care and keep away from water.',
    tags: ['jewellery', 'bracelet', 'blue', 'beads', 'new'],
    gallery: [],
  },
  {
    name: 'Starburst Hair Pins', slug: 'starburst-hair-pins', sku: 'BB-JWL-005', category: 'jewellery',
    price: 14500, compare: 0, cost: 4200, stock: 30, featured: 0, badge: 'Gift-ready',
    image: '/assets/products/starburst-pins.svg',
    description: 'Four little starbursts to pin into a bun, a braid, or a party hairstyle. An easy gift and an even easier way to add a little sparkle.',
    details: 'Set of 4. Gold-toned metal with faceted crystals. 6 cm pins. Nickel-free. Presented in a Broad Basket gift pouch. Wipe clean with a soft dry cloth.',
    tags: ['jewellery', 'hair', 'pins', 'crystal', 'gift', 'party'],
    gallery: [],
  },
];

const CUSTOMERS = [
  ['Mariam Al-Kuwari', 'mariam.alkuwari@example.com', '+974 5555 0122', 1, 'Doha. Gift wrapping requested on most orders.'],
  ['James Carter', 'james.carter@example.com', '+974 5555 0188', 1, 'Doha. Leave with concierge if out.'],
  ['Hessa Al-Thani', 'hessa.althani@example.com', '+974 5555 0161', 0, 'Prefers WhatsApp updates.'],
  ['Noor Al-Mansouri', 'noor.almansouri@example.com', '+974 5555 0192', 1, 'Doha. Loves the pearl collection.'],
  ['Layla Hassan', 'layla.hassan@example.com', '+971 50 555 0143', 0, 'Dubai. Gift orders for two nieces.'],
  ['Priya Nair', 'priya.nair@example.com', '+974 5555 0188', 1, 'Doha. Prefers early-morning delivery.'],
  ['Sara Ahmed', 'sara.ahmed@example.com', '+974 5555 0142', 0, 'Birthday party shopper.'],
  ['Amara Okafor', 'amara.okafor@example.com', '+974 5555 0177', 1, 'Returning customer. Loves the play kitchen.'],
];

const REVIEWS = [
  [1, 'Mariam A.', 5, 'Instant favourite', 'The bunny has not left my daughter’s side since it arrived. So soft, beautifully made, and the packaging was lovely.', 'approved', 1],
  [2, 'Hessa A.', 5, 'Beautiful heirloom toy', 'The colours are even prettier in person. It lives on the shelf when it is not being made into a tunnel.', 'approved', 5],
  [6, 'Layla H.', 5, 'The perfect dress', 'Wore it to a lunch in Msheireb and felt wonderful. The fabric drapes beautifully and the wrap is easy to adjust.', 'approved', 9],
  [7, 'Sara A.', 5, 'Twirl approved', 'My daughter wore it for her birthday and refused to take it off. The tulle is soft, not scratchy, and the bow is gorgeous.', 'approved', 14],
  [11, 'Priya N.', 5, 'Everyday sparkle', 'Light, elegant, and they go with everything. I have worn them every day since they arrived.', 'approved', 19],
  [12, 'Noor A.', 4, 'Even prettier in person', 'The crystal has a lovely subtle shift in colour. The chain is delicate, so I handle it carefully, but it is beautiful.', 'approved', 24],
  [3, 'Amara O.', 5, 'Worth every riyal', 'Beautiful quality and hours of play already. Assembly was straightforward and the finish is lovely.', 'approved', 29],
  [14, 'Mariam A.', 4, 'Lovely little gift', 'Bought this for a friend and ended up ordering one for myself. The blue beads are really pretty.', 'approved', 35],
  [5, 'Hessa A.', 5, 'Bedtime magic', 'My son asks for the stars every night now. The timer is a genius touch.', 'pending', 0],
  [8, 'Sara A.', 5, 'So soft', 'The cardigan is a lovely weight for Doha evenings. I sized up for a relaxed fit.', 'pending', 1],
  [15, 'Priya N.', 3, 'Pretty but small', 'The pins are delicate and pretty, but smaller than I expected. Check the dimensions before ordering.', 'pending', 2],
];

const ORDERS = [
  {
    daysAgo: 0, number: 'BB-26-1014', customer: 3, status: 'pending', payment: 'pending', fulfillment: 'unfulfilled',
    items: [[1, 1], [11, 1]], method: 'card', note: 'Please include a handwritten note for a birthday.',
  },
  {
    daysAgo: 1, number: 'BB-26-1013', customer: 0, status: 'processing', payment: 'paid', fulfillment: 'unfulfilled',
    items: [[6, 1], [11, 1]], method: 'card', note: '', coupon: 'BROAD10',
  },
  {
    daysAgo: 2, number: 'BB-26-1012', customer: 1, status: 'shipped', payment: 'paid', fulfillment: 'fulfilled',
    items: [[2, 2], [7, 1]], method: 'card', carrier: 'Qatar Post', tracking: 'QP-8842109731', trackingUrl: 'https://www.qatarpost.qa/track',
  },
  {
    daysAgo: 4, number: 'BB-26-1011', customer: 2, status: 'delivered', payment: 'paid', fulfillment: 'fulfilled',
    items: [[12, 1], [15, 1]], method: 'card', carrier: 'Aramex', tracking: 'ARX-2971046631',
  },
  {
    daysAgo: 6, number: 'BB-26-1010', customer: 3, status: 'delivered', payment: 'paid', fulfillment: 'fulfilled',
    items: [[3, 1], [4, 1]], method: 'cod', carrier: 'DHL', tracking: 'JD014600006123456789',
  },
  {
    daysAgo: 8, number: 'BB-26-1009', customer: 4, status: 'cancelled', payment: 'refunded', fulfillment: 'unfulfilled',
    items: [[8, 2], [14, 1]], method: 'card', note: 'Customer changed their mind before dispatch.', refundFull: true,
  },
  {
    daysAgo: 10, number: 'BB-26-1008', customer: 5, status: 'delivered', payment: 'paid', fulfillment: 'fulfilled',
    items: [[7, 1], [13, 1]], method: 'card', carrier: 'Qatar Post', tracking: 'QP-8842109668',
  },
  {
    daysAgo: 14, number: 'BB-26-1007', customer: 0, status: 'delivered', payment: 'paid', fulfillment: 'fulfilled',
    items: [[1, 1], [6, 1], [11, 1]], method: 'card', carrier: 'Aramex', tracking: 'ARX-2971046122', coupon: 'LITTLES50',
  },
  {
    daysAgo: 19, number: 'BB-26-1006', customer: 6, status: 'delivered', payment: 'paid', fulfillment: 'fulfilled',
    items: [[9, 1], [10, 1]], method: 'card', carrier: 'DHL', tracking: 'JD014600006123456790',
  },
  {
    daysAgo: 24, number: 'BB-26-1005', customer: 7, status: 'refunded', payment: 'refunded', fulfillment: 'fulfilled',
    items: [[3, 1]], method: 'card', refundFull: true, carrier: 'Qatar Post', tracking: 'QP-8842109318',
  },
  {
    daysAgo: 30, number: 'BB-26-1004', customer: 7, status: 'delivered', payment: 'paid', fulfillment: 'fulfilled',
    items: [[2, 1], [5, 1], [15, 1]], method: 'card', carrier: 'Aramex', tracking: 'ARX-2971045888',
  },
  {
    daysAgo: 38, number: 'BB-26-1003', customer: 5, status: 'delivered', payment: 'paid', fulfillment: 'fulfilled',
    items: [[6, 1], [12, 1]], method: 'card', carrier: 'Qatar Post', tracking: 'QP-8842109024',
  },
  {
    daysAgo: 46, number: 'BB-26-1002', customer: 2, status: 'delivered', payment: 'paid', fulfillment: 'fulfilled',
    items: [[1, 2], [7, 1]], method: 'card', carrier: 'Aramex', tracking: 'ARX-2971045017',
  },
  {
    daysAgo: 55, number: 'BB-26-1001', customer: 1, status: 'delivered', payment: 'paid', fulfillment: 'fulfilled',
    items: [[10, 1], [8, 1]], method: 'cod', carrier: 'Qatar Post', tracking: 'QP-8842108766',
  },
];

export function seedDatabase(db) {
  const existing = db.prepare('SELECT COUNT(*) AS count FROM staff').get().count;
  if (existing > 0) return false;

  const now = new Date().toISOString();
  const insertSetting = db.prepare('INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)');
  const insertStaff = db.prepare(`
    INSERT INTO staff (name, email, password_hash, role, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, 'active', ?, ?)
  `);
  const insertCategory = db.prepare(`
    INSERT INTO categories (name, slug, description, image_url, sort_order, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, 'active', ?, ?)
  `);
  const insertProduct = db.prepare(`
    INSERT INTO products (name, slug, sku, category_id, description, details, price_cents, compare_price_cents,
      cost_cents, stock, low_stock_threshold, status, featured, image_url, gallery, tags, badge, weight_grams,
      seo_title, seo_description, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 5, 'active', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertCustomer = db.prepare(`
    INSERT INTO customers (name, email, phone, marketing_opt_in, notes, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const insertAddress = db.prepare(`
    INSERT INTO customer_addresses (customer_id, label, name, line1, line2, city, state, postal_code, country, phone, is_default, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);
  const insertOrder = db.prepare(`
    INSERT INTO orders (order_number, customer_id, email, customer_name, phone, status, payment_status,
      fulfillment_status, subtotal_cents, discount_cents, shipping_cents, tax_cents, total_cents, refunded_cents,
      currency, coupon_code, shipping_method, shipping_address, billing_address, payment_method, notes, admin_notes,
      tracking_number, tracking_url, carrier, stock_restored, placed_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'QAR', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
  `);
  const insertItem = db.prepare(`
    INSERT INTO order_items (order_id, product_id, name, sku, image_url, unit_price_cents, qty, total_cents)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertEvent = db.prepare(`
    INSERT INTO order_events (order_id, staff_id, type, message, created_at) VALUES (?, ?, ?, ?, ?)
  `);
  const insertPayment = db.prepare(`
    INSERT INTO payments (order_id, provider, reference, amount_cents, status, created_at) VALUES (?, ?, ?, ?, ?, ?)
  `);
  const insertRefund = db.prepare(`
    INSERT INTO refunds (order_id, amount_cents, reason, status, staff_id, created_at) VALUES (?, ?, ?, 'completed', 1, ?)
  `);
  const insertReview = db.prepare(`
    INSERT INTO reviews (product_id, name, email, rating, title, body, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertCoupon = db.prepare(`
    INSERT INTO coupons (code, description, type, value, min_order_cents, usage_limit, used_count, starts_at, ends_at, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)
  `);
  const insertShipping = db.prepare(`
    INSERT INTO shipping_methods (name, description, rate_cents, free_over_cents, min_order_cents, eta, countries, enabled, sort_order, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
  `);
  const insertTax = db.prepare(`
    INSERT INTO tax_rates (name, country, state, rate_bps, enabled, created_at, updated_at)
    VALUES (?, ?, ?, ?, 1, ?, ?)
  `);
  const insertBanner = db.prepare(`
    INSERT INTO banners (title, subtitle, image_url, link_url, placement, sort_order, enabled, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);
  const insertPage = db.prepare(`
    INSERT INTO pages (title, slug, content, status, seo_title, seo_description, created_at, updated_at)
    VALUES (?, ?, ?, 'published', ?, ?, ?, ?)
  `);
  const insertMessage = db.prepare(`
    INSERT INTO messages (name, email, subject, message, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const insertSubscriber = db.prepare(`
    INSERT INTO subscribers (email, status, source, created_at) VALUES (?, 'subscribed', ?, ?)
  `);
  const insertMedia = db.prepare(`
    INSERT INTO media (filename, url, mime, size_bytes, alt_text, uploaded_by, created_at)
    VALUES (?, ?, 'image/svg+xml', 0, ?, 1, ?)
  `);
  const insertInventory = db.prepare(`
    INSERT INTO inventory_logs (product_id, delta, stock_after, reason, note, staff_id, created_at)
    VALUES (?, ?, ?, ?, ?, 1, ?)
  `);
  const insertTemplate = db.prepare(`
    INSERT INTO notification_templates (template_key, name, audience, subject, body, channels, enabled, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);
  const insertCustomerAccount = db.prepare(`
    INSERT INTO customer_accounts (customer_id, email, password_hash, status, email_verified_at, created_at, updated_at)
    VALUES (?, ?, ?, 'active', ?, ?, ?)
  `);
  const insertCustomerPreferences = db.prepare(`
    INSERT INTO customer_preferences (customer_id, order_updates, delivery_updates, offers, in_app, email_updates, updated_at)
    VALUES (?, 1, 1, 1, 1, 1, ?)
  `);
  const insertNotification = db.prepare(`
    INSERT INTO notifications (audience, customer_id, type, title, body, link, read_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertCustomerAudit = db.prepare(`
    INSERT INTO audit_logs (staff_id, staff_name, action, entity_type, entity_id, details, ip, created_at)
    VALUES (NULL, ?, ?, 'customer', ?, ?, '127.0.0.1', ?)
  `);

  db.exec('BEGIN');
  try {
    for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) insertSetting.run(key, value, now);
    for (const template of TEMPLATE_DEFAULTS) {
      insertTemplate.run(template.key, template.name, template.audience, template.subject, template.body, template.channels, now, now);
    }

    const staff = [
      ['Mariam Al-Kuwari', 'admin@broadbasket.qa', 'Basket2026!', 'owner'],
      ['Remy Park', 'manager@broadbasket.qa', 'Manager2026!', 'admin'],
      ['Sam Rivera', 'support@broadbasket.qa', 'Support2026!', 'support'],
    ];
    for (const [name, mail, password, role] of staff) {
      insertStaff.run(name, mail, hashPassword(password), role, now, now);
    }

    const categoryIds = {};
    for (const [name, slug, description, image, sort] of CATEGORIES) {
      const result = insertCategory.run(name, slug, description, image, sort, now, now);
      categoryIds[slug] = Number(result.lastInsertRowid);
    }

    const productIds = [];
    for (const product of PRODUCTS) {
      const result = insertProduct.run(
        product.name, product.slug, product.sku, categoryIds[product.category], product.description,
        product.details, product.price, product.compare, product.cost, product.stock, product.featured,
        product.image, JSON.stringify(product.gallery), JSON.stringify(product.tags), product.badge,
        product.weight_grams ?? 500, `${product.name} | Broad Basket`,
        product.description.slice(0, 155), now, now,
      );
      productIds.push(Number(result.lastInsertRowid));
      insertInventory.run(productIds.at(-1), product.stock, product.stock, 'opening_stock', 'Initial inventory', now);
    }

    const customerIds = [];
    for (const [name, mail, phone, optIn, notes] of CUSTOMERS) {
      const result = insertCustomer.run(name, mail, phone, optIn, notes, now, now);
      customerIds.push(Number(result.lastInsertRowid));
    }

    insertCustomerAccount.run(
      customerIds[0], 'mariam.alkuwari@example.com', hashPassword('Customer2026!'), isoDaysAgo(120), isoDaysAgo(120), now,
    );
    for (const customerId of customerIds) insertCustomerPreferences.run(customerId, now);
    insertCustomerAudit.run(
      'Customer: Mariam Al-Kuwari', 'customer.account_verified', String(customerIds[0]),
      'Customer account created and email verified.', isoDaysAgo(120),
    );

    const addresses = [
      ['Mariam Al-Kuwari', 'Villa 8, Al Thumama Street', 'Al Thumama', 'Doha', '', '00000', 'Qatar', 'Home'],
      ['James Carter', 'Apartment 1204, Porto Arabia', 'The Pearl', 'Doha', '', '00000', 'Qatar', 'Home'],
      ['Hessa Al-Thani', 'Villa 22, West Bay Lagoon', '', 'Doha', '', '00000', 'Qatar', 'Home'],
      ['Noor Al-Mansouri', 'Villa 14, Al Sadd Street', '', 'Doha', '', '00000', 'Qatar', 'Home'],
      ['Layla Hassan', 'Marina Gate 2, Dubai Marina', '', 'Dubai', '', '00000', 'United Arab Emirates', 'Home'],
      ['Priya Nair', 'Apartment 705, Al Sadd Residences', '', 'Doha', '', '00000', 'Qatar', 'Home'],
      ['Sara Ahmed', 'Villa 5, Al Waab Street', '', 'Doha', '', '00000', 'Qatar', 'Home'],
      ['Amara Okafor', 'Apartment 310, Msheireb Downtown', '', 'Doha', '', '00000', 'Qatar', 'Home'],
    ];
    addresses.forEach((address, index) => {
      const [name, line1, line2, city, state, postal, country, label] = address;
      insertAddress.run(customerIds[index], label, name, line1, line2, city, state, postal, country, CUSTOMERS[index][2], now);
    });

    for (const [productId, name, rating, title, body, status, days] of REVIEWS) {
      insertReview.run(productId, name, '', rating, title, body, status, isoDaysAgo(days), isoDaysAgo(days));
    }

    insertCoupon.run('BROAD10', '10% off your first Broad Basket order', 'percentage', 10, 0, 0, 18, isoDaysAgo(60), futureDays(120), now, now);
    insertCoupon.run('LITTLES50', 'QAR 50 off orders over QAR 300', 'fixed', 5000, 30000, 200, 34, isoDaysAgo(30), futureDays(60), now, now);
    insertCoupon.run('FREESHIP', 'Complimentary standard delivery', 'free_shipping', 0, 15000, 100, 7, isoDaysAgo(15), futureDays(45), now, now);

    insertShipping.run('Doha standard', 'Tracked delivery across Qatar, carefully packed.', 2500, 25000, 0, '1–3 business days', 'Qatar', 1, now, now);
    insertShipping.run('Doha express', 'Priority handling and next-day delivery in Doha.', 5000, 0, 0, 'Next business day', 'Qatar', 2, now, now);
    insertShipping.run('GCC delivery', 'Tracked delivery across the Gulf.', 7500, 0, 0, '4–7 business days', 'United Arab Emirates, Saudi Arabia, Bahrain, Kuwait, Oman', 3, now, now);
    insertShipping.run('Worldwide delivery', 'Tracked international delivery.', 12000, 0, 0, '7–12 business days', 'United Kingdom, United States, France, Germany, India, Sweden, Canada, Australia, Japan, Singapore', 4, now, now);
    insertTax.run('Qatar — no VAT', 'Qatar', '', 0, now, now);

    insertBanner.run('Little worlds, big imaginations', 'Wooden toys, soft friends, and everyday adventures for small hands.', '/assets/editorial/banner-toys.svg', '#/shop?category=kids-toys', 'home', 1, now, now);
    insertBanner.run('A little sparkle, every day', 'Pearls, crystals, and gold-toned treasures for the moments worth remembering.', '/assets/editorial/banner-jewellery.svg', '#/shop?category=jewellery', 'home', 2, now, now);
    insertBanner.run('Dress for the little moments', 'Soft linen, twirl-worthy tulle, and knits made for every day.', '/assets/editorial/banner-clothing.svg', '#/shop?category=clothing', 'home', 3, now, now);

    insertPage.run('Our Story', 'about', `<p>Broad Basket began in Doha with a simple idea: a shop where little ones and grown-ups could find something delightful in the same breath.</p>
<p>We bring together beautifully made toys, soft everyday clothing, and jewellery with just enough sparkle. Some pieces are made for play, some for twirling, and some for the quiet pleasure of wearing something lovely.</p>
<p>Our edit is deliberately broad but never crowded. We choose things for their materials, their makers, and the way they make an ordinary day feel a little more special.</p>
<h3>What we look for</h3>
<p><strong>Made to be loved.</strong> Toys that invite imagination, clothes that feel good against the skin, and jewellery you reach for again and again.</p>
<p><strong>Thoughtful materials.</strong> Organic cotton, FSC wood, recycled metals, freshwater pearls, and fabrics chosen to last.</p>
<p><strong>A little joy.</strong> The best things do not have to be serious. We believe in colour, play, and a bit of everyday sparkle.</p>
<p>Thank you for stopping by. We hope you find something that makes you smile.</p>`, 'Our Story | Broad Basket', 'The story behind Broad Basket, a Doha concept store for toys, clothing, and fancy jewellery.', now, now);
    insertPage.run('Shipping & Returns', 'shipping-returns', `<h3>Delivery in Qatar</h3>
<p>Doha standard delivery is QAR 25 and complimentary on orders over QAR 250. Express delivery is available at checkout for QAR 50. Orders placed before 2pm are usually prepared the same day.</p>
<h3>GCC & international</h3>
<p>We deliver across the GCC for QAR 75 and to selected international destinations for QAR 120. Delivery times and tracking are shown at checkout.</p>
<h3>Returns</h3>
<p>If something isn't quite right, you may return it within 30 days of delivery in its original condition. For hygiene reasons, earrings and hair accessories cannot be returned unless faulty. Start a return by emailing <a href="mailto:hello@broadbasket.qa">hello@broadbasket.qa</a> with your order number.</p>
<h3>Damaged or missing pieces</h3>
<p>We pack carefully, but things happen. Send us a photo within 7 days of delivery and we will make it right with a replacement or refund.</p>`, 'Shipping & Returns | Broad Basket', 'Delivery across Qatar and the GCC, plus our 30-day return policy.', now, now);
    insertPage.run('Care Guide', 'care-guide', `<h3>Toys</h3><p>Wipe wooden toys with a damp cloth and dry immediately. Plush toys can be machine washed at 30°C on a gentle cycle, then air dried. Keep toys away from prolonged direct sunlight.</p>
<h3>Clothing</h3><p>Wash natural fabrics cold on a gentle cycle. Turn prints and delicate pieces inside out, dry flat in the shade, and avoid tumble drying where possible.</p>
<h3>Jewellery</h3><p>Put jewellery on last and take it off first. Keep it away from perfume, water, and harsh cleaners. Store each piece in its pouch or box and wipe with a soft dry cloth after wearing.</p>
<h3>Small parts</h3><p>Inspect toys regularly for loose parts or damage. Always follow the age guidance on each product and supervise play with small pieces.</p>`, 'Care Guide | Broad Basket', 'How to care for toys, clothing, and jewellery from Broad Basket.', now, now);
    insertPage.run('Privacy', 'privacy', `<p>This demonstration store shows how a small ecommerce studio can manage its storefront, customer accounts, and notifications. It is not a live commercial service.</p>
<h3>What we collect</h3>
<p>When you create an account, we store your name, email address, phone number, password hash, email-verification status, order history, delivery addresses, notification preferences, and notifications. When you place an order we store the delivery and billing details, order lines, payments, and status timeline. This information is stored in a local SQLite database on the machine running the application.</p>
<h3>How it is used</h3>
<p>Your account is used to authenticate you, show only your own orders, deliver the notifications you request, and respond to support messages. Transactional emails and in-app notifications are recorded so the store team can audit delivery. No real payment information is collected and card payments are simulated.</p>
<h3>Email and notifications</h3>
<p>Verification, password-reset, order, delivery, and cancellation emails are transactional. Marketing notes are optional and controlled by your account preferences. You can switch individual notification channels on or off in <a href="#/account?tab=profile">Profile &amp; preferences</a>.</p>
<h3>Your rights</h3>
<p>You can download a machine-readable copy of your account data from your account page, correct your profile details, manage notification preferences, and permanently delete your account. Deleting your account removes your profile, addresses, preferences, and notifications. Order records are retained in anonymised form for accounting and fraud prevention.</p>
<h3>Security</h3>
<p>Passwords are stored with Node's scrypt and a unique salt. Customer and staff sessions use HttpOnly, SameSite cookies; every account mutation requires a per-session CSRF token. Authentication, order access, profile changes, notification preference changes, and account deletion are written to the audit log.</p>
<h3>Contact</h3>
<p>For privacy questions about this demo, contact <a href="mailto:hello@broadbasket.qa">hello@broadbasket.qa</a>.</p>`, 'Privacy | Broad Basket', 'How Broad Basket handles customer accounts, orders, notifications, and privacy rights.', now, now);

    insertMessage.run('Clara Bennett', 'clara.bennett@example.com', 'Birthday gift wrap', 'Hello! I have just placed an order for the Cloud Bunny and Pearl Drop Earrings. Could both be gift wrapped separately with two little notes?', 'new', isoDaysAgo(0, 15, 5), isoDaysAgo(0, 15, 5));
    insertMessage.run('Owen Hart', 'owen.hart@example.com', 'Order BB-26-1012', 'Could you confirm whether my order has shipped? We need it before Friday for a birthday. Happy to pay for an upgrade.', 'open', isoDaysAgo(1, 9, 12), isoDaysAgo(1, 9, 12));
    insertMessage.run('Leila Haddad', 'leila.haddad@example.com', 'Personal shopping', 'I am looking for a first birthday gift and a little something for the mother. Do you offer personal shopping appointments at your Doha studio?', 'closed', isoDaysAgo(7, 11, 30), isoDaysAgo(6, 10, 0));

    for (const subscriber of ['mariam.alkuwari@example.com', 'james.carter@example.com', 'hessa.althani@example.com', 'priya.nair@example.com', 'noor.almansouri@example.com', 'amara.okafor@example.com', 'clara.bennett@example.com']) {
      insertSubscriber.run(subscriber, 'storefront', isoDaysAgo(Math.floor(Math.random() * 50)));
    }

    const mediaAssets = [
      ['cloud-bunny.svg', '/assets/products/cloud-bunny.svg', 'Cloud Bunny plush'],
      ['saffron-dress.svg', '/assets/products/saffron-dress.svg', 'Saffron wrap dress'],
      ['pearl-drops.svg', '/assets/products/pearl-drops.svg', 'Pearl drop earrings'],
      ['hero.svg', '/assets/editorial/hero.svg', 'Broad Basket hero editorial image'],
    ];
    for (const [filename, url, alt] of mediaAssets) insertMedia.run(filename, url, alt, isoDaysAgo(20));

    const productById = new Map(PRODUCTS.map((product, index) => [productIds[index], product]));
    const orderItemLookup = new Map();

    for (const order of ORDERS) {
      const customer = CUSTOMERS[order.customer];
      const customerId = customerIds[order.customer];
      const address = addresses[order.customer];
      const addressObj = {
        name: customer[0], line1: address[1], line2: address[2], city: address[3],
        state: address[4], postalCode: address[5], country: address[6], phone: customer[2],
      };
      const items = order.items.map(([productId, qty]) => {
        const product = productById.get(productId);
        return { productId, name: product.name, sku: product.sku, image: product.image, price: product.price, qty };
      });
      const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
      let discount = 0;
      if (order.coupon === 'BROAD10') discount = Math.round(subtotal * 0.1);
      if (order.coupon === 'LITTLES50') discount = 5000;
      if (order.coupon === 'FREESHIP') discount = 0;
      let shipping = subtotal >= 25000 ? 0 : 2500;
      if (order.coupon === 'FREESHIP') shipping = 0;
      const tax = 0;
      const total = subtotal - discount + shipping + tax;
      const refundAmount = order.refundFull ? total : (order.refund ?? 0);
      const placed = isoDaysAgo(order.daysAgo, 9 + (order.daysAgo % 8), 12);
      const updated = isoDaysAgo(Math.max(0, order.daysAgo - 1), 14, 5);
      const result = insertOrder.run(
        order.number, customerId, customer[1], customer[0], customer[2], order.status, order.payment,
        order.fulfillment, subtotal, discount, shipping, tax, total, refundAmount,
        order.coupon ?? '', 'Doha standard', JSON.stringify(addressObj), JSON.stringify(addressObj),
        order.method, order.note ?? '', '', order.tracking ?? '', order.trackingUrl ?? '', order.carrier ?? '',
        placed, updated,
      );
      const orderId = Number(result.lastInsertRowid);
      for (const item of items) {
        insertItem.run(orderId, item.productId, item.name, item.sku, item.image, item.price, item.qty, item.price * item.qty);
      }
      orderItemLookup.set(order.number, { id: orderId, total, items, customerId });
      insertEvent.run(orderId, null, 'order_placed', `Order ${order.number} placed by ${customer[0]}.`, placed);
      if (order.payment === 'paid' || order.payment === 'refunded') {
        insertPayment.run(orderId, order.method === 'cod' ? 'cash_on_delivery' : 'card', `PAY-${order.number.slice(-4)}-${Math.floor(Math.random() * 9000 + 1000)}`, total, order.payment === 'refunded' ? 'refunded' : 'paid', placed);
      }
      if (order.status === 'processing') insertEvent.run(orderId, 2, 'status_changed', 'Payment confirmed. Order moved to processing.', updated);
      if (['shipped', 'delivered'].includes(order.status)) {
        insertEvent.run(orderId, 2, 'fulfilled', `Package handed to ${order.carrier}.`, updated);
        if (order.tracking) insertEvent.run(orderId, 2, 'tracking_added', `Tracking number added: ${order.tracking}.`, updated);
      }
      if (order.status === 'delivered') insertEvent.run(orderId, null, 'delivered', 'Order marked as delivered.', isoDaysAgo(Math.max(0, order.daysAgo - 2), 16, 30));
      if (order.status === 'cancelled') insertEvent.run(orderId, 1, 'status_changed', 'Order cancelled and payment refunded.', updated);
      if (order.status === 'refunded') insertEvent.run(orderId, 1, 'refunded', 'Order refunded after return.', updated);
      if (refundAmount) {
        insertRefund.run(orderId, refundAmount, order.status === 'refunded' ? 'Return accepted — item received in original condition.' : 'Cancelled before dispatch.', updated);
      }
    }

    const deliveredOrder = orderItemLookup.get('BB-26-1007');
    const deliveredOrder2 = orderItemLookup.get('BB-26-1004');
    const insertReturn = db.prepare(`
      INSERT INTO returns (order_id, status, reason, items, admin_notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    insertReturn.run(deliveredOrder.id, 'requested', 'The dress is beautiful but the fit is not right for me. Would like to return it.', JSON.stringify([{ name: 'Saffron Wrap Dress', qty: 1 }]), '', isoDaysAgo(3), isoDaysAgo(3));
    insertReturn.run(deliveredOrder2.id, 'approved', 'The projector box arrived dented and the moon has a small scratch.', JSON.stringify([{ name: 'Moonlight Projector', qty: 1 }]), 'Replacement approved. Return label sent.', isoDaysAgo(8), isoDaysAgo(7));

    const pendingOrder = orderItemLookup.get('BB-26-1014');
    const deliveredOrderForCustomer = orderItemLookup.get('BB-26-1007');
    insertNotification.run(
      'admin', null, 'admin_new_order', 'New order BB-26-1014 · QAR 424.00',
      'Noor Al-Mansouri placed order BB-26-1014 with 2 items. Open the order to review payment and fulfilment.',
      `#/orders/${pendingOrder.id}`, null, isoDaysAgo(0, 9, 12),
    );
    insertNotification.run(
      'admin', null, 'admin_message', 'New customer message from Clara Bennett',
      'Clara asks whether the Cloud Bunny and Pearl Drop Earrings can be gift wrapped separately.',
      '#/messages', null, isoDaysAgo(0, 15, 5),
    );
    insertNotification.run(
      'admin', null, 'admin_low_stock', 'Low stock: Little Studio Play Kitchen',
      'Little Studio Play Kitchen is down to 4 units (threshold 5). Restock before it sells out.',
      '#/inventory', null, isoDaysAgo(1, 11, 0),
    );
    insertNotification.run(
      'admin', null, 'admin_review', 'New review for Moonlight Projector',
      'Hessa A. left a 5-star review: “Bedtime magic.” Awaiting moderation.',
      '#/reviews', null, isoDaysAgo(0, 10, 20),
    );
    insertNotification.run(
      'admin', null, 'admin_new_order', 'New order BB-26-1013 · QAR 651.60',
      'Mariam Al-Kuwari placed order BB-26-1013. Payment is confirmed.',
      `#/orders/${orderItemLookup.get('BB-26-1013').id}`, isoDaysAgo(1, 15, 0), isoDaysAgo(1, 14, 0),
    );
    insertNotification.run(
      'customer', customerIds[0], 'order_created', 'We have your Broad Basket order BB-26-1013',
      'Thank you, Mariam. We are preparing your order and will let you know as soon as it is on its way.',
      '#/order/BB-26-1013', isoDaysAgo(1, 14, 20), isoDaysAgo(1, 14, 15),
    );
    insertNotification.run(
      'customer', customerIds[0], 'order_delivered', 'Your Broad Basket order has arrived',
      'Order BB-26-1007 is marked as delivered. We hope every little thing brings joy.',
      '#/order/BB-26-1007', isoDaysAgo(11, 9, 0), isoDaysAgo(12, 17, 0),
    );
    insertNotification.run(
      'customer', customerIds[0], 'customer_welcome', 'A little welcome treat',
      'Your account is ready. Enjoy 10% off your next order with code BROAD10.',
      '#/shop', null, isoDaysAgo(120, 9, 0),
    );
    insertCustomerAudit.run(
      'Customer: Mariam Al-Kuwari', 'customer.login', String(customerIds[0]),
      'Customer signed in from Doha.', isoDaysAgo(0, 16, 40),
    );
    db.prepare(`
      UPDATE customers SET total_spent_cents = (
        SELECT COALESCE(SUM(total_cents - refunded_cents), 0) FROM orders WHERE orders.customer_id = customers.id AND status NOT IN ('cancelled')
      ), order_count = (SELECT COUNT(*) FROM orders WHERE orders.customer_id = customers.id),
      last_order_at = (SELECT MAX(placed_at) FROM orders WHERE orders.customer_id = customers.id)
    `).run();

    db.prepare(`
      INSERT INTO audit_logs (staff_id, staff_name, action, entity_type, entity_id, details, ip, created_at)
      VALUES (1, 'Mariam Al-Kuwari', 'settings.updated', 'settings', '', 'Broad Basket storefront configured for launch.', '127.0.0.1', ?)
    `).run(isoDaysAgo(20));

    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  return true;
}

export function resetDatabase(db) {
  db.exec('PRAGMA foreign_keys = OFF');
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
  db.exec('BEGIN');
  try {
    for (const { name } of tables) db.exec(`DROP TABLE IF EXISTS "${name}"`);
    db.exec('PRAGMA user_version = 0');
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  } finally {
    db.exec('PRAGMA foreign_keys = ON');
  }
}
