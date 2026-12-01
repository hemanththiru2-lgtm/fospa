"""Category schemas."""

from __future__ import annotations

from app.schemas.common import CamelModel


class SubcategoryOut(CamelModel):
    name: str
    slug: str


class CategoryOut(CamelModel):
    id: str
    name: str
    slug: str
    gender_group: str
    description: str
    image_url: str
    subcategories: list[SubcategoryOut] = []


class CategoryCreate(CamelModel):
    name: str
    slug: str
    gender_group: str = "all"
    parent_id: int | None = None
    description: str | None = None
    image_url: str | None = None
    display_order: int = 0
    is_active: bool = True


class CategoryUpdate(CamelModel):
    name: str | None = None
    description: str | None = None
    image_url: str | None = None
    display_order: int | None = None
    is_active: bool | None = None
