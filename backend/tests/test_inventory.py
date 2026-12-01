"""Inventory & negative-stock protection tests."""

from __future__ import annotations

import pytest
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import InsufficientStockError, OutOfStockError
from app.models import Inventory
from app.services.inventory_service import InventoryService


@pytest.mark.asyncio
async def test_stock_deduction_and_insufficient_stock(db_session: AsyncSession) -> None:
    svc = InventoryService(db_session)
    inv = await db_session.scalar(select(Inventory).where(Inventory.stock_quantity > 5).limit(1))
    assert inv is not None
    initial = inv.stock_quantity

    await svc.deduct_stock(inv.variant_id, 2)
    assert inv.stock_quantity == initial - 2

    with pytest.raises(InsufficientStockError):
        await svc.deduct_stock(inv.variant_id, initial + 10)


@pytest.mark.asyncio
async def test_out_of_stock_error(db_session: AsyncSession) -> None:
    svc = InventoryService(db_session)
    zero_inv = await db_session.scalar(
        select(Inventory).where(Inventory.stock_quantity == 0).limit(1)
    )
    assert zero_inv is not None
    with pytest.raises(OutOfStockError):
        await svc.deduct_stock(zero_inv.variant_id, 1)


@pytest.mark.asyncio
async def test_negative_inventory_db_constraint(db_session: AsyncSession) -> None:
    inv = await db_session.scalar(select(Inventory).limit(1))
    assert inv is not None
    inv.stock_quantity = -1
    with pytest.raises(IntegrityError):
        await db_session.flush()
    await db_session.rollback()
