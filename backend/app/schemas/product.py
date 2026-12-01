"""Product & catalog schemas aligned with frontend storefront.ts."""

from __future__ import annotations

from datetime import datetime
from decimal import Decimal

from pydantic import Field

from app.schemas.common import CamelModel


class ColourOut(CamelModel):
    id: str
    name: str
    slug: str
    hex_code: str


class ProductImageOut(CamelModel):
    id: str
    url: str
    alt: str
    colour_slug: str | None = None
    is_primary: bool = False


class ProductVariantOut(CamelModel):
    id: str
    sku: str
    size: str
    colour: ColourOut
    stock_quantity: int
    price_override: Decimal | None = None


class SizeGuideRowOut(CamelModel):
    size: str
    chest_inches: str
    shoulder_inches: str
    length_inches: str


class ProductOut(CamelModel):
    id: str
    product_code: str
    name: str
    slug: str
    gender_group: str
    category_slug: str
    category_name: str
    short_tagline: str
    description: str
    fabric_info: str
    fit_type: str
    care_instructions: str
    base_price: Decimal
    original_price: Decimal | None = None
    is_new_arrival: bool
    is_best_seller: bool
    is_featured: bool
    is_active: bool = True
    popularity_score: int
    created_at: datetime
    images: list[ProductImageOut]
    available_sizes: list[str]
    available_colours: list[ColourOut]
    variants: list[ProductVariantOut]
    size_guide: list[SizeGuideRowOut]


class PaginatedProductsOut(CamelModel):
    items: list[ProductOut]
    total: int
    page: int
    page_size: int
    total_pages: int


class FilterOptionsOut(CamelModel):
    sizes: list[str]
    colours: list[ColourOut]
    min_price: Decimal
    max_price: Decimal


class ProductVariantCreate(CamelModel):
    size_code: str
    colour_slug: str
    sku: str | None = None
    price_override: Decimal | None = None
    initial_stock: int = Field(default=0, ge=0)


class ProductImageCreate(CamelModel):
    image_url: str
    alt_text: str = ""
    colour_slug: str | None = None
    display_order: int = 0
    is_primary: bool = False


class ProductCreate(CamelModel):
    product_code: str
    name: str
    slug: str
    category_slug: str
    gender_group: str
    short_tagline: str = ""
    description: str = ""
    fabric_info: str = ""
    fit_type: str = ""
    care_instructions: str = ""
    base_price: Decimal = Field(gt=0)
    discount_price: Decimal | None = Field(default=None, gt=0)
    is_featured: bool = False
    is_new_arrival: bool = False
    is_best_seller: bool = False
    is_active: bool = True
    size_guide: list[SizeGuideRowOut] = []
    images: list[ProductImageCreate] = []
    variants: list[ProductVariantCreate] = []


class ProductUpdate(CamelModel):
    name: str | None = None
    short_tagline: str | None = None
    description: str | None = None
    fabric_info: str | None = None
    fit_type: str | None = None
    care_instructions: str | None = None
    base_price: Decimal | None = Field(default=None, gt=0)
    discount_price: Decimal | None = Field(default=None, gt=0)
    is_featured: bool | None = None
    is_new_arrival: bool | None = None
    is_best_seller: bool | None = None
    is_active: bool | None = None
