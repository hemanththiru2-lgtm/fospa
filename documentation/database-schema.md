# FOSPA PostgreSQL Database Schema

Target normalized schema (implemented in Phase 2 via SQLAlchemy 2.x + Alembic):

- **Auth & Access**: `roles`, `admin_users`, `users`, `addresses`
- **Catalog & Inventory**: `categories`, `products`, `product_images`, `sizes`, `colours`, `product_variants`, `inventory`
- **Cart & Orders**: `carts`, `cart_items`, `orders`, `order_items`, `payment_records`
- **CMS & Config**: `homepage_banners`, `store_settings`

Key invariants:
- `product_variants` uniquely pairs `(product_id, size_id, colour_id)` with its own `sku` and `inventory` row (`stock_quantity >= 0`).
- `orders` enforces `idempotency_key UNIQUE` and stores authoritative server-calculated `subtotal_amount`, `discount_amount`, `shipping_amount`, and `total_amount`.
- `order_items` snapshots `product_code_snapshot`, `product_name_snapshot`, `size_snapshot`, `colour_snapshot`, and `unit_price_snapshot` at purchase time.
