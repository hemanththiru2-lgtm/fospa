"""Database seed script: roles, admin user, sizes, colours, categories, 10 products, banners, store settings."""

from __future__ import annotations

import asyncio
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.logging import get_logger, setup_logging
from app.core.security import hash_password
from app.database.session import AsyncSessionFactory
from app.models import (
    AdminUser,
    Category,
    Colour,
    HomepageBanner,
    Inventory,
    Product,
    ProductImage,
    ProductVariant,
    Role,
    Size,
    StoreSetting,
)

logger = get_logger(__name__)

ROLES = [
    ("super_admin", "Full administrative access across catalog, orders, and store settings"),
    ("catalog_manager", "Manage products, categories, variants, and inventory"),
    ("order_manager", "Manage orders, shipping status, and payment verification"),
]

SIZES = [
    # Men & general
    ("XS", "Extra Small", "teens", 1),
    ("S", "Small", "men", 2),
    ("M", "Medium", "men", 3),
    ("L", "Large", "men", 4),
    ("XL", "Extra Large", "men", 5),
    ("XXL", "Double Extra Large", "men", 6),
    # Teens age-based
    ("13-14Y", "13-14 Years", "teens", 7),
    ("15-16Y", "15-16 Years", "teens", 8),
    # Boys age-based
    ("4-5Y", "4-5 Years", "boys", 9),
    ("6-7Y", "6-7 Years", "boys", 10),
    ("8-9Y", "8-9 Years", "boys", 11),
    ("10-11Y", "10-11 Years", "boys", 12),
    ("12-13Y", "12-13 Years", "boys", 13),
]

COLOURS = [
    ("Ivory Sand", "ivory-sand", "#EDE8DC", 1),
    ("Charcoal", "charcoal", "#2D2D2B", 2),
    ("Olive Moss", "olive-moss", "#4C5742", 3),
    ("Slate Blue", "slate-blue", "#566B7E", 4),
    ("Sage Green", "sage-green", "#7D8C75", 5),
    ("Indigo Wash", "indigo-wash", "#2A384D", 6),
    ("Deep Navy", "deep-navy", "#1E283A", 7),
    ("Warm Stone", "warm-stone", "#D4CBC0", 8),
]

MEN_SIZE_GUIDE = [
    {"size": "S", "chestInches": "38", "shoulderInches": "17.0", "lengthInches": "28.0"},
    {"size": "M", "chestInches": "40", "shoulderInches": "17.5", "lengthInches": "28.5"},
    {"size": "L", "chestInches": "42", "shoulderInches": "18.2", "lengthInches": "29.5"},
    {"size": "XL", "chestInches": "44", "shoulderInches": "19.0", "lengthInches": "30.0"},
    {"size": "XXL", "chestInches": "46", "shoulderInches": "19.5", "lengthInches": "30.5"},
]

TEENS_SIZE_GUIDE = [
    {"size": "XS", "chestInches": "34", "shoulderInches": "15.5", "lengthInches": "25.0"},
    {"size": "S", "chestInches": "36", "shoulderInches": "16.0", "lengthInches": "26.0"},
    {"size": "M", "chestInches": "38", "shoulderInches": "16.8", "lengthInches": "27.0"},
    {"size": "L", "chestInches": "40", "shoulderInches": "17.5", "lengthInches": "27.5"},
    {"size": "13-14Y", "chestInches": "34", "shoulderInches": "15.5", "lengthInches": "25.0"},
    {"size": "15-16Y", "chestInches": "36", "shoulderInches": "16.2", "lengthInches": "26.2"},
]

BOYS_SIZE_GUIDE = [
    {"size": "4-5Y", "chestInches": "24", "shoulderInches": "11.0", "lengthInches": "17.5"},
    {"size": "6-7Y", "chestInches": "26", "shoulderInches": "12.0", "lengthInches": "19.0"},
    {"size": "8-9Y", "chestInches": "28", "shoulderInches": "12.8", "lengthInches": "20.5"},
    {"size": "10-11Y", "chestInches": "30", "shoulderInches": "13.5", "lengthInches": "22.0"},
    {"size": "12-13Y", "chestInches": "32", "shoulderInches": "14.2", "lengthInches": "23.5"},
]


async def seed_database(session: AsyncSession) -> None:
    # 1. Roles
    role_map: dict[str, Role] = {}
    for name, desc in ROLES:
        existing = await session.scalar(select(Role).where(Role.name == name))
        if not existing:
            existing = Role(name=name, description=desc)
            session.add(existing)
            await session.flush()
        role_map[name] = existing

    # 2. Initial Super Admin
    admin = await session.scalar(select(AdminUser).where(AdminUser.email == settings.admin_email))
    if not admin:
        admin = AdminUser(
            email=settings.admin_email,
            password_hash=hash_password(settings.admin_password),
            full_name="FOSPA Super Admin",
            role_id=role_map["super_admin"].id,
            is_active=True,
        )
        session.add(admin)

    # 3. Sizes
    size_map: dict[str, Size] = {}
    for code, label, group, order in SIZES:
        s = await session.scalar(select(Size).where(Size.code == code))
        if not s:
            s = Size(code=code, label=label, category_group=group, sort_order=order)
            session.add(s)
            await session.flush()
        size_map[code] = s

    # 4. Colours
    colour_map: dict[str, Colour] = {}
    for name, slug, hex_code, order in COLOURS:
        c = await session.scalar(select(Colour).where(Colour.slug == slug))
        if not c:
            c = Colour(name=name, slug=slug, hex_code=hex_code, sort_order=order)
            session.add(c)
            await session.flush()
        colour_map[slug] = c

    # 5. Categories (top-level + subcategories)
    top_categories = [
        (
            "Men",
            "men",
            "men",
            "Breathable European linen shirts, structured cotton overshirts, and tailored everyday chinos crafted for Indian climates.",
            "/images/cat-men.jpg",
            1,
        ),
        (
            "Teens",
            "teens",
            "teens",
            "Relaxed silhouettes, heavyweight French terry hoodies, and washed utility denim built for everyday movement.",
            "/images/cat-teens.jpg",
            2,
        ),
        (
            "Boys",
            "boys",
            "boys",
            "Soft combed-cotton polos, airy poplin shirts, and durable play-ready shorts engineered for comfort.",
            "/images/cat-boys.jpg",
            3,
        ),
    ]
    cat_map: dict[str, Category] = {}
    for name, slug, group, desc, img, order in top_categories:
        cat = await session.scalar(select(Category).where(Category.slug == slug))
        if not cat:
            cat = Category(
                name=name,
                slug=slug,
                gender_group=group,
                description=desc,
                image_url=img,
                display_order=order,
                is_active=True,
            )
            session.add(cat)
            await session.flush()
        cat_map[slug] = cat

    subcategories = [
        ("Shirts", "shirts", "all", "men", 1),
        ("Trousers", "trousers", "men", "men", 2),
        ("Outerwear", "outerwear", "all", "men", 3),
        ("Hoodies", "hoodies", "teens", "teens", 4),
        ("Polos", "polos", "boys", "boys", 5),
        ("Shorts", "shorts", "boys", "boys", 6),
    ]
    for name, slug, group, parent_slug, order in subcategories:
        cat = await session.scalar(select(Category).where(Category.slug == slug))
        if not cat:
            cat = Category(
                name=name,
                slug=slug,
                gender_group=group,
                parent_id=cat_map[parent_slug].id,
                display_order=order,
                is_active=True,
            )
            session.add(cat)
            await session.flush()
        cat_map[slug] = cat

    # 6. Products (matching Phase 1 mock catalog)
    men_sizes = ["S", "M", "L", "XL", "XXL"]
    teens_sizes = ["XS", "S", "M", "L", "13-14Y", "15-16Y"]
    boys_sizes = ["4-5Y", "6-7Y", "8-9Y", "10-11Y", "12-13Y"]

    products_spec = [
        {
            "product_code": "FSP-MN-SH-101",
            "name": "Atelier Pure Linen Mandarin Shirt",
            "slug": "atelier-pure-linen-mandarin-shirt",
            "gender_group": "men",
            "cat_slug": "shirts",
            "short_tagline": "100% European Flax Linen · Regular Tailored Fit",
            "description": "Cut from enzyme-washed European flax for effortless breathability, our Mandarin Shirt balances crisp collar structure with a softly curved hem suited for both tucked and untucked wear.",
            "fabric_info": "100% Pure European Flax Linen (145 GSM), bio-washed for low shrinkage and natural lustre.",
            "fit_type": "Regular Tailored Fit",
            "care_instructions": "Gentle cold machine wash with mild detergent. Line dry in shade. Warm steam iron.",
            "base_price": Decimal("2499.00"),
            "discount_price": Decimal("1899.00"),
            "is_new_arrival": True,
            "is_best_seller": True,
            "is_featured": True,
            "popularity_score": 98,
            "size_guide": MEN_SIZE_GUIDE,
            "sizes": men_sizes,
            "colours": ["ivory-sand", "warm-stone", "olive-moss"],
            "stock_pattern": [14, 9, 12, 3, 0, 8, 11, 6, 4, 2],
            "images": [
                (
                    "/images/prod-men-linen-shirt.jpg",
                    "Atelier Pure Linen Mandarin Shirt in Ivory Sand",
                    "ivory-sand",
                    True,
                ),
                ("/images/cat-men.jpg", "Atelier Pure Linen Shirt full look", "warm-stone", False),
                (
                    "/images/brand-craftsmanship.jpg",
                    "Close-up of natural linen weave and horn buttons",
                    None,
                    False,
                ),
            ],
        },
        {
            "product_code": "FSP-MN-TR-102",
            "name": "Tailored Stretch Cotton Chinos",
            "slug": "tailored-stretch-cotton-chinos",
            "gender_group": "men",
            "cat_slug": "trousers",
            "short_tagline": "Combed Cotton Elastane Twill · Tapered Silhouette",
            "description": "Engineered for all-day desk-to-dinner versatility, these chinos feature a clean flat front, corozo-inspired matte buttons, and 2% comfort stretch recovery.",
            "fabric_info": "98% Combed Compact Cotton, 2% Elastane Twill (260 GSM).",
            "fit_type": "Slim Tapered Fit",
            "care_instructions": "Machine wash cold inside out. Do not tumble dry. Medium iron.",
            "base_price": Decimal("2299.00"),
            "discount_price": Decimal("1799.00"),
            "is_new_arrival": False,
            "is_best_seller": True,
            "is_featured": True,
            "popularity_score": 95,
            "size_guide": MEN_SIZE_GUIDE,
            "sizes": men_sizes,
            "colours": ["charcoal", "deep-navy", "warm-stone"],
            "stock_pattern": [12, 16, 7, 5, 2, 10, 0, 8, 9, 4],
            "images": [
                (
                    "/images/prod-men-chinos.jpg",
                    "Tailored Stretch Cotton Chinos in Charcoal",
                    "charcoal",
                    True,
                ),
                (
                    "/images/cat-men.jpg",
                    "Tailored Chinos styled with linen shirt",
                    "warm-stone",
                    False,
                ),
            ],
        },
        {
            "product_code": "FSP-MN-OW-103",
            "name": "Structured Twill Utility Overshirt",
            "slug": "structured-twill-utility-overshirt",
            "gender_group": "men",
            "cat_slug": "outerwear",
            "short_tagline": "Heavyweight Brushed Twill · Double Chest Pockets",
            "description": "Designed as an effortless transitional layer between a shirt and light jacket. Built with twin mitred chest pockets, felled seams, and matte tonal buttons.",
            "fabric_info": "100% Heavyweight Peached Cotton Twill (290 GSM).",
            "fit_type": "Relaxed Layering Fit",
            "care_instructions": "Cold gentle wash. Reshape while damp and dry flat.",
            "base_price": Decimal("2999.00"),
            "discount_price": Decimal("2499.00"),
            "is_new_arrival": True,
            "is_best_seller": False,
            "is_featured": True,
            "popularity_score": 89,
            "size_guide": MEN_SIZE_GUIDE,
            "sizes": men_sizes,
            "colours": ["olive-moss", "charcoal"],
            "stock_pattern": [8, 10, 6, 2, 0, 7, 9, 4],
            "images": [
                (
                    "/images/prod-men-overshirt.jpg",
                    "Structured Twill Utility Overshirt in Olive Moss",
                    "olive-moss",
                    True,
                ),
                (
                    "/images/brand-craftsmanship.jpg",
                    "Heavyweight cotton twill texture",
                    None,
                    False,
                ),
            ],
        },
        {
            "product_code": "FSP-MN-SH-104",
            "name": "Brushed Oxford Button-Down Shirt",
            "slug": "brushed-oxford-button-down-shirt",
            "gender_group": "men",
            "cat_slug": "shirts",
            "short_tagline": "Long-Staple Yarn-Dyed Oxford · Box Pleat Back",
            "description": "A wardrobe cornerstone woven from two-ply long-staple cotton oxford yarns and lightly brushed for immediate broken-in softness from day one.",
            "fabric_info": "100% Long-Staple Yarn-Dyed Cotton Oxford (165 GSM).",
            "fit_type": "Tailored Modern Fit",
            "care_instructions": "Machine wash cold. Tumble dry low. Warm iron if desired.",
            "base_price": Decimal("1599.00"),
            "discount_price": None,
            "is_new_arrival": False,
            "is_best_seller": True,
            "is_featured": False,
            "popularity_score": 91,
            "size_guide": MEN_SIZE_GUIDE,
            "sizes": men_sizes,
            "colours": ["slate-blue", "ivory-sand", "deep-navy"],
            "stock_pattern": [11, 14, 9, 5, 3, 12, 8, 6, 0, 7],
            "images": [
                (
                    "/images/prod-men-oxford-shirt.jpg",
                    "Brushed Oxford Button-Down Shirt in Slate Blue",
                    "slate-blue",
                    True,
                ),
                ("/images/brand-craftsmanship.jpg", "Oxford cotton weave detail", None, False),
            ],
        },
        {
            "product_code": "FSP-TN-HD-201",
            "name": "Heavyweight Boxy French Terry Hoodie",
            "slug": "heavyweight-boxy-french-terry-hoodie",
            "gender_group": "teens",
            "cat_slug": "hoodies",
            "short_tagline": "380 GSM Combed French Terry · Drop-Shoulder Cut",
            "description": "Built for teen layering with a structured double-lined hood, clean kangaroo pocket, and breathable unbrushed loopback cotton interior.",
            "fabric_info": "100% Combed Ring-Spun French Terry Cotton (380 GSM).",
            "fit_type": "Boxy Relaxed Fit",
            "care_instructions": "Wash cold with similar colours. Dry flat to preserve shoulder structure.",
            "base_price": Decimal("1999.00"),
            "discount_price": Decimal("1699.00"),
            "is_new_arrival": True,
            "is_best_seller": True,
            "is_featured": True,
            "popularity_score": 94,
            "size_guide": TEENS_SIZE_GUIDE,
            "sizes": teens_sizes,
            "colours": ["sage-green", "charcoal", "warm-stone"],
            "stock_pattern": [10, 12, 8, 4, 9, 3, 0, 11, 6, 5],
            "images": [
                (
                    "/images/prod-teens-hoodie.jpg",
                    "Heavyweight Boxy French Terry Hoodie in Sage Green",
                    "sage-green",
                    True,
                ),
                ("/images/cat-teens.jpg", "Teens utility outfit look", None, False),
            ],
        },
        {
            "product_code": "FSP-TN-OW-202",
            "name": "Indigo Washed Utility Denim Jacket",
            "slug": "indigo-washed-utility-denim-jacket",
            "gender_group": "teens",
            "cat_slug": "outerwear",
            "short_tagline": "12 oz Enzyme-Washed Denim · Contrast Twin Stitching",
            "description": "A modernised trucker silhouette with deep side-entry welt pockets, antique matte metal hardware, and softened 12 oz cotton denim.",
            "fabric_info": "100% Cotton 12 oz Ring-Spun Denim, enzyme stone-washed.",
            "fit_type": "Regular Street Fit",
            "care_instructions": "Spot clean or wash separately in cold water. Hang dry.",
            "base_price": Decimal("2799.00"),
            "discount_price": Decimal("2299.00"),
            "is_new_arrival": True,
            "is_best_seller": False,
            "is_featured": True,
            "popularity_score": 88,
            "size_guide": TEENS_SIZE_GUIDE,
            "sizes": teens_sizes,
            "colours": ["indigo-wash", "charcoal"],
            "stock_pattern": [7, 9, 11, 4, 2, 0, 8, 6],
            "images": [
                (
                    "/images/prod-teens-denim.jpg",
                    "Indigo Washed Utility Denim Jacket",
                    "indigo-wash",
                    True,
                ),
                ("/images/cat-teens.jpg", "Teen outerwear street styling", None, False),
            ],
        },
        {
            "product_code": "FSP-TN-SH-203",
            "name": "Teens Relaxed Olive Field Overshirt",
            "slug": "teens-relaxed-olive-field-overshirt",
            "gender_group": "teens",
            "cat_slug": "shirts",
            "short_tagline": "Garment-Dyed Cotton Canvas · Easy Everyday Layer",
            "description": "Garment-dyed for subtle depth of colour, this relaxed overshirt layers effortlessly over graphic or plain tees throughout the year.",
            "fabric_info": "100% Combed Cotton Canvas (240 GSM).",
            "fit_type": "Relaxed Fit",
            "care_instructions": "Machine wash cold. Warm iron.",
            "base_price": Decimal("1499.00"),
            "discount_price": None,
            "is_new_arrival": False,
            "is_best_seller": True,
            "is_featured": False,
            "popularity_score": 84,
            "size_guide": TEENS_SIZE_GUIDE,
            "sizes": teens_sizes,
            "colours": ["olive-moss", "slate-blue"],
            "stock_pattern": [9, 11, 13, 5, 3, 8, 7, 4],
            "images": [
                (
                    "/images/cat-teens.jpg",
                    "Teens Relaxed Olive Field Overshirt",
                    "olive-moss",
                    True,
                ),
                (
                    "/images/prod-men-overshirt.jpg",
                    "Olive cotton twill fabric texture",
                    None,
                    False,
                ),
            ],
        },
        {
            "product_code": "FSP-BY-PL-301",
            "name": "Junior Tipped Pique Cotton Polo",
            "slug": "junior-tipped-pique-cotton-polo",
            "gender_group": "boys",
            "cat_slug": "polos",
            "short_tagline": "220 GSM Breathable Pique · Soft Ribbed Collar",
            "description": "Knitted from soft breathable honeycomb pique with crisp contrast tipping along the collar and cuffs, reinforced at the side vents for active play.",
            "fabric_info": "100% Super-Combed Cotton Pique (220 GSM), pre-shrunk.",
            "fit_type": "Classic Comfort Fit",
            "care_instructions": "Machine wash cold gentle cycle. Do not bleach.",
            "base_price": Decimal("1199.00"),
            "discount_price": Decimal("899.00"),
            "is_new_arrival": True,
            "is_best_seller": True,
            "is_featured": True,
            "popularity_score": 93,
            "size_guide": BOYS_SIZE_GUIDE,
            "sizes": boys_sizes,
            "colours": ["deep-navy", "ivory-sand", "sage-green"],
            "stock_pattern": [15, 18, 12, 6, 3, 10, 0, 9, 14, 5],
            "images": [
                (
                    "/images/prod-boys-polo.jpg",
                    "Junior Tipped Pique Cotton Polo in Deep Navy",
                    "deep-navy",
                    True,
                ),
                ("/images/cat-boys.jpg", "Boys Polo paired with chino shorts", None, False),
            ],
        },
        {
            "product_code": "FSP-BY-ST-302",
            "name": "Boys Heritage Chino Shorts & Polo Set",
            "slug": "boys-heritage-chino-shorts-polo-set",
            "gender_group": "boys",
            "cat_slug": "shorts",
            "short_tagline": "Adjustable Inner Waistband · Soft Brushed Twill",
            "description": "Tailored knee-length chino shorts crafted with a concealed adjustable elastic waistband and soft cotton pocket bags for all-day comfort.",
            "fabric_info": "100% Brushed Cotton Twill (230 GSM).",
            "fit_type": "Easy Everyday Fit",
            "care_instructions": "Machine wash cold. Tumble dry low.",
            "base_price": Decimal("1299.00"),
            "discount_price": Decimal("999.00"),
            "is_new_arrival": False,
            "is_best_seller": True,
            "is_featured": True,
            "popularity_score": 87,
            "size_guide": BOYS_SIZE_GUIDE,
            "sizes": boys_sizes,
            "colours": ["warm-stone", "deep-navy"],
            "stock_pattern": [12, 10, 8, 4, 2, 11, 7, 6],
            "images": [
                (
                    "/images/cat-boys.jpg",
                    "Boys Heritage Chino Shorts in Warm Stone",
                    "warm-stone",
                    True,
                ),
                ("/images/prod-boys-polo.jpg", "Boys everyday outfit styling", None, False),
            ],
        },
        {
            "product_code": "FSP-MN-SH-105",
            "name": "Sandstone Resort Collar Linen Blend Shirt",
            "slug": "sandstone-resort-collar-linen-blend-shirt",
            "gender_group": "men",
            "cat_slug": "shirts",
            "short_tagline": "55% Linen 45% Cotton · Breathable Drape",
            "description": "Cut with a relaxed open collar and clean straight hem, this linen-cotton blend shirt brings understated warmth to coastal weekends and summer evenings.",
            "fabric_info": "55% Linen, 45% Combed Cotton Slub (155 GSM).",
            "fit_type": "Relaxed Tailored Fit",
            "care_instructions": "Machine wash cold gentle cycle. Hang dry.",
            "base_price": Decimal("2099.00"),
            "discount_price": Decimal("1699.00"),
            "is_new_arrival": True,
            "is_best_seller": False,
            "is_featured": False,
            "popularity_score": 86,
            "size_guide": MEN_SIZE_GUIDE,
            "sizes": men_sizes,
            "colours": ["warm-stone", "ivory-sand"],
            "stock_pattern": [10, 12, 8, 5, 1, 9, 11, 3],
            "images": [
                (
                    "/images/cat-men.jpg",
                    "Sandstone Resort Collar Linen Blend Shirt",
                    "warm-stone",
                    True,
                ),
                ("/images/prod-men-linen-shirt.jpg", "Ivory Sand linen drape view", None, False),
            ],
        },
    ]

    for spec in products_spec:
        existing_p = await session.scalar(select(Product).where(Product.slug == spec["slug"]))
        if existing_p:
            continue

        p = Product(
            product_code=spec["product_code"],
            name=spec["name"],
            slug=spec["slug"],
            category_id=cat_map[spec["cat_slug"]].id,
            gender_group=spec["gender_group"],
            short_tagline=spec["short_tagline"],
            description=spec["description"],
            fabric_info=spec["fabric_info"],
            fit_type=spec["fit_type"],
            care_instructions=spec["care_instructions"],
            size_guide_json=spec["size_guide"],
            base_price=spec["base_price"],
            discount_price=spec["discount_price"],
            is_new_arrival=spec["is_new_arrival"],
            is_best_seller=spec["is_best_seller"],
            is_featured=spec["is_featured"],
            popularity_score=spec["popularity_score"],
            is_active=True,
        )
        session.add(p)
        await session.flush()

        for order_idx, (url, alt, col_slug, is_prim) in enumerate(spec["images"]):
            img = ProductImage(
                product_id=p.id,
                colour_id=colour_map[col_slug].id if col_slug else None,
                image_url=url,
                alt_text=alt,
                display_order=order_idx,
                is_primary=is_prim,
            )
            session.add(img)

        v_idx = 0
        pattern = spec["stock_pattern"]
        for col_slug in spec["colours"]:
            col = colour_map[col_slug]
            for sz_code in spec["sizes"]:
                sz = size_map[sz_code]
                stock = pattern[v_idx % len(pattern)]
                sku = f"{spec['product_code']}-{col_slug[:3].upper()}-{sz_code}"
                variant = ProductVariant(
                    product_id=p.id,
                    size_id=sz.id,
                    colour_id=col.id,
                    sku=sku,
                    is_active=True,
                )
                session.add(variant)
                await session.flush()

                inv = Inventory(
                    variant_id=variant.id,
                    stock_quantity=stock,
                    reserved_quantity=0,
                    low_stock_threshold=settings.low_stock_threshold,
                )
                session.add(inv)
                v_idx += 1

    # 7. Store Settings
    default_settings = {
        "store_info": {
            "brand_name": "FOSPA",
            "whatsapp_number": settings.whatsapp_number,
            "support_email": "care@fospa.in",
            "support_phone": "+91 98765 43210",
            "flat_shipping_fee": settings.flat_shipping_fee,
            "free_shipping_threshold": settings.free_shipping_threshold,
            "announcement_text": f"COMPLIMENTARY DELIVERY ON ORDERS ABOVE ₹{settings.free_shipping_threshold:,}",
        }
    }
    for key, val in default_settings.items():
        st = await session.scalar(select(StoreSetting).where(StoreSetting.key == key))
        if not st:
            session.add(StoreSetting(key=key, value_json=val))

    # 8. Homepage Hero Banner
    banner = await session.scalar(select(HomepageBanner).limit(1))
    if not banner:
        session.add(
            HomepageBanner(
                title="Crafted for Everyday Elegance",
                subtitle="Direct-from-atelier menswear, teens, and boys tailoring built for Indian climates.",
                cta_label="Explore Collection",
                cta_href="/shop",
                desktop_image_url="/images/hero-editorial.jpg",
                mobile_image_url="/images/hero-editorial.jpg",
                placement="hero",
                display_order=1,
                is_active=True,
            )
        )

    await session.commit()
    logger.info("Database seeded successfully.")


async def main() -> None:
    setup_logging()
    async with AsyncSessionFactory() as session:
        await seed_database(session)


if __name__ == "__main__":
    asyncio.run(main())
