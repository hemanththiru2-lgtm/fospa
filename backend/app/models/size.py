"""Size model."""

from __future__ import annotations

from sqlalchemy import Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base


class Size(Base):
    __tablename__ = "sizes"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    code: Mapped[str] = mapped_column(String(20), unique=True, nullable=False)
    label: Mapped[str] = mapped_column(String(50), nullable=False)
    category_group: Mapped[str] = mapped_column(String(10), nullable=False, default="all")
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    variants: Mapped[list[ProductVariant]] = relationship(back_populates="size")

    def __repr__(self) -> str:
        return f"<Size code={self.code!r}>"


from app.models.product_variant import ProductVariant  # noqa: E402, F401
