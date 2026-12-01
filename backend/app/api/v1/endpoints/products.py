"""Public product, search, and filter-options endpoints."""

from __future__ import annotations

from decimal import Decimal

from fastapi import APIRouter, Query

from app.api.deps import DbSession
from app.schemas.product import FilterOptionsOut, PaginatedProductsOut, ProductOut
from app.services.product_service import ProductService

router = APIRouter(tags=["Products"])


@router.get("/products", response_model=PaginatedProductsOut)
async def list_products(
    db: DbSession,
    gender_group: str | None = Query(default=None, alias="genderGroup"),
    category: str | None = Query(default=None),
    size: str | None = Query(default=None),
    colour: str | None = Query(default=None),
    min_price: Decimal | None = Query(default=None, alias="minPrice", ge=0),
    max_price: Decimal | None = Query(default=None, alias="maxPrice", ge=0),
    search: str | None = Query(default=None),
    is_new_arrival: bool | None = Query(default=None, alias="isNewArrival"),
    is_best_seller: bool | None = Query(default=None, alias="isBestSeller"),
    is_featured: bool | None = Query(default=None, alias="isFeatured"),
    sort: str = Query(default="newest"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, alias="pageSize", ge=1, le=60),
) -> PaginatedProductsOut:
    return await ProductService(db).list_products(
        gender_group=gender_group,
        category_slug=category,
        size_code=size,
        colour_slug=colour,
        min_price=min_price,
        max_price=max_price,
        search=search,
        is_new_arrival=is_new_arrival,
        is_best_seller=is_best_seller,
        is_featured=is_featured,
        sort=sort,
        page=page,
        page_size=page_size,
    )


@router.get("/products/search", response_model=PaginatedProductsOut)
async def search_products(
    db: DbSession,
    q: str = Query(default="", min_length=0),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, alias="pageSize", ge=1, le=60),
) -> PaginatedProductsOut:
    return await ProductService(db).list_products(
        search=q,
        page=page,
        page_size=page_size,
    )


@router.get("/products/{slug}", response_model=ProductOut)
async def get_product(db: DbSession, slug: str) -> ProductOut:
    return await ProductService(db).get_product_by_slug(slug)


@router.get("/filters/options", response_model=FilterOptionsOut)
async def get_filter_options(db: DbSession) -> FilterOptionsOut:
    return await ProductService(db).get_filter_options()
