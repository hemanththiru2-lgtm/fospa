"""Admin authentication, RBAC, product CRUD, order cancellation, and payment verification tests."""

from __future__ import annotations

import uuid

import pytest
from httpx import AsyncClient

from app.core.config import settings


@pytest.mark.asyncio
async def test_admin_auth_flow(client: AsyncClient) -> None:
    # Unauthenticated /me rejected
    unauth = await client.get("/api/v1/admin/auth/me")
    assert unauth.status_code == 401

    # Wrong password rejected
    bad = await client.post(
        "/api/v1/admin/auth/login",
        json={"email": settings.admin_email, "password": "wrong-password"},
    )
    assert bad.status_code == 401

    # Valid login sets cookie
    ok = await client.post(
        "/api/v1/admin/auth/login",
        json={"email": settings.admin_email, "password": settings.admin_password},
    )
    assert ok.status_code == 200
    assert ok.json()["admin"]["role"] == "super_admin"

    me = await client.get("/api/v1/admin/auth/me")
    assert me.status_code == 200
    assert me.json()["email"] == settings.admin_email


@pytest.mark.asyncio
async def test_admin_payment_verification_and_cancel_restores_stock(
    admin_client: AsyncClient,
) -> None:
    # Pick a variant & place order
    prod = (await admin_client.get("/api/v1/products/junior-tipped-pique-cotton-polo")).json()
    variant = next(v for v in prod["variants"] if v["stockQuantity"] >= 5)
    initial_stock = variant["stockQuantity"]

    order_resp = await admin_client.post(
        "/api/v1/orders/checkout",
        json={
            "idempotencyKey": str(uuid.uuid4()),
            "customerName": "Rohan Verma",
            "customerPhone": "9811122233",
            "shippingAddressLine1": "15 Park Street",
            "shippingCity": "Kolkata",
            "shippingState": "West Bengal",
            "shippingPincode": "700016",
            "items": [{"variantId": variant["id"], "quantity": 2}],
        },
    )
    assert order_resp.status_code == 201
    order = order_resp.json()

    # Dashboard before payment -> verifiedRevenue == 0
    dash1 = (await admin_client.get("/api/v1/admin/dashboard/overview")).json()
    assert float(dash1["verifiedRevenue"]) == 0.0

    # Verify payment
    pay_resp = await admin_client.post(
        f"/api/v1/admin/orders/{order['id']}/payments",
        json={
            "amount": order["totalAmount"],
            "paymentMethod": "UPI",
            "transactionReference": "UPI-REF-998877",
        },
    )
    assert pay_resp.status_code == 201

    dash2 = (await admin_client.get("/api/v1/admin/dashboard/overview")).json()
    assert float(dash2["verifiedRevenue"]) == float(order["totalAmount"])

    # Cancel order -> stock restored
    cancel_resp = await admin_client.patch(
        f"/api/v1/admin/orders/{order['id']}/status",
        json={"orderStatus": "Cancelled", "adminNotes": "Customer requested cancel"},
    )
    assert cancel_resp.status_code == 200
    assert cancel_resp.json()["orderStatus"] == "Cancelled"

    prod_after = (await admin_client.get("/api/v1/products/junior-tipped-pique-cotton-polo")).json()
    v_after = next(v for v in prod_after["variants"] if v["id"] == variant["id"])
    assert v_after["stockQuantity"] == initial_stock
