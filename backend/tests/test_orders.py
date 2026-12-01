"""Order checkout, idempotency, server-side pricing, and stock deduction tests."""

from __future__ import annotations

import uuid

import pytest
from httpx import AsyncClient


async def _pick_in_stock_variant(client: AsyncClient) -> tuple[str, float, int]:
    resp = await client.get("/api/v1/products/atelier-pure-linen-mandarin-shirt")
    prod = resp.json()
    for v in prod["variants"]:
        if v["stockQuantity"] >= 3:
            return v["id"], float(prod["basePrice"]), v["stockQuantity"]
    raise AssertionError("No in-stock variant found")


@pytest.mark.asyncio
async def test_checkout_idempotency_and_server_pricing(client: AsyncClient) -> None:
    variant_id, expected_price, initial_stock = await _pick_in_stock_variant(client)
    idem_key = str(uuid.uuid4())

    payload = {
        "idempotencyKey": idem_key,
        "customerName": "Aarav Sharma",
        "customerPhone": "+91 9876543210",
        "shippingAddressLine1": "42 Indiranagar 100 Feet Road",
        "shippingCity": "Bengaluru",
        "shippingState": "Karnataka",
        "shippingPincode": "560038",
        "items": [{"variantId": variant_id, "quantity": 1}],
        # Attempted client price tampering (must be ignored by schema/server)
        "totalAmount": 1,
    }

    r1 = await client.post("/api/v1/orders/checkout", json=payload)
    assert r1.status_code == 201, r1.text
    order1 = r1.json()
    assert order1["orderStatus"] == "Pending Confirmation"
    assert order1["paymentStatus"] == "Unpaid"
    assert float(order1["subtotalAmount"]) == expected_price
    assert "https://wa.me/" in order1["whatsappUrl"]

    # Repeat request with same idempotencyKey -> returns identical order without double deduction
    r2 = await client.post("/api/v1/orders/checkout", json=payload)
    assert r2.status_code == 201
    order2 = r2.json()
    assert order2["id"] == order1["id"]
    assert order2["orderNumber"] == order1["orderNumber"]

    # Verify stock deducted exactly once
    prod_after = (await client.get("/api/v1/products/atelier-pure-linen-mandarin-shirt")).json()
    v_after = next(v for v in prod_after["variants"] if v["id"] == variant_id)
    assert v_after["stockQuantity"] == initial_stock - 1

    # Verify non-PII status lookup with matching phone
    st = await client.get(f"/api/v1/orders/{order1['orderNumber']}/status?phone=9876543210")
    assert st.status_code == 200
    assert st.json()["orderStatus"] == "Pending Confirmation"


@pytest.mark.asyncio
async def test_checkout_invalid_variant_and_bad_pincode(client: AsyncClient) -> None:
    bad_pincode = await client.post(
        "/api/v1/orders/checkout",
        json={
            "idempotencyKey": str(uuid.uuid4()),
            "customerName": "Aarav",
            "customerPhone": "9876543210",
            "shippingAddressLine1": "12 MG Road",
            "shippingCity": "Pune",
            "shippingState": "MH",
            "shippingPincode": "123",
            "items": [{"variantId": "nonexistent", "quantity": 1}],
        },
    )
    assert bad_pincode.status_code == 422

    missing_variant = await client.post(
        "/api/v1/orders/checkout",
        json={
            "idempotencyKey": str(uuid.uuid4()),
            "customerName": "Aarav",
            "customerPhone": "9876543210",
            "shippingAddressLine1": "12 MG Road",
            "shippingCity": "Pune",
            "shippingState": "MH",
            "shippingPincode": "411001",
            "items": [{"variantId": "nonexistent-variant-id", "quantity": 1}],
        },
    )
    assert missing_variant.status_code == 404
