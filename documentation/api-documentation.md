# FOSPA REST API Specification (`/api/v1`)

Implemented in Phase 2 (FastAPI):

## Public Endpoints
- `GET /api/v1/health`
- `GET /api/v1/storefront/home`
- `GET /api/v1/categories`
- `GET /api/v1/products` (filtering, sorting, pagination, search)
- `GET /api/v1/products/{slug}`
- `GET /api/v1/filters/options`
- `POST /api/v1/cart`, `GET /api/v1/cart`, `POST /api/v1/cart/items`, `PATCH /api/v1/cart/items/{item_id}`, `DELETE /api/v1/cart/items/{item_id}`
- `POST /api/v1/orders/checkout`
- `GET /api/v1/orders/{order_number}/status`

## Admin Endpoints (HTTP-Only JWT Cookie + RBAC)
- `POST /api/v1/admin/auth/login`, `POST /api/v1/admin/auth/logout`, `GET /api/v1/admin/auth/me`
- `GET /api/v1/admin/dashboard/overview`
- `GET/POST /api/v1/admin/products`, `GET/PATCH/DELETE /api/v1/admin/products/{id}`
- `POST/DELETE /api/v1/admin/products/{id}/images`
- `GET/POST/PATCH /api/v1/admin/categories`
- `GET/POST /api/v1/admin/attributes/sizes`, `/colours`
- `PATCH /api/v1/admin/inventory/{variant_id}`
- `GET /api/v1/admin/orders`, `GET /api/v1/admin/orders/{id}`, `PATCH /api/v1/admin/orders/{id}/status`, `POST /api/v1/admin/orders/{id}/payments`
- `GET/PUT /api/v1/admin/settings`
- `GET/POST/PATCH/DELETE /api/v1/admin/banners`
