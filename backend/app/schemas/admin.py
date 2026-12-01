"""Admin dashboard, banner, and store settings schemas."""

from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from typing import Any

from app.schemas.common import CamelModel
from app.schemas.inventory import InventoryOut
from app.schemas.order import OrderOut


class DashboardOverviewOut(CamelModel):
    total_products: int
    total_orders: int
    pending_orders: int
    completed_orders: int
    verified_revenue: Decimal
    low_stock_items: list[InventoryOut]
    recent_orders: list[OrderOut]


class BannerOut(CamelModel):
    id: str
    title: str
    subtitle: str
    cta_label: str
    cta_href: str
    desktop_image_url: str
    mobile_image_url: str | None = None
    placement: str
    display_order: int
    is_active: bool


class BannerCreateIn(CamelModel):
    title: str
    subtitle: str = ""
    cta_label: str = "Shop Now"
    cta_href: str = "/shop"
    desktop_image_url: str
    mobile_image_url: str | None = None
    placement: str = "hero"
    display_order: int = 0
    is_active: bool = True


class BannerUpdateIn(CamelModel):
    title: str | None = None
    subtitle: str | None = None
    cta_label: str | None = None
    cta_href: str | None = None
    desktop_image_url: str | None = None
    mobile_image_url: str | None = None
    display_order: int | None = None
    is_active: bool | None = None


class StoreSettingUpdateIn(CamelModel):
    value_json: dict[str, Any]
    updated_at: datetime | None = None
