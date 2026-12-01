"""Server-side validated image upload service (Cloudinary + local dev fallback)."""
from __future__ import annotations

import uuid
from pathlib import Path

import cloudinary
import cloudinary.uploader

from app.core.config import settings
from app.core.exceptions import BadRequestError
from app.core.logging import get_logger

logger = get_logger(__name__)

MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB
ALLOWED_MIME_TYPES = {"image/jpeg", "image/png", "image/webp"}
LOCAL_UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads" / "products"


def _has_real_cloudinary_creds() -> bool:
    return (
        bool(settings.cloudinary_cloud_name)
        and bool(settings.cloudinary_api_key)
        and bool(settings.cloudinary_api_secret)
        and not settings.cloudinary_cloud_name.startswith("your_")
    )


def validate_image_bytes(data: bytes, content_type: str | None) -> str:
    """Validate file size, declared MIME type, and actual magic bytes."""
    if len(data) == 0:
        raise BadRequestError("Uploaded image file is empty")
    if len(data) > MAX_IMAGE_BYTES:
        raise BadRequestError("Image exceeds 5 MB maximum size limit")
    if content_type not in ALLOWED_MIME_TYPES:
        raise BadRequestError("Only JPEG, PNG, and WebP images are allowed")

    # Magic-byte verification
    is_jpeg = data.startswith(b"\xff\xd8\xff")
    is_png = data.startswith(b"\x89PNG\r\n\x1a\n")
    is_webp = data[:4] == b"RIFF" and data[8:12] == b"WEBP"

    if content_type == "image/jpeg" and not is_jpeg:
        raise BadRequestError("File content does not match JPEG signature")
    if content_type == "image/png" and not is_png:
        raise BadRequestError("File content does not match PNG signature")
    if content_type == "image/webp" and not is_webp:
        raise BadRequestError("File content does not match WebP signature")

    return {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp"}[content_type]


def upload_product_image(data: bytes, content_type: str | None, product_code: str) -> tuple[str, str]:
    """Upload validated image to Cloudinary (or local dev storage if creds not set).
    Returns (image_url, public_id).
    """
    ext = validate_image_bytes(data, content_type)

    if _has_real_cloudinary_creds():
        cloudinary.config(
            cloud_name=settings.cloudinary_cloud_name,
            api_key=settings.cloudinary_api_key,
            api_secret=settings.cloudinary_api_secret,
            secure=True,
        )
        res = cloudinary.uploader.upload(
            data,
            folder=f"fospa/products/{product_code}",
            resource_type="image",
            transformation=[{"quality": "auto", "fetch_format": "auto"}],
        )
        return res["secure_url"], res["public_id"]

    # Local dev fallback when Cloudinary keys are not configured
    LOCAL_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    filename = f"{product_code.lower()}-{uuid.uuid4().hex[:10]}.{ext}"
    dest = LOCAL_UPLOAD_DIR / filename
    dest.write_bytes(data)
    public_id = f"local/products/{filename}"
    image_url = f"http://localhost:{settings.app_port}/uploads/products/{filename}"
    return image_url, public_id


def delete_product_image_asset(public_id: str | None) -> None:
    if not public_id:
        return
    if public_id.startswith("local/products/"):
        filename = public_id.removeprefix("local/products/")
        target = LOCAL_UPLOAD_DIR / filename
        if target.exists():
            target.unlink(missing_ok=True)
        return
    if _has_real_cloudinary_creds():
        try:
            cloudinary.config(
                cloud_name=settings.cloudinary_cloud_name,
                api_key=settings.cloudinary_api_key,
                api_secret=settings.cloudinary_api_secret,
                secure=True,
            )
            cloudinary.uploader.destroy(public_id, resource_type="image")
        except Exception:
            logger.warning("Failed to delete Cloudinary asset %s", public_id)
