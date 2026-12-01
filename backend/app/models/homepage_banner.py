"""HomepageBanner model."""

from __future__ import annotations

from sqlalchemy import Boolean, Index, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base, TimestampMixin, new_uuid


class HomepageBanner(Base, TimestampMixin):
    __tablename__ = "homepage_banners"
    __table_args__ = (
        Index("ix_homepage_banners_placement", "placement", "is_active", "display_order"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    subtitle: Mapped[str] = mapped_column(String(512), default="", nullable=False)
    cta_label: Mapped[str] = mapped_column(String(80), default="Shop Now", nullable=False)
    cta_href: Mapped[str] = mapped_column(String(255), default="/shop", nullable=False)
    desktop_image_url: Mapped[str] = mapped_column(String(512), nullable=False)
    mobile_image_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    placement: Mapped[str] = mapped_column(String(40), default="hero", nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
