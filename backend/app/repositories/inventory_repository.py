"""Inventory data-access layer with row-level locking support."""

from __future__ import annotations

from collections.abc import Sequence

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models import Inventory, ProductVariant


class InventoryRepository:
    def __init__(self, session: AsyncSession):
        self.session = session

    async def get_by_variant_id(
        self, variant_id: str, for_update: bool = False
    ) -> Inventory | None:
        stmt = select(Inventory).where(Inventory.variant_id == variant_id)
        if for_update:
            # SQLite ignores WITH FOR UPDATE; PostgreSQL locks the row cleanly
            dialect = self.session.bind.dialect.name if self.session.bind else ""
            if dialect != "sqlite":
                stmt = stmt.with_for_update()
        return await self.session.scalar(stmt)

    async def get_low_stock_items(self) -> Sequence[Inventory]:
        stmt = (
            select(Inventory)
            .where(Inventory.stock_quantity <= Inventory.low_stock_threshold)
            .options(
                selectinload(Inventory.variant).selectinload(ProductVariant.product),
                selectinload(Inventory.variant).selectinload(ProductVariant.size),
                selectinload(Inventory.variant).selectinload(ProductVariant.colour),
            )
            .order_by(Inventory.stock_quantity.asc())
        )
        return (await self.session.scalars(stmt)).all()
