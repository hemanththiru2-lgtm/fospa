"""Order data-access layer."""

from __future__ import annotations

from collections.abc import Sequence

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models import Order


class OrderRepository:
    def __init__(self, session: AsyncSession):
        self.session = session

    async def get_by_idempotency_key(self, key: str) -> Order | None:
        stmt = (
            select(Order)
            .where(Order.idempotency_key == key)
            .options(selectinload(Order.items), selectinload(Order.payment_records))
        )
        return await self.session.scalar(stmt)

    async def get_by_order_number(self, order_number: str) -> Order | None:
        stmt = (
            select(Order)
            .where(Order.order_number == order_number)
            .options(selectinload(Order.items), selectinload(Order.payment_records))
        )
        return await self.session.scalar(stmt)

    async def get_by_id(self, order_id: str) -> Order | None:
        stmt = (
            select(Order)
            .where(Order.id == order_id)
            .options(selectinload(Order.items), selectinload(Order.payment_records))
        )
        return await self.session.scalar(stmt)

    async def list_orders(
        self,
        *,
        search: str | None = None,
        order_status: str | None = None,
        payment_status: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[Sequence[Order], int]:
        stmt = select(Order)
        if search:
            pattern = f"%{search.strip()}%"
            stmt = stmt.where(
                or_(
                    Order.order_number.ilike(pattern),
                    Order.customer_name.ilike(pattern),
                    Order.customer_phone.ilike(pattern),
                )
            )
        if order_status:
            stmt = stmt.where(Order.order_status == order_status)
        if payment_status:
            stmt = stmt.where(Order.payment_status == payment_status)

        total = (await self.session.scalar(select(func.count()).select_from(stmt.subquery()))) or 0
        stmt = (
            stmt.order_by(Order.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
            .options(selectinload(Order.items), selectinload(Order.payment_records))
        )
        items = (await self.session.scalars(stmt)).all()
        return items, total
