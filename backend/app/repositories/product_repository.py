"""Product & category data-access layer."""

from __future__ import annotations

from collections.abc import Sequence
from decimal import Decimal

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models import Category, Colour, Product, ProductImage, ProductVariant, Size


class ProductRepository:
    def __init__(self, session: AsyncSession):
        self.session = session

    async def list_categories(self, gender_group: str | None = None) -> Sequence[Category]:
        stmt = (
            select(Category)
            .where(Category.is_active.is_(True), Category.parent_id.is_(None))
            .options(selectinload(Category.children))
            .order_by(Category.display_order)
        )
        if gender_group:
            stmt = stmt.where(Category.gender_group == gender_group)
        result = await self.session.scalars(stmt)
        return result.all()

    async def get_category_by_slug(self, slug: str) -> Category | None:
        stmt = (
            select(Category)
            .where(Category.slug == slug, Category.is_active.is_(True))
            .options(selectinload(Category.children))
        )
        return await self.session.scalar(stmt)

    async def get_by_slug(self, slug: str, active_only: bool = True) -> Product | None:
        stmt = (
            select(Product)
            .where(Product.slug == slug)
            .options(
                selectinload(Product.category),
                selectinload(Product.images).selectinload(ProductImage.colour),
                selectinload(Product.variants).selectinload(ProductVariant.size),
                selectinload(Product.variants).selectinload(ProductVariant.colour),
                selectinload(Product.variants).selectinload(ProductVariant.inventory),
            )
        )
        if active_only:
            stmt = stmt.where(Product.is_active.is_(True))
        return await self.session.scalar(stmt)

    async def get_by_id(self, product_id: str) -> Product | None:
        stmt = (
            select(Product)
            .where(Product.id == product_id)
            .options(
                selectinload(Product.category),
                selectinload(Product.images).selectinload(ProductImage.colour),
                selectinload(Product.variants).selectinload(ProductVariant.size),
                selectinload(Product.variants).selectinload(ProductVariant.colour),
                selectinload(Product.variants).selectinload(ProductVariant.inventory),
            )
        )
        return await self.session.scalar(stmt)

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
        active_only: bool = True,
    ) -> tuple[Sequence[Product], int]:
        stmt = select(Product)
        if active_only:
            stmt = stmt.where(Product.is_active.is_(True))

        if gender_group:
            stmt = stmt.where(Product.gender_group == gender_group)
        if category_slug:
            stmt = stmt.join(Product.category).where(Category.slug == category_slug)
        if is_new_arrival is not None:
            stmt = stmt.where(Product.is_new_arrival.is_(is_new_arrival))
        if is_best_seller is not None:
            stmt = stmt.where(Product.is_best_seller.is_(is_best_seller))
        if is_featured is not None:
            stmt = stmt.where(Product.is_featured.is_(is_featured))

        effective_price = func.coalesce(Product.discount_price, Product.base_price)
        if min_price is not None:
            stmt = stmt.where(effective_price >= min_price)
        if max_price is not None:
            stmt = stmt.where(effective_price <= max_price)

        if search:
            pattern = f"%{search.strip()}%"
            stmt = stmt.where(
                or_(
                    Product.name.ilike(pattern),
                    Product.product_code.ilike(pattern),
                    Product.description.ilike(pattern),
                    Product.short_tagline.ilike(pattern),
                )
            )

        if size_code or colour_slug:
            variant_sub = select(ProductVariant.product_id).where(
                ProductVariant.is_active.is_(True)
            )
            if size_code:
                variant_sub = variant_sub.join(ProductVariant.size).where(Size.code == size_code)
            if colour_slug:
                variant_sub = variant_sub.join(ProductVariant.colour).where(
                    Colour.slug == colour_slug
                )
            stmt = stmt.where(Product.id.in_(variant_sub))

        # Total count
        count_stmt = select(func.count()).select_from(stmt.subquery())
        total = (await self.session.scalar(count_stmt)) or 0

        # Sorting
        if sort == "price_asc":
            stmt = stmt.order_by(effective_price.asc())
        elif sort == "price_desc":
            stmt = stmt.order_by(effective_price.desc())
        elif sort == "popularity":
            stmt = stmt.order_by(Product.popularity_score.desc(), Product.created_at.desc())
        else:
            stmt = stmt.order_by(Product.created_at.desc())

        stmt = (
            stmt.offset((page - 1) * page_size)
            .limit(page_size)
            .options(
                selectinload(Product.category),
                selectinload(Product.images).selectinload(ProductImage.colour),
                selectinload(Product.variants).selectinload(ProductVariant.size),
                selectinload(Product.variants).selectinload(ProductVariant.colour),
                selectinload(Product.variants).selectinload(ProductVariant.inventory),
            )
        )
        items = (await self.session.scalars(stmt)).all()
        return items, total

    async def get_filter_options(self) -> tuple[Sequence[Size], Sequence[Colour], Decimal, Decimal]:
        sizes = (await self.session.scalars(select(Size).order_by(Size.sort_order))).all()
        colours = (await self.session.scalars(select(Colour).order_by(Colour.sort_order))).all()
        effective = func.coalesce(Product.discount_price, Product.base_price)
        min_p = await self.session.scalar(
            select(func.min(effective)).where(Product.is_active.is_(True))
        )
        max_p = await self.session.scalar(
            select(func.max(effective)).where(Product.is_active.is_(True))
        )
        return sizes, colours, min_p or Decimal("0.00"), max_p or Decimal("0.00")
