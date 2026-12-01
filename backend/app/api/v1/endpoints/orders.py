"""Public order checkout & non-PII status lookup endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query

from app.api.deps import DbSession
from app.api.v1.endpoints.customer_auth import get_optional_customer
from app.core.exceptions import NotFoundError
from app.models import User
from app.repositories.order_repository import OrderRepository
from app.schemas.order import CheckoutIn, OrderOut, OrderStatusOut
from app.services.order_service import OrderService

router = APIRouter(prefix="/orders", tags=["Orders"])


@router.post("/checkout", response_model=OrderOut, status_code=201)
async def checkout_order(
    db: DbSession,
    payload: CheckoutIn,
    customer: User | None = Depends(get_optional_customer),
) -> OrderOut:
    return await OrderService(db).create_order(
        payload, user_id=customer.id if customer else None
    )


@router.get("/{order_number}/status", response_model=OrderStatusOut)
async def get_order_status(
    db: DbSession,
    order_number: str,
    phone: str = Query(min_length=10, max_length=15),
) -> OrderStatusOut:
    """Minimal non-PII order status lookup requiring customer phone verification."""
    order = await OrderRepository(db).get_by_order_number(order_number)
    clean_phone = "".join(c for c in phone if c.isdigit())[-10:]
    if not order or order.customer_phone != clean_phone:
        raise NotFoundError("Order not found")
    return OrderStatusOut(
        order_number=order.order_number,
        order_status=order.order_status,
        payment_status=order.payment_status,
        total_amount=order.total_amount,
        created_at=order.created_at,
    )
