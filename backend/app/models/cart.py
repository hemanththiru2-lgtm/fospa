"""Cart model (anonymous cart_token or optional user_id)."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Index, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin, new_uuid


class Cart(Base, TimestampMixin):
    __tablename__ = "carts"
    __table_args__ = (Index("ix_carts_expires_at", "expires_at"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    cart_token: Mapped[str] = mapped_column(
        String(36), unique=True, default=new_uuid, nullable=False
    )
    user_id: Mapped[str | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    user: Mapped[User | None] = relationship(back_populates="carts")
    items: Mapped[list[CartItem]] = relationship(
        back_populates="cart",
        cascade="all, delete-orphan",
    )


from app.models.cart_item import CartItem  # noqa: E402, F401
from app.models.user import User  # noqa: E402, F401
