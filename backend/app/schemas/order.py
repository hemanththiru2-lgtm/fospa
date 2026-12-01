"""Order & checkout schemas."""

from __future__ import annotations

from datetime import datetime
from decimal import Decimal

from pydantic import Field, field_validator

from app.schemas.common import CamelModel


class CheckoutItemIn(CamelModel):
    variant_id: str
    quantity: int = Field(ge=1, le=20)


class CheckoutIn(CamelModel):
    idempotency_key: str = Field(min_length=8, max_length=64)
    customer_name: str = Field(min_length=2, max_length=255)
    customer_phone: str = Field(min_length=10, max_length=20)
    shipping_address_line1: str = Field(min_length=5, max_length=255)
    shipping_address_line2: str | None = Field(default=None, max_length=255)
    shipping_city: str = Field(min_length=2, max_length=100)
    shipping_state: str = Field(min_length=2, max_length=100)
    shipping_pincode: str = Field(min_length=6, max_length=10)
    delivery_instructions: str | None = Field(default=None, max_length=500)
    items: list[CheckoutItemIn] = Field(min_length=1)

    @field_validator("customer_phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        digits = "".join(c for c in v if c.isdigit())
        if len(digits) < 10 or len(digits) > 13:
            raise ValueError("Enter a valid 10-digit Indian mobile number")
        return digits[-10:]

    @field_validator("shipping_pincode")
    @classmethod
    def validate_pincode(cls, v: str) -> str:
        digits = v.strip()
        if not digits.isdigit() or len(digits) != 6:
            raise ValueError("Enter a valid 6-digit Indian pincode")
        return digits


class OrderItemOut(CamelModel):
    id: str
    product_code: str
    product_name: str
    size: str
    colour: str
    sku: str
    unit_price: Decimal
    quantity: int
    line_total: Decimal


class OrderOut(CamelModel):
    id: str
    order_number: str
    order_status: str
    payment_status: str
    customer_name: str
    customer_phone: str
    shipping_address_line1: str
    shipping_address_line2: str | None = None
    shipping_city: str
    shipping_state: str
    shipping_pincode: str
    subtotal_amount: Decimal
    discount_amount: Decimal
    shipping_amount: Decimal
    total_amount: Decimal
    whatsapp_url: str
    whatsapp_message: str
    created_at: datetime
    items: list[OrderItemOut]


class OrderStatusOut(CamelModel):
    order_number: str
    order_status: str
    payment_status: str
    total_amount: Decimal
    created_at: datetime


class OrderStatusUpdateIn(CamelModel):
    order_status: str
    admin_notes: str | None = None


class PaymentRecordIn(CamelModel):
    amount: Decimal = Field(gt=0)
    payment_method: str = Field(min_length=2, max_length=50)
    transaction_reference: str | None = Field(default=None, max_length=120)
    notes: str | None = Field(default=None, max_length=500)


class PaymentRecordOut(CamelModel):
    id: str
    order_id: str
    amount: Decimal
    payment_method: str
    transaction_reference: str | None = None
    status: str
    verified_at: datetime | None = None
    notes: str | None = None
    created_at: datetime
