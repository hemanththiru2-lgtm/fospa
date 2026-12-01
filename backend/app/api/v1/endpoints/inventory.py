"""Admin inventory management endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.api.deps import DbSession, require_roles
from app.models import AdminUser, Inventory, ProductVariant
from app.schemas.inventory import InventoryAdjustIn, InventoryOut
from app.services.inventory_service import InventoryService, serialize_inventory

router = APIRouter(prefix="/admin/inventory", tags=["Admin Inventory"])


@router.get("", response_model=list[InventoryOut])
async def list_all_inventory(
    db: DbSession,
    _admin: AdminUser = Depends(require_roles("super_admin", "catalog_manager")),
) -> list[InventoryOut]:
    rows = (
        await db.scalars(
            select(Inventory)
            .options(
                selectinload(Inventory.variant).selectinload(ProductVariant.product),
                selectinload(Inventory.variant).selectinload(ProductVariant.size),
                selectinload(Inventory.variant).selectinload(ProductVariant.colour),
            )
            .order_by(Inventory.stock_quantity.asc())
        )
    ).all()
    return [serialize_inventory(inv) for inv in rows]


@router.get("/low-stock", response_model=list[InventoryOut])
async def get_low_stock(
    db: DbSession,
    _admin: AdminUser = Depends(require_roles("super_admin", "catalog_manager")),
) -> list[InventoryOut]:
    return await InventoryService(db).get_low_stock_alerts()


@router.patch("/{variant_id}", response_model=InventoryOut)
async def adjust_variant_inventory(
    db: DbSession,
    variant_id: str,
    payload: InventoryAdjustIn,
    _admin: AdminUser = Depends(require_roles("super_admin", "catalog_manager")),
) -> InventoryOut:
    svc = InventoryService(db)
    await svc.adjust_stock(variant_id, payload.stock_quantity, payload.low_stock_threshold)
    await db.commit()
    inv = await db.scalar(
        select(Inventory)
        .where(Inventory.variant_id == variant_id)
        .options(
            selectinload(Inventory.variant).selectinload(ProductVariant.product),
            selectinload(Inventory.variant).selectinload(ProductVariant.size),
            selectinload(Inventory.variant).selectinload(ProductVariant.colour),
        )
    )
    return serialize_inventory(inv)
