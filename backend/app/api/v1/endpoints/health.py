"""Health check endpoint."""

from __future__ import annotations

from fastapi import APIRouter
from sqlalchemy import select, text

from app.api.deps import DbSession
from app.core.config import settings
from app.models import StoreSetting

router = APIRouter(tags=["Health"])


@router.get("/health")
async def health_check(db: DbSession) -> dict[str, str]:
    try:
        await db.execute(text("SELECT 1"))
        db_status = "connected"
    except Exception:
        db_status = "disconnected"
    return {
        "status": "ok" if db_status == "connected" else "degraded",
        "database": db_status,
        "service": "fospa-backend",
    }


@router.get("/store/info")
async def get_public_store_info(db: DbSession) -> dict:
    row = await db.scalar(select(StoreSetting).where(StoreSetting.key == "store_info"))
    info = dict(row.value_json) if row and isinstance(row.value_json, dict) else {}
    return {
        "brand_name": info.get("brand_name", "FOSPA"),
        "whatsapp_number": info.get("whatsapp_number", settings.whatsapp_number),
        "support_email": info.get("support_email", "care@fospa.in"),
        "support_phone": info.get("support_phone", "63833 87473"),
        "business_address": info.get(
            "business_address",
            "Address Line 1, Apparel Manufacturing Hub, City, State - 000000, India",
        ),
        "instagram_handle": info.get("instagram_handle", "@fospa.official"),
        "flat_shipping_fee": info.get("flat_shipping_fee", settings.flat_shipping_fee),
        "free_shipping_threshold": info.get(
            "free_shipping_threshold", settings.free_shipping_threshold
        ),
        "announcement_text": info.get("announcement_text", ""),
    }
