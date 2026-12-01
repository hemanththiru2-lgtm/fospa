"""Server-validated persistent cart endpoints (supports anonymous cart_token)."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from decimal import Decimal

from fastapi import APIRouter, Cookie, Header, Response
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.api.deps import DbSession
from app.core.config import settings
from app.core.exceptions import InsufficientStockError, NotFoundError, OutOfStockError
from app.database.base import new_uuid
from app.models import Cart, CartItem, ProductVariant
from app.schemas.cart import CartItemAddIn, CartItemOut, CartItemUpdateIn, CartOut
from app.schemas.product import ColourOut

router = APIRouter(prefix="/cart", tags=["Cart"])

CART_COOKIE_NAME = "fospa_cart_token"


async def _get_or_create_cart(db: DbSession, token: str | None) -> Cart:
    cart: Cart | None = None
    if token:
        stmt = (
            select(Cart)
            .where(Cart.cart_token == token)
            .options(
                selectinload(Cart.items)
                .selectinload(CartItem.variant)
                .selectinload(ProductVariant.product)
                .selectinload(
                    # eager-load images
                    __import__("app.models", fromlist=["Product"]).Product.images
                ),
                selectinload(Cart.items)
                .selectinload(CartItem.variant)
                .selectinload(ProductVariant.size),
                selectinload(Cart.items)
                .selectinload(CartItem.variant)
                .selectinload(ProductVariant.colour),
                selectinload(Cart.items)
                .selectinload(CartItem.variant)
                .selectinload(ProductVariant.inventory),
            )
        )
        cart = await db.scalar(stmt)

    if not cart:
        cart = Cart(
            cart_token=new_uuid(),
            expires_at=datetime.now(UTC) + timedelta(days=30),
        )
        db.add(cart)
        await db.commit()
        await db.refresh(cart, attribute_names=["items"])
    return cart


def _serialize_cart(cart: Cart) -> CartOut:
    items_out: list[CartItemOut] = []
    subtotal = Decimal("0.00")
    total_qty = 0

    for ci in cart.items:
        v = ci.variant
        if not v or not v.product or not v.product.is_active or not v.is_active:
            continue
        p = v.product
        unit_price = (
            v.price_override
            if v.price_override is not None
            else (p.discount_price if p.discount_price is not None else p.base_price)
        )
        orig_price = p.base_price if p.discount_price is not None else None
        max_stock = v.inventory.stock_quantity if v.inventory else 0

        warning: str | None = None
        if max_stock == 0:
            warning = "Out of stock"
        elif ci.quantity > max_stock:
            warning = f"Only {max_stock} left in stock"

        primary_img = next(
            (img.image_url for img in p.images if img.is_primary),
            p.images[0].image_url if p.images else "/images/cat-men.jpg",
        )
        subtotal += (unit_price * ci.quantity).quantize(Decimal("0.01"))
        total_qty += ci.quantity

        items_out.append(
            CartItemOut(
                item_id=ci.id,
                variant_id=v.id,
                product_id=p.id,
                product_slug=p.slug,
                product_code=p.product_code,
                product_name=p.name,
                gender_group=p.gender_group,
                image_url=primary_img,
                size=v.size.code,
                colour=ColourOut(
                    id=str(v.colour.id),
                    name=v.colour.name,
                    slug=v.colour.slug,
                    hex_code=v.colour.hex_code,
                ),
                unit_price=unit_price,
                original_price=orig_price,
                quantity=ci.quantity,
                max_stock=max_stock,
                warning=warning,
            )
        )

    free_thresh = Decimal(str(settings.free_shipping_threshold))
    flat_fee = Decimal(str(settings.flat_shipping_fee))
    shipping = Decimal("0.00") if (subtotal == 0 or subtotal >= free_thresh) else flat_fee
    return CartOut(
        cart_token=cart.cart_token,
        items=items_out,
        subtotal=subtotal,
        shipping_amount=shipping,
        total_amount=(subtotal + shipping).quantize(Decimal("0.01")),
        item_count=total_qty,
    )


def _extract_token(cookie_tok: str | None, header_tok: str | None) -> str | None:
    return header_tok or cookie_tok


@router.post("", response_model=CartOut)
async def create_or_get_cart(
    db: DbSession,
    response: Response,
    fospa_cart_token: str | None = Cookie(default=None, alias=CART_COOKIE_NAME),
    x_cart_token: str | None = Header(default=None, alias="X-Cart-Token"),
) -> CartOut:
    cart = await _get_or_create_cart(db, _extract_token(fospa_cart_token, x_cart_token))
    response.set_cookie(
        key=CART_COOKIE_NAME,
        value=cart.cart_token,
        httponly=True,
        samesite="lax",
        secure=settings.is_production,
        max_age=30 * 24 * 3600,
    )
    return _serialize_cart(cart)


@router.get("", response_model=CartOut)
async def get_cart(
    db: DbSession,
    fospa_cart_token: str | None = Cookie(default=None, alias=CART_COOKIE_NAME),
    x_cart_token: str | None = Header(default=None, alias="X-Cart-Token"),
) -> CartOut:
    cart = await _get_or_create_cart(db, _extract_token(fospa_cart_token, x_cart_token))
    return _serialize_cart(cart)


@router.post("/items", response_model=CartOut)
async def add_cart_item(
    db: DbSession,
    payload: CartItemAddIn,
    response: Response,
    fospa_cart_token: str | None = Cookie(default=None, alias=CART_COOKIE_NAME),
    x_cart_token: str | None = Header(default=None, alias="X-Cart-Token"),
) -> CartOut:
    cart = await _get_or_create_cart(db, _extract_token(fospa_cart_token, x_cart_token))

    variant = await db.scalar(
        select(ProductVariant)
        .where(ProductVariant.id == payload.variant_id, ProductVariant.is_active.is_(True))
        .options(selectinload(ProductVariant.inventory), selectinload(ProductVariant.product))
    )
    if not variant or not variant.product or not variant.product.is_active:
        raise NotFoundError("Product variant not found")

    stock = variant.inventory.stock_quantity if variant.inventory else 0
    if stock <= 0:
        raise OutOfStockError("Selected size & colour is currently out of stock")

    existing_item = next((i for i in cart.items if i.variant_id == variant.id), None)
    new_qty = (existing_item.quantity if existing_item else 0) + payload.quantity
    if new_qty > stock:
        raise InsufficientStockError(f"Only {stock} unit(s) available in stock")

    if existing_item:
        existing_item.quantity = new_qty
    else:
        db.add(CartItem(cart_id=cart.id, variant_id=variant.id, quantity=payload.quantity))

    await db.commit()
    refreshed = await _get_or_create_cart(db, cart.cart_token)
    response.set_cookie(
        key=CART_COOKIE_NAME,
        value=refreshed.cart_token,
        httponly=True,
        samesite="lax",
        secure=settings.is_production,
        max_age=30 * 24 * 3600,
    )
    return _serialize_cart(refreshed)


@router.patch("/items/{item_id}", response_model=CartOut)
async def update_cart_item(
    db: DbSession,
    item_id: str,
    payload: CartItemUpdateIn,
    fospa_cart_token: str | None = Cookie(default=None, alias=CART_COOKIE_NAME),
    x_cart_token: str | None = Header(default=None, alias="X-Cart-Token"),
) -> CartOut:
    cart = await _get_or_create_cart(db, _extract_token(fospa_cart_token, x_cart_token))
    item = next((i for i in cart.items if i.id == item_id), None)
    if not item:
        raise NotFoundError("Cart item not found")

    stock = item.variant.inventory.stock_quantity if item.variant and item.variant.inventory else 0
    if payload.quantity > stock:
        raise InsufficientStockError(f"Only {stock} unit(s) available in stock")

    item.quantity = payload.quantity
    await db.commit()
    refreshed = await _get_or_create_cart(db, cart.cart_token)
    return _serialize_cart(refreshed)


@router.delete("/items/{item_id}", response_model=CartOut)
async def remove_cart_item(
    db: DbSession,
    item_id: str,
    fospa_cart_token: str | None = Cookie(default=None, alias=CART_COOKIE_NAME),
    x_cart_token: str | None = Header(default=None, alias="X-Cart-Token"),
) -> CartOut:
    cart = await _get_or_create_cart(db, _extract_token(fospa_cart_token, x_cart_token))
    item = next((i for i in cart.items if i.id == item_id), None)
    if not item:
        raise NotFoundError("Cart item not found")

    await db.delete(item)
    await db.commit()
    refreshed = await _get_or_create_cart(db, cart.cart_token)
    return _serialize_cart(refreshed)
