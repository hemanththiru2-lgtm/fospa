"""Colour model."""

from __future__ import annotations

from sqlalchemy import Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base


class Colour(Base):
    __tablename__ = "colours"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(80), unique=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(80), unique=True, nullable=False)
    hex_code: Mapped[str] = mapped_column(String(7), nullable=False)  # #RRGGBB
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    variants: Mapped[list[ProductVariant]] = relationship(back_populates="colour")
    images: Mapped[list[ProductImage]] = relationship(back_populates="colour")

    def __repr__(self) -> str:
        return f"<Colour slug={self.slug!r} hex={self.hex_code!r}>"


from app.models.product_image import ProductImage  # noqa: E402, F401
from app.models.product_variant import ProductVariant  # noqa: E402, F401
