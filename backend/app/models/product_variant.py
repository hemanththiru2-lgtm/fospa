"""ProductVariant model."""

from __future__ import annotations

from decimal import Decimal

from sqlalchemy import Boolean, ForeignKey, Numeric, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin, new_uuid


class ProductVariant(Base, TimestampMixin):
    __tablename__ = "product_variants"
    __table_args__ = (
        UniqueConstraint(
            "product_id", "size_id", "colour_id", name="uq_variant_product_size_colour"
        ),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    product_id: Mapped[str] = mapped_column(
        ForeignKey("products.id", ondelete="CASCADE"), nullable=False
    )
    size_id: Mapped[int] = mapped_column(ForeignKey("sizes.id"), nullable=False)
    colour_id: Mapped[int] = mapped_column(ForeignKey("colours.id"), nullable=False)
    sku: Mapped[str] = mapped_column(String(80), unique=True, nullable=False)
    price_override: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    product: Mapped[Product] = relationship(back_populates="variants")
    size: Mapped[Size] = relationship(back_populates="variants")
    colour: Mapped[Colour] = relationship(back_populates="variants")
    inventory: Mapped[Inventory | None] = relationship(
        back_populates="variant",
        uselist=False,
        cascade="all, delete-orphan",
    )

    def __repr__(self) -> str:
        return f"<ProductVariant sku={self.sku!r}>"


from app.models.colour import Colour  # noqa: E402, F401
from app.models.inventory import Inventory  # noqa: E402, F401
from app.models.product import Product  # noqa: E402, F401
from app.models.size import Size  # noqa: E402, F401
