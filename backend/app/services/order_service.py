"""Idempotent order creation engine with server-side pricing, stock locking, and WhatsApp URL builder."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from decimal import Decimal
from urllib.parse import quote

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.core.exceptions import BadRequestError, NotFoundError
from app.models import Order, OrderItem, ProductVariant, StoreSetting
from app.repositories.order_repository import OrderRepository
from app.schemas.order import CheckoutIn, OrderItemOut, OrderOut
from app.services.inventory_service import InventoryService


def _generate_order_number() -> str:
    today = datetime.now(UTC).strftime("%Y%m%d")
    suffix = uuid.uuid4().hex[:6].upper()
    return f"FSP-{today}-{suffix}"


def _build_whatsapp_message(order: Order, items: list[OrderItem]) -> str:
    lines = [
        "Hello FOSPA! I would like to place an order.",
        "",
        f"*Order Ref:* {order.order_number}",
        f"*Customer:* {order.customer_name}",
        f"*Phone:* {order.customer_phone}",
        f"*Address:* {order.shipping_address_line1}, "
        + (f"{order.shipping_address_line2}, " if order.shipping_address_line2 else "")
        + f"{order.shipping_city}, {order.shipping_state} - {order.shipping_pincode}",
        "",
        "*Items:*",
    ]
    for it in items:
        lines.append(
            f"• {it.product_name_snapshot} ({it.size_snapshot} / {it.colour_snapshot}) x{it.quantity} — ₹{it.line_total:,.0f}"
        )
    lines.extend(
        [
            "",
            f"*Subtotal:* ₹{order.subtotal_amount:,.0f}",
            f"*Shipping:* {'FREE' if order.shipping_amount == 0 else f'₹{order.shipping_amount:,.0f}'}",
            f"*Total Payable:* ₹{order.total_amount:,.0f}",
            "",
            "Please share payment/UPI details to confirm my order.",
        ]
    )
    return "\n".join(lines)


def serialize_order(order: Order, whatsapp_number: str | None = None) -> OrderOut:
    raw_num = whatsapp_number or settings.whatsapp_number
    digits = "".join(c for c in raw_num if c.isdigit())
    wa_num = f"91{digits}" if len(digits) == 10 else digits
    msg = order.whatsapp_message_snapshot or ""
    wa_url = f"https://wa.me/{wa_num}?text={quote(msg)}"
    return OrderOut(
        id=order.id,
        order_number=order.order_number,
        order_status=order.order_status,
        payment_status=order.payment_status,
        customer_name=order.customer_name,
        customer_phone=order.customer_phone,
        shipping_address_line1=order.shipping_address_line1,
        shipping_address_line2=order.shipping_address_line2,
        shipping_city=order.shipping_city,
        shipping_state=order.shipping_state,
        shipping_pincode=order.shipping_pincode,
        subtotal_amount=order.subtotal_amount,
        discount_amount=order.discount_amount,
        shipping_amount=order.shipping_amount,
        total_amount=order.total_amount,
        whatsapp_url=wa_url,
        whatsapp_message=msg,
        created_at=order.created_at,
        items=[
            OrderItemOut(
                id=it.id,
                product_code=it.product_code_snapshot,
                product_name=it.product_name_snapshot,
                size=it.size_snapshot,
                colour=it.colour_snapshot,
                sku=it.sku_snapshot,
                unit_price=it.unit_price_snapshot,
                quantity=it.quantity,
                line_total=it.line_total,
            )
            for it in order.items
        ],
    )


class OrderService:
    def __init__(self, session: AsyncSession):
        self.session = session
        self.repo = OrderRepository(session)
        self.inventory_svc = InventoryService(session)

    async def _get_business_rules(self) -> tuple[str, Decimal, Decimal]:
        """Load configurable WhatsApp number & shipping rules from store_settings or env."""
        setting = await self.session.scalar(
            select(StoreSetting).where(StoreSetting.key == "store_info")
        )
        if setting and isinstance(setting.value_json, dict):
            val = setting.value_json
            wa_num = str(val.get("whatsapp_number", settings.whatsapp_number))
            flat_fee = Decimal(str(val.get("flat_shipping_fee", settings.flat_shipping_fee)))
            threshold = Decimal(
                str(val.get("free_shipping_threshold", settings.free_shipping_threshold))
            )
            return wa_num, flat_fee, threshold
        return (
            settings.whatsapp_number,
            Decimal(str(settings.flat_shipping_fee)),
            Decimal(str(settings.free_shipping_threshold)),
        )

    async def create_order(
        self, payload: CheckoutIn, user_id: str | None = None
    ) -> OrderOut:
        wa_num, flat_fee, free_threshold = await self._get_business_rules()

        # 1. Idempotency check: return existing order without re-deducting inventory
        existing = await self.repo.get_by_idempotency_key(payload.idempotency_key)
        if existing:
            return serialize_order(existing, wa_num)

        if not payload.items:
            raise BadRequestError("Cart cannot be empty")

        # Merge duplicate variant_ids in payload if any
        qty_by_variant: dict[str, int] = {}
        for item in payload.items:
            qty_by_variant[item.variant_id] = qty_by_variant.get(item.variant_id, 0) + item.quantity

        # 2. Fetch variants + products from DB (never trust frontend prices)
        subtotal = Decimal("0.00")
        order_items: list[OrderItem] = []

        for variant_id, qty in sorted(qty_by_variant.items()):
            stmt = (
                select(ProductVariant)
                .where(
                    or_(
                        ProductVariant.id == variant_id,
                        func.lower(ProductVariant.sku) == variant_id.lower(),
                    ),
                    ProductVariant.is_active.is_(True),
                )
                .options(
                    selectinload(ProductVariant.product),
                    selectinload(ProductVariant.size),
                    selectinload(ProductVariant.colour),
                )
            )
            variant = await self.session.scalar(stmt)
            if not variant or not variant.product or not variant.product.is_active:
                raise NotFoundError(f"Selected product variant '{variant_id}' is unavailable")

            # 3. Lock & deduct inventory atomically
            await self.inventory_svc.deduct_stock(variant.id, qty, sku=variant.sku)

            # 4. Authoritative server-side unit price
            product = variant.product
            if variant.price_override is not None:
                unit_price = variant.price_override
            elif product.discount_price is not None:
                unit_price = product.discount_price
            else:
                unit_price = product.base_price

            line_total = (unit_price * qty).quantize(Decimal("0.01"))
            subtotal += line_total

            order_items.append(
                OrderItem(
                    product_id=product.id,
                    variant_id=variant.id,
                    product_code_snapshot=product.product_code,
                    product_name_snapshot=product.name,
                    size_snapshot=variant.size.code,
                    colour_snapshot=variant.colour.name,
                    sku_snapshot=variant.sku,
                    unit_price_snapshot=unit_price,
                    quantity=qty,
                    line_total=line_total,
                )
            )

        # 5. Shipping calculation from configurable business rules
        shipping_amount = Decimal("0.00") if subtotal >= free_threshold else flat_fee
        total_amount = (subtotal + shipping_amount).quantize(Decimal("0.01"))

        order = Order(
            order_number=_generate_order_number(),
            idempotency_key=payload.idempotency_key,
            user_id=user_id,
            customer_name=payload.customer_name.strip(),
            customer_phone=payload.customer_phone,
            shipping_address_line1=payload.shipping_address_line1.strip(),
            shipping_address_line2=payload.shipping_address_line2.strip()
            if payload.shipping_address_line2
            else None,
            shipping_city=payload.shipping_city.strip(),
            shipping_state=payload.shipping_state.strip(),
            shipping_pincode=payload.shipping_pincode,
            delivery_instructions=payload.delivery_instructions.strip()
            if payload.delivery_instructions
            else None,
            subtotal_amount=subtotal,
            discount_amount=Decimal("0.00"),
            shipping_amount=shipping_amount,
            total_amount=total_amount,
            order_status="Pending Confirmation",
            payment_status="Unpaid",
        )
        order.items = order_items
        order.whatsapp_message_snapshot = _build_whatsapp_message(order, order_items)

        self.session.add(order)
        await self.session.commit()
        await self.session.refresh(order, attribute_names=["items"])

        return serialize_order(order, wa_num)
