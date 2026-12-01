"""Protected Administrative APIs: Dashboard, Products, Orders, Payments, Banners, Settings."""

from __future__ import annotations

from datetime import UTC, datetime
from decimal import Decimal
from io import BytesIO

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile
from fastapi.responses import StreamingResponse
from openpyxl import Workbook
from sqlalchemy import func, select
from sqlalchemy.orm import selectinload

from app.api.deps import DbSession, require_roles
from app.core.exceptions import BadRequestError, ConflictError, NotFoundError
from app.models import (
    AdminUser,
    Category,
    Colour,
    HomepageBanner,
    Inventory,
    Order,
    PaymentRecord,
    Product,
    ProductImage,
    ProductVariant,
    Size,
    StoreSetting,
)
from app.repositories.order_repository import OrderRepository
from app.repositories.product_repository import ProductRepository
from app.schemas.admin import (
    BannerCreateIn,
    BannerOut,
    BannerUpdateIn,
    DashboardOverviewOut,
    StoreSettingUpdateIn,
)
from app.schemas.order import OrderOut, OrderStatusUpdateIn, PaymentRecordIn, PaymentRecordOut
from app.schemas.product import PaginatedProductsOut, ProductCreate, ProductOut, ProductUpdate
from app.services.cloudinary_service import delete_product_image_asset, upload_product_image
from app.services.inventory_service import InventoryService
from app.services.order_service import serialize_order
from app.services.product_service import serialize_product

router = APIRouter(prefix="/admin", tags=["Admin"])

VALID_ORDER_STATUSES = {
    "Pending Confirmation",
    "Confirmed",
    "Packed",
    "Shipped",
    "Delivered",
    "Cancelled",
}


# ---------------------------------------------------------------------------
# Dashboard Overview
# ---------------------------------------------------------------------------
@router.get("/dashboard/overview", response_model=DashboardOverviewOut)
async def dashboard_overview(
    db: DbSession,
    _admin: AdminUser = Depends(require_roles("super_admin", "catalog_manager", "order_manager")),
) -> DashboardOverviewOut:
    total_products = (await db.scalar(select(func.count(Product.id)))) or 0
    total_orders = (await db.scalar(select(func.count(Order.id)))) or 0
    pending_orders = (
        await db.scalar(
            select(func.count(Order.id)).where(Order.order_status == "Pending Confirmation")
        )
    ) or 0
    completed_orders = (
        await db.scalar(select(func.count(Order.id)).where(Order.order_status == "Delivered"))
    ) or 0
    # Revenue strictly uses verified Paid orders
    verified_revenue = (
        await db.scalar(
            select(func.coalesce(func.sum(Order.total_amount), 0)).where(
                Order.payment_status == "Paid"
            )
        )
    ) or Decimal("0.00")

    low_stock = await InventoryService(db).get_low_stock_alerts()
    recent_orders_rows, _ = await OrderRepository(db).list_orders(page=1, page_size=5)

    return DashboardOverviewOut(
        total_products=total_products,
        total_orders=total_orders,
        pending_orders=pending_orders,
        completed_orders=completed_orders,
        verified_revenue=Decimal(str(verified_revenue)),
        low_stock_items=low_stock,
        recent_orders=[serialize_order(o) for o in recent_orders_rows],
    )


# ---------------------------------------------------------------------------
# Product CRUD
# ---------------------------------------------------------------------------
@router.get("/products", response_model=PaginatedProductsOut)
async def admin_list_products(
    db: DbSession,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    search: str | None = Query(default=None),
    _admin: AdminUser = Depends(require_roles("super_admin", "catalog_manager")),
) -> PaginatedProductsOut:
    items, total = await ProductRepository(db).list_products(
        search=search, page=page, page_size=page_size, active_only=False
    )
    import math

    return PaginatedProductsOut(
        items=[serialize_product(p) for p in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=max(1, math.ceil(total / page_size)) if total > 0 else 1,
    )


@router.post("/products", response_model=ProductOut, status_code=201)
async def admin_create_product(
    db: DbSession,
    payload: ProductCreate,
    _admin: AdminUser = Depends(require_roles("super_admin", "catalog_manager")),
) -> ProductOut:
    cat = await db.scalar(select(Category).where(Category.slug == payload.category_slug))
    if not cat:
        raise NotFoundError(f"Category '{payload.category_slug}' not found")

    if await db.scalar(select(Product).where(Product.slug == payload.slug)):
        raise ConflictError(f"Product slug '{payload.slug}' already exists")
    if await db.scalar(select(Product).where(Product.product_code == payload.product_code)):
        raise ConflictError(f"Product code '{payload.product_code}' already exists")

    if payload.discount_price is not None and payload.discount_price >= payload.base_price:
        raise BadRequestError("Discount price must be less than base price")

    product = Product(
        product_code=payload.product_code,
        name=payload.name,
        slug=payload.slug,
        category_id=cat.id,
        gender_group=payload.gender_group,
        short_tagline=payload.short_tagline,
        description=payload.description,
        fabric_info=payload.fabric_info,
        fit_type=payload.fit_type,
        care_instructions=payload.care_instructions,
        size_guide_json=[row.model_dump(by_alias=True) for row in payload.size_guide],
        base_price=payload.base_price,
        discount_price=payload.discount_price,
        is_featured=payload.is_featured,
        is_new_arrival=payload.is_new_arrival,
        is_best_seller=payload.is_best_seller,
        is_active=payload.is_active,
    )
    db.add(product)
    await db.flush()

    for img in payload.images:
        col_id = None
        if img.colour_slug:
            col = await db.scalar(select(Colour).where(Colour.slug == img.colour_slug))
            col_id = col.id if col else None
        db.add(
            ProductImage(
                product_id=product.id,
                colour_id=col_id,
                image_url=img.image_url,
                alt_text=img.alt_text,
                display_order=img.display_order,
                is_primary=img.is_primary,
            )
        )

    for v_in in payload.variants:
        sz = await db.scalar(select(Size).where(Size.code == v_in.size_code))
        col = await db.scalar(select(Colour).where(Colour.slug == v_in.colour_slug))
        if not sz or not col:
            raise BadRequestError(f"Invalid size '{v_in.size_code}' or colour '{v_in.colour_slug}'")
        sku = v_in.sku or f"{product.product_code}-{col.slug[:3].upper()}-{sz.code}"
        variant = ProductVariant(
            product_id=product.id,
            size_id=sz.id,
            colour_id=col.id,
            sku=sku,
            price_override=v_in.price_override,
            is_active=True,
        )
        db.add(variant)
        await db.flush()
        db.add(Inventory(variant_id=variant.id, stock_quantity=v_in.initial_stock))

    await db.commit()
    full_product = await ProductRepository(db).get_by_id(product.id)
    return serialize_product(full_product)


@router.get("/products/{product_id}", response_model=ProductOut)
async def admin_get_product(
    db: DbSession,
    product_id: str,
    _admin: AdminUser = Depends(require_roles("super_admin", "catalog_manager")),
) -> ProductOut:
    product = await ProductRepository(db).get_by_id(product_id)
    if not product:
        raise NotFoundError("Product not found")
    return serialize_product(product)


@router.patch("/products/{product_id}", response_model=ProductOut)
async def admin_update_product(
    db: DbSession,
    product_id: str,
    payload: ProductUpdate,
    _admin: AdminUser = Depends(require_roles("super_admin", "catalog_manager")),
) -> ProductOut:
    product = await ProductRepository(db).get_by_id(product_id)
    if not product:
        raise NotFoundError("Product not found")

    data = payload.model_dump(exclude_unset=True)
    for field, val in data.items():
        setattr(product, field, val)

    if product.discount_price is not None and product.discount_price >= product.base_price:
        raise BadRequestError("Discount price must be less than base price")

    await db.commit()
    refreshed = await ProductRepository(db).get_by_id(product_id)
    return serialize_product(refreshed)


@router.delete("/products/{product_id}", status_code=204)
async def admin_archive_product(
    db: DbSession,
    product_id: str,
    _admin: AdminUser = Depends(require_roles("super_admin", "catalog_manager")),
) -> None:
    product = await ProductRepository(db).get_by_id(product_id)
    if not product:
        raise NotFoundError("Product not found")
    product.is_active = False
    await db.commit()


@router.post("/products/{product_id}/images", status_code=201)
async def admin_upload_product_image(
    db: DbSession,
    product_id: str,
    file: UploadFile = File(...),
    colour_slug: str | None = Form(default=None),
    alt_text: str = Form(default=""),
    is_primary: bool = Form(default=False),
    _admin: AdminUser = Depends(require_roles("super_admin", "catalog_manager")),
) -> dict:
    product = await ProductRepository(db).get_by_id(product_id)
    if not product:
        raise NotFoundError("Product not found")

    raw_bytes = await file.read()
    image_url, public_id = upload_product_image(
        raw_bytes, file.content_type, product.product_code
    )

    col_id = None
    if colour_slug:
        col = await db.scalar(select(Colour).where(Colour.slug == colour_slug))
        col_id = col.id if col else None

    if is_primary:
        for existing in product.images:
            existing.is_primary = False

    img = ProductImage(
        product_id=product.id,
        colour_id=col_id,
        image_url=image_url,
        public_id=public_id,
        alt_text=alt_text or product.name,
        display_order=len(product.images),
        is_primary=is_primary or len(product.images) == 0,
    )
    db.add(img)
    await db.commit()
    await db.refresh(img)
    return {
        "id": img.id,
        "url": img.image_url,
        "publicId": img.public_id,
        "alt": img.alt_text,
        "colourSlug": colour_slug,
        "isPrimary": img.is_primary,
    }


@router.patch("/products/{product_id}/images/{image_id}/primary", status_code=200)
async def admin_set_primary_image(
    db: DbSession,
    product_id: str,
    image_id: str,
    _admin: AdminUser = Depends(require_roles("super_admin", "catalog_manager")),
) -> dict:
    product = await ProductRepository(db).get_by_id(product_id)
    if not product:
        raise NotFoundError("Product not found")
    target = next((i for i in product.images if i.id == image_id), None)
    if not target:
        raise NotFoundError("Product image not found")
    for img in product.images:
        img.is_primary = img.id == image_id
    await db.commit()
    return {"id": image_id, "isPrimary": True}


@router.delete("/products/{product_id}/images/{image_id}", status_code=204)
async def admin_delete_product_image(
    db: DbSession,
    product_id: str,
    image_id: str,
    _admin: AdminUser = Depends(require_roles("super_admin", "catalog_manager")),
) -> None:
    img = await db.scalar(
        select(ProductImage).where(
            ProductImage.id == image_id, ProductImage.product_id == product_id
        )
    )
    if not img:
        raise NotFoundError("Product image not found")
    delete_product_image_asset(img.public_id)
    await db.delete(img)
    await db.commit()


# ---------------------------------------------------------------------------
# Order Management & Payment Verification
# ---------------------------------------------------------------------------
@router.get("/orders", response_model=list[OrderOut])
async def admin_list_orders(
    db: DbSession,
    search: str | None = Query(default=None),
    order_status: str | None = Query(default=None),
    payment_status: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    _admin: AdminUser = Depends(require_roles("super_admin", "order_manager")),
) -> list[OrderOut]:
    orders, _ = await OrderRepository(db).list_orders(
        search=search,
        order_status=order_status,
        payment_status=payment_status,
        page=page,
        page_size=page_size,
    )
    return [serialize_order(o) for o in orders]


@router.get("/orders/{order_id}", response_model=OrderOut)
async def admin_get_order(
    db: DbSession,
    order_id: str,
    _admin: AdminUser = Depends(require_roles("super_admin", "order_manager")),
) -> OrderOut:
    order = await OrderRepository(db).get_by_id(order_id)
    if not order:
        raise NotFoundError("Order not found")
    return serialize_order(order)


@router.patch("/orders/{order_id}/status", response_model=OrderOut)
async def admin_update_order_status(
    db: DbSession,
    order_id: str,
    payload: OrderStatusUpdateIn,
    _admin: AdminUser = Depends(require_roles("super_admin", "order_manager")),
) -> OrderOut:
    if payload.order_status not in VALID_ORDER_STATUSES:
        raise BadRequestError(f"Invalid order status. Allowed: {sorted(VALID_ORDER_STATUSES)}")

    order = await OrderRepository(db).get_by_id(order_id)
    if not order:
        raise NotFoundError("Order not found")

    prev_status = order.order_status
    order.order_status = payload.order_status
    if payload.admin_notes is not None:
        order.admin_notes = payload.admin_notes

    # Atomically restore stock when cancelling a non-cancelled order
    if payload.order_status == "Cancelled" and prev_status != "Cancelled":
        inv_svc = InventoryService(db)
        for item in order.items:
            if item.variant_id:
                await inv_svc.restore_stock(item.variant_id, item.quantity)

    await db.commit()
    refreshed = await OrderRepository(db).get_by_id(order_id)
    return serialize_order(refreshed)


@router.post("/orders/{order_id}/payments", response_model=PaymentRecordOut, status_code=201)
async def admin_record_payment(
    db: DbSession,
    order_id: str,
    payload: PaymentRecordIn,
    admin: AdminUser = Depends(require_roles("super_admin", "order_manager")),
) -> PaymentRecordOut:
    order = await OrderRepository(db).get_by_id(order_id)
    if not order:
        raise NotFoundError("Order not found")

    record = PaymentRecord(
        order_id=order.id,
        amount=payload.amount,
        payment_method=payload.payment_method,
        transaction_reference=payload.transaction_reference,
        status="Verified",
        verified_by_admin_id=admin.id,
        verified_at=datetime.now(UTC),
        notes=payload.notes,
    )
    db.add(record)
    order.payment_status = "Paid"
    if order.order_status == "Pending Confirmation":
        order.order_status = "Confirmed"

    await db.commit()
    await db.refresh(record)
    return PaymentRecordOut.model_validate(record)


# ---------------------------------------------------------------------------
# Banners & Store Settings
# ---------------------------------------------------------------------------
@router.get("/banners", response_model=list[BannerOut])
async def admin_list_banners(
    db: DbSession,
    _admin: AdminUser = Depends(require_roles("super_admin", "catalog_manager")),
) -> list[BannerOut]:
    banners = (
        await db.scalars(select(HomepageBanner).order_by(HomepageBanner.display_order))
    ).all()
    return [BannerOut.model_validate(b) for b in banners]


@router.post("/banners", response_model=BannerOut, status_code=201)
async def admin_create_banner(
    db: DbSession,
    payload: BannerCreateIn,
    _admin: AdminUser = Depends(require_roles("super_admin", "catalog_manager")),
) -> BannerOut:
    banner = HomepageBanner(**payload.model_dump())
    db.add(banner)
    await db.commit()
    await db.refresh(banner)
    return BannerOut.model_validate(banner)


@router.patch("/banners/{banner_id}", response_model=BannerOut)
async def admin_update_banner(
    db: DbSession,
    banner_id: str,
    payload: BannerUpdateIn,
    _admin: AdminUser = Depends(require_roles("super_admin", "catalog_manager")),
) -> BannerOut:
    banner = await db.scalar(select(HomepageBanner).where(HomepageBanner.id == banner_id))
    if not banner:
        raise NotFoundError("Banner not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(banner, k, v)
    await db.commit()
    await db.refresh(banner)
    return BannerOut.model_validate(banner)


@router.get("/settings")
async def admin_get_settings(
    db: DbSession,
    _admin: AdminUser = Depends(require_roles("super_admin")),
) -> dict:
    rows = (await db.scalars(select(StoreSetting))).all()
    return {r.key: r.value_json for r in rows}


@router.put("/settings/{key}")
async def admin_update_setting(
    db: DbSession,
    key: str,
    payload: StoreSettingUpdateIn,
    admin: AdminUser = Depends(require_roles("super_admin")),
) -> dict:
    row = await db.scalar(select(StoreSetting).where(StoreSetting.key == key))
    if not row:
        row = StoreSetting(key=key, value_json=payload.value_json, updated_by_admin_id=admin.id)
        db.add(row)
    else:
        row.value_json = payload.value_json
        row.updated_by_admin_id = admin.id
    await db.commit()
    return {"key": row.key, "value": row.value_json}


# ---------------------------------------------------------------------------
# Excel (.xlsx) Exports: Orders & Inventory
# ---------------------------------------------------------------------------
@router.get("/exports/orders.xlsx")
async def export_orders_excel(
    db: DbSession,
    _admin: AdminUser = Depends(require_roles("super_admin", "order_manager")),
) -> StreamingResponse:
    orders, _ = await OrderRepository(db).list_orders(page=1, page_size=5000)

    wb = Workbook()
    ws_orders = wb.active
    ws_orders.title = "Orders"
    ws_orders.append(
        [
            "Order Number",
            "Date",
            "Customer Name",
            "Phone",
            "Address",
            "City",
            "State",
            "Pincode",
            "Subtotal (INR)",
            "Shipping (INR)",
            "Total (INR)",
            "Order Status",
            "Payment Status",
            "Items Summary",
        ]
    )

    ws_items = wb.create_sheet("Order Items")
    ws_items.append(
        [
            "Order Number",
            "Product Code",
            "Product Name",
            "SKU",
            "Size",
            "Colour",
            "Unit Price (INR)",
            "Quantity",
            "Line Total (INR)",
        ]
    )

    for o in orders:
        addr = o.shipping_address_line1 + (
            f", {o.shipping_address_line2}" if o.shipping_address_line2 else ""
        )
        summary = "; ".join(
            f"{it.product_name_snapshot} ({it.size_snapshot}/{it.colour_snapshot}) x{it.quantity}"
            for it in o.items
        )
        ws_orders.append(
            [
                o.order_number,
                o.created_at.strftime("%Y-%m-%d %H:%M"),
                o.customer_name,
                o.customer_phone,
                addr,
                o.shipping_city,
                o.shipping_state,
                o.shipping_pincode,
                float(o.subtotal_amount),
                float(o.shipping_amount),
                float(o.total_amount),
                o.order_status,
                o.payment_status,
                summary,
            ]
        )
        for it in o.items:
            ws_items.append(
                [
                    o.order_number,
                    it.product_code_snapshot,
                    it.product_name_snapshot,
                    it.sku_snapshot,
                    it.size_snapshot,
                    it.colour_snapshot,
                    float(it.unit_price_snapshot),
                    it.quantity,
                    float(it.line_total),
                ]
            )

    buf = BytesIO()
    wb.save(buf)
    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="fospa-orders.xlsx"'},
    )


@router.get("/exports/inventory.xlsx")
async def export_inventory_excel(
    db: DbSession,
    _admin: AdminUser = Depends(require_roles("super_admin", "catalog_manager")),
) -> StreamingResponse:
    rows = (
        await db.scalars(
            select(Inventory)
            .options(
                selectinload(Inventory.variant).selectinload(ProductVariant.product),
                selectinload(Inventory.variant).selectinload(ProductVariant.size),
                selectinload(Inventory.variant).selectinload(ProductVariant.colour),
            )
            .order_by(Inventory.stock_quantity.asc())
        )
    ).all()

    wb = Workbook()
    ws = wb.active
    ws.title = "Inventory"
    ws.append(
        [
            "SKU",
            "Product Code",
            "Product Name",
            "Department",
            "Size",
            "Colour",
            "Stock Quantity",
            "Low-Stock Threshold",
            "Status",
        ]
    )

    for inv in rows:
        v = inv.variant
        p = v.product if v else None
        status_label = (
            "Out of Stock"
            if inv.stock_quantity == 0
            else ("Low Stock" if inv.stock_quantity <= inv.low_stock_threshold else "Healthy")
        )
        ws.append(
            [
                v.sku if v else "",
                p.product_code if p else "",
                p.name if p else "",
                p.gender_group if p else "",
                v.size.code if v and v.size else "",
                v.colour.name if v and v.colour else "",
                inv.stock_quantity,
                inv.low_stock_threshold,
                status_label,
            ]
        )

    buf = BytesIO()
    wb.save(buf)
    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="fospa-inventory.xlsx"'},
    )
