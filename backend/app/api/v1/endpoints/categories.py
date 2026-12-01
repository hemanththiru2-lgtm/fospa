"""Public category endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Query

from app.api.deps import DbSession
from app.schemas.category import CategoryOut
from app.services.product_service import ProductService

router = APIRouter(prefix="/categories", tags=["Categories"])


@router.get("", response_model=list[CategoryOut])
async def list_categories(
    db: DbSession,
    gender_group: str | None = Query(default=None),
) -> list[CategoryOut]:
    return await ProductService(db).list_categories(gender_group=gender_group)


@router.get("/{slug}", response_model=CategoryOut)
async def get_category(db: DbSession, slug: str) -> CategoryOut:
    return await ProductService(db).get_category_by_slug(slug)
