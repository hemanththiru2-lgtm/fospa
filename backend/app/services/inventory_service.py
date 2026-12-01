"""Inventory business logic: availability checks, low-stock detection, and concurrency-safe deduction."""

from __future__ import annotations

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import InsufficientStockError, NotFoundError, OutOfStockError
from app.models import Inventory
from app.repositories.inventory_repository import InventoryRepository
from app.schemas.inventory import InventoryOut


def serialize_inventory(inv: Inventory) -> InventoryOut:
    return InventoryOut(
        variant_id=inv.variant_id,
        sku=inv.variant.sku if inv.variant else "",
        product_name=inv.variant.product.name if inv.variant and inv.variant.product else "",
        size=inv.variant.size.code if inv.variant and inv.variant.size else "",
        colour=inv.variant.colour.name if inv.variant and inv.variant.colour else "",
        stock_quantity=inv.stock_quantity,
        reserved_quantity=inv.reserved_quantity,
        low_stock_threshold=inv.low_stock_threshold,
        is_low_stock=inv.stock_quantity <= inv.low_stock_threshold,
        updated_at=inv.updated_at,
    )


class InventoryService:
    def __init__(self, session: AsyncSession):
        self.session = session
        self.repo = InventoryRepository(session)

    async def deduct_stock(self, variant_id: str, quantity: int, sku: str = "") -> Inventory:
        inv = await self.repo.get_by_variant_id(variant_id, for_update=True)
        if not inv:
            raise NotFoundError(f"Inventory record not found for variant {variant_id}")
        if inv.stock_quantity <= 0:
            raise OutOfStockError(f"Variant {sku or variant_id} is out of stock")
        if inv.stock_quantity < quantity:
            raise InsufficientStockError(
                f"Only {inv.stock_quantity} unit(s) left for {sku or variant_id}"
            )
        inv.stock_quantity -= quantity
        await self.session.flush()
        return inv

    async def restore_stock(self, variant_id: str, quantity: int) -> None:
        inv = await self.repo.get_by_variant_id(variant_id, for_update=True)
        if inv:
            inv.stock_quantity += quantity
            await self.session.flush()

    async def adjust_stock(
        self, variant_id: str, stock_quantity: int, low_stock_threshold: int | None = None
    ) -> Inventory:
        inv = await self.repo.get_by_variant_id(variant_id, for_update=True)
        if not inv:
            raise NotFoundError(f"Inventory record not found for variant {variant_id}")
        inv.stock_quantity = stock_quantity
        if low_stock_threshold is not None:
            inv.low_stock_threshold = low_stock_threshold
        await self.session.flush()
        return inv

    async def get_low_stock_alerts(self) -> list[InventoryOut]:
        items = await self.repo.get_low_stock_items()
        return [serialize_inventory(inv) for inv in items]
