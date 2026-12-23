-- =============================================================================
-- ShopSphere Optional Sample Product Data
-- =============================================================================
--
-- OPTIONAL SEED DATA ONLY:
--   - This file inserts 10 sample products matching the initial storefront
--     catalog in frontend/src/data/products.js.
--   - It does NOT create users, admin accounts, passwords, JWTs, or orders.
--   - It is NOT executed automatically by Spring Boot.
--   - Run only if you want sample catalog items instead of adding products
--     manually through the Admin Dashboard. Avoid running repeatedly against an
--     already populated `products` table (as `products.name` is non-unique).
-- =============================================================================

USE shopsphere;

INSERT INTO products (name, description, price, image_url, category, stock, discount, rating)
VALUES
  (
    'Studio Wireless Headphones',
    'Lose yourself in rich, balanced sound. With adaptive noise cancelling, a featherlight fit, and 40 hours of listening, your soundtrack goes everywhere.',
    129.00,
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=720&q=85',
    'Electronics',
    12,
    23.67,
    4.9
  ),
  (
    'Everyday Canvas Tote',
    'A considered carryall for daily adventures. Crafted from durable, responsibly sourced canvas with a roomy interior and thoughtful pockets.',
    48.00,
    'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=720&q=85',
    'Fashion',
    18,
    25.00,
    4.8
  ),
  (
    'Sculpted Ceramic Set',
    'Bring an artful touch to everyday rituals. This hand-finished ceramic set pairs beautifully shaped forms with a soft, tactile glaze.',
    72.00,
    'https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?auto=format&fit=crop&w=720&q=85',
    'Home & Living',
    9,
    0.00,
    4.7
  ),
  (
    'Form Minimal Watch',
    'Understated by design. A precision quartz movement, a brushed stainless steel case, and a refined interchangeable strap make time look good.',
    145.00,
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=720&q=85',
    'Accessories',
    7,
    21.62,
    4.9
  ),
  (
    'Daily Glow Serum',
    'A lightweight daily serum with a fresh, dewy finish. Formulated with brightening botanicals to leave skin feeling calm, hydrated, and luminous.',
    38.00,
    'https://images.unsplash.com/photo-1612817288484-6f916006741a?auto=format&fit=crop&w=720&q=85',
    'Beauty',
    24,
    20.83,
    4.8
  ),
  (
    'Pebble Bluetooth Speaker',
    'Big sound, small footprint. Take your playlists from slow mornings to late-night gatherings with room-filling audio and all-day battery life.',
    89.00,
    'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=720&q=85',
    'Electronics',
    15,
    0.00,
    4.6
  ),
  (
    'Relaxed Linen Shirt',
    'Easy, breathable linen with a relaxed drape. An effortless wardrobe staple made for sunlit weekends and everyday layering.',
    76.00,
    'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=720&q=85',
    'Fashion',
    11,
    20.00,
    4.7
  ),
  (
    'Arc Table Lamp',
    'A sculptural silhouette and a soft, warm glow. This compact lamp brings a little atmosphere to bedside tables, desks, and reading corners.',
    118.00,
    'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=720&q=85',
    'Home & Living',
    6,
    20.27,
    4.8
  ),
  (
    'Solstice Sunglasses',
    'A timeless frame with modern UV400 protection. Lightweight, flattering, and ready for every bright day ahead.',
    64.00,
    'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=720&q=85',
    'Accessories',
    13,
    0.00,
    4.6
  ),
  (
    'Cloud Soft Face Cream',
    'A comforting daily moisturizer that melts in without feeling heavy. Thoughtful ingredients help lock in hydration and leave skin soft and balanced.',
    42.00,
    'https://images.unsplash.com/photo-1556229010-6c3f2c9ca5f8?auto=format&fit=crop&w=720&q=85',
    'Beauty',
    20,
    22.22,
    4.9
  );
