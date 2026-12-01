"""Product, category, filtering, search, and pagination tests."""

from __future__ import annotations

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_health_endpoint(client: AsyncClient) -> None:
    resp = await client.get("/api/v1/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["database"] == "connected"


@pytest.mark.asyncio
async def test_list_categories(client: AsyncClient) -> None:
    resp = await client.get("/api/v1/categories")
    assert resp.status_code == 200
    cats = resp.json()
    slugs = {c["slug"] for c in cats}
    assert {"men", "teens", "boys"}.issubset(slugs)


@pytest.mark.asyncio
async def test_list_products_and_pagination(client: AsyncClient) -> None:
    resp = await client.get("/api/v1/products?page=1&pageSize=4")
    assert resp.status_code == 200
    data = resp.json()
    assert data["total"] == 10
    assert len(data["items"]) == 4
    assert data["totalPages"] == 3


@pytest.mark.asyncio
async def test_filter_products_by_gender_and_price(client: AsyncClient) -> None:
    resp = await client.get("/api/v1/products?genderGroup=boys&maxPrice=1000")
    assert resp.status_code == 200
    data = resp.json()
    assert data["total"] >= 2
    for item in data["items"]:
        assert item["genderGroup"] == "boys"
        assert float(item["basePrice"]) <= 1000


@pytest.mark.asyncio
async def test_search_products(client: AsyncClient) -> None:
    resp = await client.get("/api/v1/products/search?q=Linen")
    assert resp.status_code == 200
    data = resp.json()
    assert data["total"] >= 2
    assert any("Linen" in p["name"] for p in data["items"])


@pytest.mark.asyncio
async def test_product_detail_and_404(client: AsyncClient) -> None:
    resp = await client.get("/api/v1/products/atelier-pure-linen-mandarin-shirt")
    assert resp.status_code == 200
    prod = resp.json()
    assert prod["productCode"] == "FSP-MN-SH-101"
    assert len(prod["variants"]) > 0

    missing = await client.get("/api/v1/products/does-not-exist")
    assert missing.status_code == 404
