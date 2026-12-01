"""Cart schemas."""

from __future__ import annotations

from decimal import Decimal

from pydantic import Field

from app.schemas.common import CamelModel
from app.schemas.product import ColourOut


class CartItemOut(CamelModel):
    item_id: str
    variant_id: str
    product_id: str
    product_slug: str
    product_code: str
    product_name: str
    gender_group: str
    image_url: str
    size: str
    colour: ColourOut
    unit_price: Decimal
    original_price: Decimal | None = None
    quantity: int
    max_stock: int
    warning: str | None = None


class CartOut(CamelModel):
    cart_token: str
    items: list[CartItemOut]
    subtotal: Decimal
    shipping_amount: Decimal
    total_amount: Decimal
    item_count: int


class CartItemAddIn(CamelModel):
    variant_id: str
    quantity: int = Field(ge=1, le=20)


class CartItemUpdateIn(CamelModel):
    quantity: int = Field(ge=1, le=20)
