"""Real PostgreSQL / Neon production-readiness integration tests.

Run with:
    uv run pytest -m integration -v
Requires DATABASE_URL pointing to a real PostgreSQL / Neon database.
Never falls back to SQLite.
"""
from __future__ import annotations

import asyncio
import os
import uuid
from collections.abc import AsyncGenerator

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import inspect, select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import settings
from app.core.security import hash_password
from app.database.session import _prepare_engine_url_and_args, get_db
from app.main import app
from app.models import AdminUser, Category, Inventory, Order, Product, Role
from app.schemas.order import CheckoutIn, CheckoutItemIn
from app.services.order_service import OrderService

pytestmark = pytest.mark.integration

REQUIRED_TABLES = {
    "roles",
    "admin_users",
    "users",
    "addresses",
    "categories",
    "sizes",
    "colours",
    "products",
    "product_images",
    "product_variants",
    "inventory",
    "carts",
    "cart_items",
    "orders",
    "order_items",
    "payment_records",
    "homepage_banners",
    "store_settings",
}


def _require_postgres_url() -> str:
    raw = os.environ.get("DATABASE_URL") or settings.database_url
    if not raw or raw.startswith("sqlite"):
        pytest.skip("Real PostgreSQL DATABASE_URL is not configured")
    return raw


@pytest_asyncio.fixture
async def pg_engine():
    raw_url = _require_postgres_url()
    clean_url, connect_args, _ = _prepare_engine_url_and_args(raw_url)
    engine = create_async_engine(clean_url, connect_args=connect_args)
    try:
        yield engine
    finally:
        await engine.dispose()


@pytest_asyncio.fixture
async def pg_client(pg_engine) -> AsyncGenerator[AsyncClient, None]:
    factory = async_sessionmaker(bind=pg_engine, class_=AsyncSession, expire_on_commit=False)

    async def _override_get_db() -> AsyncGenerator[AsyncSession, None]:
        async with factory() as session:
            try:
                yield session
            except Exception:
                await session.rollback()
                raise

    app.dependency_overrides[get_db] = _override_get_db
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as ac:
        yield ac
    app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_pg_schema_18_tables_fks_indexes_and_constraints(pg_engine) -> None:
    def _inspect_schema(sync_conn):
        insp = inspect(sync_conn)
        tables = set(insp.get_table_names())
        fks = {t: insp.get_foreign_keys(t) for t in REQUIRED_TABLES if t in tables}
        indexes = {t: insp.get_indexes(t) for t in REQUIRED_TABLES if t in tables}
        checks = {t: insp.get_check_constraints(t) for t in REQUIRED_TABLES if t in tables}
        return tables, fks, indexes, checks

    async with pg_engine.connect() as conn:
        ver = await conn.scalar(text("SELECT version()"))
        assert "PostgreSQL" in str(ver)

        tables, fks, indexes, checks = await conn.run_sync(_inspect_schema)
        assert REQUIRED_TABLES.issubset(tables), f"Missing tables: {REQUIRED_TABLES - tables}"
        assert len(fks["products"]) >= 1
        assert len(fks["product_variants"]) >= 3
        assert len(fks["order_items"]) >= 3
        assert any(idx["name"] == "ix_products_slug" for idx in indexes["products"])
        assert any(idx["name"] == "ix_orders_status" for idx in indexes["orders"])
        assert len(checks["inventory"]) >= 2
        assert len(checks["products"]) >= 2


@pytest.mark.asyncio
async def test_pg_seed_data_roles_categories_admin(pg_engine) -> None:
    factory = async_sessionmaker(bind=pg_engine, class_=AsyncSession, expire_on_commit=False)
    async with factory() as s:
        roles = {r.name for r in (await s.scalars(select(Role))).all()}
        assert {"super_admin", "catalog_manager", "order_manager"}.issubset(roles)

        cats = {c.slug for c in (await s.scalars(select(Category))).all()}
        assert {"men", "teens", "boys"}.issubset(cats)

        admin = await s.scalar(select(AdminUser).where(AdminUser.email == settings.admin_email))
        assert admin is not None and admin.is_active is True


@pytest.mark.asyncio
async def test_pg_product_create_retrieve_and_rbac(
    pg_engine, pg_client: AsyncClient
) -> None:
    # 1. Unauthenticated admin call rejected
    unauth = await pg_client.get("/api/v1/admin/auth/me")
    assert unauth.status_code == 401

    # 2. Login as super_admin
    login = await pg_client.post(
        "/api/v1/admin/auth/login",
        json={"email": settings.admin_email, "password": settings.admin_password},
    )
    assert login.status_code == 200
    assert login.json()["admin"]["role"] == "super_admin"

    # 3. Create temporary product & retrieve via public GET /products/{slug}
    suffix = uuid.uuid4().hex[:6]
    slug = f"pg-verify-shirt-{suffix}"
    code = f"PG-{suffix.upper()}"

    create_resp = await pg_client.post(
        "/api/v1/admin/products",
        json={
            "productCode": code,
            "name": f"PG Verify Shirt {suffix}",
            "slug": slug,
            "categorySlug": "shirts",
            "genderGroup": "men",
            "basePrice": "1999.00",
            "discountPrice": "1499.00",
            "variants": [{"sizeCode": "M", "colourSlug": "ivory-sand", "initialStock": 5}],
        },
    )
    assert create_resp.status_code == 201, create_resp.text

    get_resp = await pg_client.get(f"/api/v1/products/{slug}")
    assert get_resp.status_code == 200
    assert get_resp.json()["productCode"] == code

    # 4. Verify RBAC: an order_manager cannot create products (403 Forbidden)
    factory = async_sessionmaker(bind=pg_engine, class_=AsyncSession, expire_on_commit=False)
    temp_email = f"ordermgr-{suffix}@fospa.in"
    async with factory() as s:
        om_role = await s.scalar(select(Role).where(Role.name == "order_manager"))
        assert om_role is not None
        om_user = AdminUser(
            email=temp_email,
            password_hash=hash_password("OrderMgr@2026!"),
            full_name="Temp Order Manager",
            role_id=om_role.id,
            is_active=True,
        )
        s.add(om_user)
        await s.commit()

    await pg_client.post(
        "/api/v1/admin/auth/login",
        json={"email": temp_email, "password": "OrderMgr@2026!"},
    )
    forbidden_resp = await pg_client.post(
        "/api/v1/admin/products",
        json={
            "productCode": f"FORBID-{suffix}",
            "name": "Forbidden Product",
            "slug": f"forbidden-{suffix}",
            "categorySlug": "shirts",
            "genderGroup": "men",
            "basePrice": "1000.00",
        },
    )
    assert forbidden_resp.status_code == 403

    # Clean up temporary test product & temporary order_manager user only
    async with factory() as s:
        p = await s.scalar(select(Product).where(Product.slug == slug))
        if p:
            await s.delete(p)
        u = await s.scalar(select(AdminUser).where(AdminUser.email == temp_email))
        if u:
            await s.delete(u)
        await s.commit()


@pytest.mark.asyncio
async def test_pg_concurrent_select_for_update_and_rollback(pg_engine) -> None:
    factory = async_sessionmaker(bind=pg_engine, class_=AsyncSession, expire_on_commit=False)

    async with factory() as s:
        inv = await s.scalar(select(Inventory).where(Inventory.stock_quantity >= 2).limit(1))
        assert inv is not None
        variant_id = inv.variant_id
        orig_stock = inv.stock_quantity
        inv.stock_quantity = 1
        await s.commit()

    created_order_ids: list[str] = []

    async def attempt_checkout(key: str) -> str:
        async with factory() as sess:
            svc = OrderService(sess)
            payload = CheckoutIn(
                idempotency_key=key,
                customer_name="PG Concurrency Test",
                customer_phone="9876500001",
                shipping_address_line1="100 Residency Road",
                shipping_city="Bengaluru",
                shipping_state="Karnataka",
                shipping_pincode="560025",
                items=[CheckoutItemIn(variant_id=variant_id, quantity=1)],
            )
            try:
                order = await svc.create_order(payload)
                created_order_ids.append(order.id)
                return f"OK:{order.id}"
            except Exception as exc:
                await sess.rollback()
                return f"ERR:{type(exc).__name__}"

    results = await asyncio.gather(
        attempt_checkout(str(uuid.uuid4())),
        attempt_checkout(str(uuid.uuid4())),
    )
    assert sum(1 for r in results if r.startswith("OK:")) == 1, results
    assert sum(1 for r in results if r.startswith("ERR:")) == 1, results

    async with factory() as s:
        inv_after = await s.scalar(select(Inventory).where(Inventory.variant_id == variant_id))
        assert inv_after is not None and inv_after.stock_quantity == 0
        # Clean up test order & restore original stock
        for oid in created_order_ids:
            o = await s.scalar(select(Order).where(Order.id == oid))
            if o:
                await s.delete(o)
        inv_after.stock_quantity = orig_stock
        await s.commit()


@pytest.mark.asyncio
async def test_pg_checkout_api_idempotency_whatsapp_and_negative_constraint(
    pg_engine, pg_client: AsyncClient
) -> None:
    prod = (await pg_client.get("/api/v1/products/atelier-pure-linen-mandarin-shirt")).json()
    variant = next(v for v in prod["variants"] if v["stockQuantity"] >= 3)
    variant_id = variant["id"]
    orig_stock = variant["stockQuantity"]
    idem_key = str(uuid.uuid4())

    payload = {
        "idempotencyKey": idem_key,
        "customerName": "Ananya Rao",
        "customerPhone": "9876500002",
        "shippingAddressLine1": "22 Church Street",
        "shippingCity": "Bengaluru",
        "shippingState": "Karnataka",
        "shippingPincode": "560001",
        "items": [{"variantId": variant_id, "quantity": 1}],
        "totalAmount": 1,  # tamper attempt must be ignored
    }

    r1 = await pg_client.post("/api/v1/orders/checkout", json=payload)
    assert r1.status_code == 201, r1.text
    o1 = r1.json()
    assert o1["orderStatus"] == "Pending Confirmation"
    assert o1["paymentStatus"] == "Unpaid"
    assert float(o1["subtotalAmount"]) == float(prod["basePrice"])
    assert o1["whatsappUrl"].startswith("https://wa.me/")
    assert o1["orderNumber"] in o1["whatsappMessage"]

    r2 = await pg_client.post("/api/v1/orders/checkout", json=payload)
    assert r2.status_code == 201
    assert r2.json()["id"] == o1["id"]

    factory = async_sessionmaker(bind=pg_engine, class_=AsyncSession, expire_on_commit=False)
    async with factory() as s:
        inv_after = await s.scalar(select(Inventory).where(Inventory.variant_id == variant_id))
        assert inv_after is not None and inv_after.stock_quantity == orig_stock - 1

        # Verify PostgreSQL CHECK constraint blocks negative stock
        inv_after.stock_quantity = -5
        with pytest.raises(IntegrityError):
            await s.flush()
        await s.rollback()

        # Clean up test order & restore stock
        o = await s.scalar(select(Order).where(Order.id == o1["id"]))
        if o:
            await s.delete(o)
        inv_restore = await s.scalar(select(Inventory).where(Inventory.variant_id == variant_id))
        inv_restore.stock_quantity = orig_stock
        await s.commit()
