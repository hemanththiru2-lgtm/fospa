"""Inventory schemas."""

from __future__ import annotations

from datetime import datetime

from pydantic import Field

from app.schemas.common import CamelModel


class InventoryOut(CamelModel):
    variant_id: str
    sku: str
    product_name: str
    size: str
    colour: str
    stock_quantity: int
    reserved_quantity: int
    low_stock_threshold: int
    is_low_stock: bool
    updated_at: datetime


class InventoryAdjustIn(CamelModel):
    stock_quantity: int = Field(ge=0)
    low_stock_threshold: int | None = Field(default=None, ge=0)
