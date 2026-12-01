"""Product & Category business logic and ORM-to-DTO serialization."""

from __future__ import annotations

import math
from decimal import Decimal

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundError
from app.models import Category, Product
from app.repositories.product_repository import ProductRepository
from app.schemas.category import CategoryOut, SubcategoryOut
from app.schemas.product import (
    ColourOut,
    FilterOptionsOut,
    PaginatedProductsOut,
    ProductImageOut,
    ProductOut,
    ProductVariantOut,
    SizeGuideRowOut,
)


def serialize_product(p: Product) -> ProductOut:
    # Effective retail price: discount_price if set, else base_price
    retail_price = p.discount_price if p.discount_price is not None else p.base_price
    original_price = p.base_price if p.discount_price is not None else None

    seen_sizes: list[str] = []
    seen_colours: dict[str, ColourOut] = {}
    variants_out: list[ProductVariantOut] = []

    sorted_variants = sorted(
        [v for v in p.variants if v.is_active],
        key=lambda v: (v.colour.sort_order, v.size.sort_order),
    )
    for v in sorted_variants:
        if v.size.code not in seen_sizes:
            seen_sizes.append(v.size.code)
        if v.colour.slug not in seen_colours:
            seen_colours[v.colour.slug] = ColourOut(
                id=str(v.colour.id),
                name=v.colour.name,
                slug=v.colour.slug,
                hex_code=v.colour.hex_code,
            )
        variants_out.append(
            ProductVariantOut(
                id=v.id,
                sku=v.sku,
                size=v.size.code,
                colour=seen_colours[v.colour.slug],
                stock_quantity=v.inventory.stock_quantity if v.inventory else 0,
                price_override=v.price_override,
            )
        )

    images_out = [
        ProductImageOut(
            id=img.id,
            url=img.image_url,
            alt=img.alt_text,
            colour_slug=img.colour.slug if img.colour else None,
            is_primary=img.is_primary,
        )
        for img in sorted(p.images, key=lambda i: i.display_order)
    ]

    size_guide_out = [
        SizeGuideRowOut(
            size=row.get("size", ""),
            chest_inches=row.get("chestInches", row.get("chest_inches", "")),
            shoulder_inches=row.get("shoulderInches", row.get("shoulder_inches", "")),
            length_inches=row.get("lengthInches", row.get("length_inches", "")),
        )
        for row in (p.size_guide_json or [])
    ]

    return ProductOut(
        id=p.id,
        product_code=p.product_code,
        name=p.name,
        slug=p.slug,
        gender_group=p.gender_group,
        category_slug=p.category.slug if p.category else "",
        category_name=p.category.name if p.category else "",
        short_tagline=p.short_tagline,
        description=p.description,
        fabric_info=p.fabric_info,
        fit_type=p.fit_type,
        care_instructions=p.care_instructions,
        base_price=retail_price,
        original_price=original_price,
        is_new_arrival=p.is_new_arrival,
        is_best_seller=p.is_best_seller,
        is_featured=p.is_featured,
        is_active=p.is_active,
        popularity_score=p.popularity_score,
        created_at=p.created_at,
        images=images_out,
        available_sizes=seen_sizes,
        available_colours=list(seen_colours.values()),
        variants=variants_out,
        size_guide=size_guide_out,
    )


def serialize_category(c: Category) -> CategoryOut:
    return CategoryOut(
        id=str(c.id),
        name=c.name,
        slug=c.slug,
        gender_group=c.gender_group,
        description=c.description or "",
        image_url=c.image_url or "",
        subcategories=[
            SubcategoryOut(name=ch.name, slug=ch.slug)
            for ch in sorted(c.children, key=lambda x: x.display_order)
            if ch.is_active
        ],
    )


class ProductService:
    def __init__(self, session: AsyncSession):
        self.repo = ProductRepository(session)

    async def list_categories(self, gender_group: str | None = None) -> list[CategoryOut]:
        cats = await self.repo.list_categories(gender_group=gender_group)
        return [serialize_category(c) for c in cats]

    async def get_category_by_slug(self, slug: str) -> CategoryOut:
        cat = await self.repo.get_category_by_slug(slug)
        if not cat:
            raise NotFoundError(f"Category '{slug}' not found")
        return serialize_category(cat)

    async def list_products(
        self,
        *,
        gender_group: str | None = None,
        category_slug: str | None = None,
        size_code: str | None = None,
        colour_slug: str | None = None,
        min_price: Decimal | None = None,
        max_price: Decimal | None = None,
        search: str | None = None,
        is_new_arrival: bool | None = None,
        is_best_seller: bool | None = None,
        is_featured: bool | None = None,
        sort: str = "newest",
        page: int = 1,
        page_size: int = 12,
    ) -> PaginatedProductsOut:
        items, total = await self.repo.list_products(
            gender_group=gender_group,
            category_slug=category_slug,
            size_code=size_code,
            colour_slug=colour_slug,
            min_price=min_price,
            max_price=max_price,
            search=search,
            is_new_arrival=is_new_arrival,
            is_best_seller=is_best_seller,
            is_featured=is_featured,
            sort=sort,
            page=page,
            page_size=page_size,
            active_only=True,
        )
        total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1
        return PaginatedProductsOut(
            items=[serialize_product(p) for p in items],
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )

    async def get_product_by_slug(self, slug: str) -> ProductOut:
        product = await self.repo.get_by_slug(slug, active_only=True)
        if not product:
            raise NotFoundError(f"Product '{slug}' not found")
        return serialize_product(product)

    async def get_filter_options(self) -> FilterOptionsOut:
        sizes, colours, min_p, max_p = await self.repo.get_filter_options()
        return FilterOptionsOut(
            sizes=[s.code for s in sizes],
            colours=[
                ColourOut(
                    id=str(c.id),
                    name=c.name,
                    slug=c.slug,
                    hex_code=c.hex_code,
                )
                for c in colours
            ],
            min_price=min_p,
            max_price=max_p,
        )
