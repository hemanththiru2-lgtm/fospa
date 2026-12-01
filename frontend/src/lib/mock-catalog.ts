import { storeConfig } from "@/lib/config";
import type {
  Category,
  ColourOption,
  EditorialCollection,
  Product,
  ProductVariant,
  SizeGuideRow,
} from "@/types/storefront";

export const COLOURS: Record<string, ColourOption> = {
  ivory: { id: "col-ivory", name: "Ivory Sand", slug: "ivory-sand", hexCode: "#EDE8DC" },
  charcoal: { id: "col-charcoal", name: "Charcoal", slug: "charcoal", hexCode: "#2D2D2B" },
  olive: { id: "col-olive", name: "Olive Moss", slug: "olive-moss", hexCode: "#4C5742" },
  slate: { id: "col-slate", name: "Slate Blue", slug: "slate-blue", hexCode: "#566B7E" },
  sage: { id: "col-sage", name: "Sage Green", slug: "sage-green", hexCode: "#7D8C75" },
  indigo: { id: "col-indigo", name: "Indigo Wash", slug: "indigo-wash", hexCode: "#2A384D" },
  navy: { id: "col-navy", name: "Deep Navy", slug: "deep-navy", hexCode: "#1E283A" },
  stone: { id: "col-stone", name: "Warm Stone", slug: "warm-stone", hexCode: "#D4CBC0" },
};

export const CATEGORIES: Category[] = [
  {
    id: "cat-men",
    name: "Men",
    slug: "men",
    genderGroup: "men",
    description:
      "Breathable European linen shirts, structured cotton overshirts, and tailored everyday chinos crafted for Indian climates.",
    imageUrl: "/images/cat-men.jpg",
    subcategories: [
      { name: "Linen & Oxford Shirts", slug: "shirts" },
      { name: "Chinos & Trousers", slug: "trousers" },
      { name: "Overshirts & Layers", slug: "outerwear" },
    ],
  },
  {
    id: "cat-teens",
    name: "Teens",
    slug: "teens",
    genderGroup: "teens",
    description:
      "Relaxed silhouettes, heavyweight French terry hoodies, and washed utility denim built for everyday movement.",
    imageUrl: "/images/cat-teens.jpg",
    subcategories: [
      { name: "Hoodies & Sweatshirts", slug: "hoodies" },
      { name: "Denim & Jackets", slug: "outerwear" },
      { name: "Shirts & Cargos", slug: "shirts" },
    ],
  },
  {
    id: "cat-boys",
    name: "Boys",
    slug: "boys",
    genderGroup: "boys",
    description:
      "Soft combed-cotton polos, airy poplin shirts, and durable play-ready shorts engineered for comfort.",
    imageUrl: "/images/cat-boys.jpg",
    subcategories: [
      { name: "Cotton Polos", slug: "polos" },
      { name: "Poplin Shirts", slug: "shirts" },
      { name: "Chino Shorts", slug: "shorts" },
    ],
  },
];

export const EDITORIAL_COLLECTIONS: EditorialCollection[] = [
  {
    id: "col-linen-edit",
    eyebrow: "COLLECTION 01",
    title: "The Summer Linen Atelier",
    subtitle: "Pure pre-washed flax woven for airflow, drape, and understated structure.",
    href: "/men?category=shirts",
    imageUrl: "/images/prod-men-linen-shirt.jpg",
  },
  {
    id: "col-teen-utility",
    eyebrow: "COLLECTION 02",
    title: "Youth Utility & Denim",
    subtitle: "Heavyweight cotton jersey and washed twill cut in modern boxy proportions.",
    href: "/teens",
    imageUrl: "/images/prod-teens-denim.jpg",
  },
  {
    id: "col-junior-craft",
    eyebrow: "COLLECTION 03",
    title: "Junior Everyday Tailoring",
    subtitle: "Gentle combed-cotton knits and double-stitched seams made for active days.",
    href: "/boys",
    imageUrl: "/images/prod-boys-polo.jpg",
  },
];

const MEN_SIZE_GUIDE: SizeGuideRow[] = [
  { size: "S", chestInches: "38", shoulderInches: "17.0", lengthInches: "28.0" },
  { size: "M", chestInches: "40", shoulderInches: "17.5", lengthInches: "28.5" },
  { size: "L", chestInches: "42", shoulderInches: "18.2", lengthInches: "29.5" },
  { size: "XL", chestInches: "44", shoulderInches: "19.0", lengthInches: "30.0" },
  { size: "XXL", chestInches: "46", shoulderInches: "19.5", lengthInches: "30.5" },
];

const TEENS_SIZE_GUIDE: SizeGuideRow[] = [
  { size: "XS", chestInches: "34", shoulderInches: "15.5", lengthInches: "25.0" },
  { size: "S", chestInches: "36", shoulderInches: "16.0", lengthInches: "26.0" },
  { size: "M", chestInches: "38", shoulderInches: "16.8", lengthInches: "27.0" },
  { size: "L", chestInches: "40", shoulderInches: "17.5", lengthInches: "27.5" },
  { size: "13-14Y", chestInches: "34", shoulderInches: "15.5", lengthInches: "25.0" },
  { size: "15-16Y", chestInches: "36", shoulderInches: "16.2", lengthInches: "26.2" },
];

const BOYS_SIZE_GUIDE: SizeGuideRow[] = [
  { size: "4-5Y", chestInches: "24", shoulderInches: "11.0", lengthInches: "17.5" },
  { size: "6-7Y", chestInches: "26", shoulderInches: "12.0", lengthInches: "19.0" },
  { size: "8-9Y", chestInches: "28", shoulderInches: "12.8", lengthInches: "20.5" },
  { size: "10-11Y", chestInches: "30", shoulderInches: "13.5", lengthInches: "22.0" },
  { size: "12-13Y", chestInches: "32", shoulderInches: "14.2", lengthInches: "23.5" },
];

function buildVariants(
  productCode: string,
  sizes: string[],
  colours: ColourOption[],
  stockPattern: number[]
): ProductVariant[] {
  const variants: ProductVariant[] = [];
  let idx = 0;
  for (const colour of colours) {
    for (const size of sizes) {
      const stock = stockPattern[idx % stockPattern.length];
      variants.push({
        id: `${productCode}-${colour.slug}-${size}`.toLowerCase(),
        sku: `${productCode}-${colour.slug.slice(0, 3).toUpperCase()}-${size}`,
        size,
        colour,
        stockQuantity: stock,
      });
      idx += 1;
    }
  }
  return variants;
}

export const MOCK_PRODUCTS: Product[] = [
  {
    id: "prod-1",
    productCode: "FSP-MN-SH-101",
    name: "Atelier Pure Linen Mandarin Shirt",
    slug: "atelier-pure-linen-mandarin-shirt",
    genderGroup: "men",
    categorySlug: "shirts",
    categoryName: "Shirts",
    shortTagline: "100% European Flax Linen · Regular Tailored Fit",
    description:
      "Cut from enzyme-washed European flax for effortless breathability, our Mandarin Shirt balances crisp collar structure with a softly curved hem suited for both tucked and untucked wear.",
    fabricInfo: "100% Pure European Flax Linen (145 GSM), bio-washed for low shrinkage and natural lustre.",
    fitType: "Regular Tailored Fit",
    careInstructions: "Gentle cold machine wash with mild detergent. Line dry in shade. Warm steam iron.",
    basePrice: 1899,
    originalPrice: 2499,
    isNewArrival: true,
    isBestSeller: true,
    isFeatured: true,
    popularityScore: 98,
    createdAt: "2026-11-24T10:00:00Z",
    images: [
      {
        id: "img-1a",
        url: "/images/prod-men-linen-shirt.jpg",
        alt: "Atelier Pure Linen Mandarin Shirt in Ivory Sand",
        colourSlug: "ivory-sand",
        isPrimary: true,
      },
      {
        id: "img-1b",
        url: "/images/cat-men.jpg",
        alt: "Atelier Pure Linen Shirt full look",
        colourSlug: "stone",
      },
      {
        id: "img-1c",
        url: "/images/brand-craftsmanship.jpg",
        alt: "Close-up of natural linen weave and horn buttons",
      },
    ],
    availableSizes: storeConfig.sizeScales.men,
    availableColours: [COLOURS.ivory, COLOURS.stone, COLOURS.olive],
    variants: buildVariants(
      "FSP-MN-SH-101",
      storeConfig.sizeScales.men,
      [COLOURS.ivory, COLOURS.stone, COLOURS.olive],
      [14, 9, 12, 3, 0, 8, 11, 6, 4, 2]
    ),
    sizeGuide: MEN_SIZE_GUIDE,
  },
  {
    id: "prod-2",
    productCode: "FSP-MN-TR-102",
    name: "Tailored Stretch Cotton Chinos",
    slug: "tailored-stretch-cotton-chinos",
    genderGroup: "men",
    categorySlug: "trousers",
    categoryName: "Trousers",
    shortTagline: "Combed Cotton Elastane Twill · Tapered Silhouette",
    description:
      "Engineered for all-day desk-to-dinner versatility, these chinos feature a clean flat front, corozo-inspired matte buttons, and 2% comfort stretch recovery.",
    fabricInfo: "98% Combed Compact Cotton, 2% Elastane Twill (260 GSM).",
    fitType: "Slim Tapered Fit",
    careInstructions: "Machine wash cold inside out. Do not tumble dry. Medium iron.",
    basePrice: 1799,
    originalPrice: 2299,
    isNewArrival: false,
    isBestSeller: true,
    isFeatured: true,
    popularityScore: 95,
    createdAt: "2026-11-18T10:00:00Z",
    images: [
      {
        id: "img-2a",
        url: "/images/prod-men-chinos.jpg",
        alt: "Tailored Stretch Cotton Chinos in Charcoal",
        colourSlug: "charcoal",
        isPrimary: true,
      },
      {
        id: "img-2b",
        url: "/images/cat-men.jpg",
        alt: "Tailored Chinos styled with linen shirt",
        colourSlug: "stone",
      },
      {
        id: "img-2c",
        url: "/images/brand-craftsmanship.jpg",
        alt: "Cotton twill weave fabric detail",
      },
    ],
    availableSizes: storeConfig.sizeScales.men,
    availableColours: [COLOURS.charcoal, COLOURS.navy, COLOURS.stone],
    variants: buildVariants(
      "FSP-MN-TR-102",
      storeConfig.sizeScales.men,
      [COLOURS.charcoal, COLOURS.navy, COLOURS.stone],
      [12, 16, 7, 5, 2, 10, 0, 8, 9, 4]
    ),
    sizeGuide: MEN_SIZE_GUIDE,
  },
  {
    id: "prod-3",
    productCode: "FSP-MN-OW-103",
    name: "Structured Twill Utility Overshirt",
    slug: "structured-twill-utility-overshirt",
    genderGroup: "men",
    categorySlug: "outerwear",
    categoryName: "Outerwear",
    shortTagline: "Heavyweight Brushed Twill · Double Chest Pockets",
    description:
      "Designed as an effortless transitional layer between a shirt and light jacket. Built with twin mitred chest pockets, felled seams, and matte tonal buttons.",
    fabricInfo: "100% Heavyweight Peached Cotton Twill (290 GSM).",
    fitType: "Relaxed Layering Fit",
    careInstructions: "Cold gentle wash. Reshape while damp and dry flat.",
    basePrice: 2499,
    originalPrice: 2999,
    isNewArrival: true,
    isBestSeller: false,
    isFeatured: true,
    popularityScore: 89,
    createdAt: "2026-11-26T10:00:00Z",
    images: [
      {
        id: "img-3a",
        url: "/images/prod-men-overshirt.jpg",
        alt: "Structured Twill Utility Overshirt in Olive Moss",
        colourSlug: "olive-moss",
        isPrimary: true,
      },
      {
        id: "img-3b",
        url: "/images/brand-craftsmanship.jpg",
        alt: "Heavyweight cotton twill texture",
      },
    ],
    availableSizes: storeConfig.sizeScales.men,
    availableColours: [COLOURS.olive, COLOURS.charcoal],
    variants: buildVariants(
      "FSP-MN-OW-103",
      storeConfig.sizeScales.men,
      [COLOURS.olive, COLOURS.charcoal],
      [8, 10, 6, 2, 0, 7, 9, 4]
    ),
    sizeGuide: MEN_SIZE_GUIDE,
  },
  {
    id: "prod-4",
    productCode: "FSP-MN-SH-104",
    name: "Brushed Oxford Button-Down Shirt",
    slug: "brushed-oxford-button-down-shirt",
    genderGroup: "men",
    categorySlug: "shirts",
    categoryName: "Shirts",
    shortTagline: "Long-Staple Yarn-Dyed Oxford · Box Pleat Back",
    description:
      "A wardrobe cornerstone woven from two-ply long-staple cotton oxford yarns and lightly brushed for immediate broken-in softness from day one.",
    fabricInfo: "100% Long-Staple Yarn-Dyed Cotton Oxford (165 GSM).",
    fitType: "Tailored Modern Fit",
    careInstructions: "Machine wash cold. Tumble dry low. Warm iron if desired.",
    basePrice: 1599,
    originalPrice: null,
    isNewArrival: false,
    isBestSeller: true,
    isFeatured: false,
    popularityScore: 91,
    createdAt: "2026-11-12T10:00:00Z",
    images: [
      {
        id: "img-4a",
        url: "/images/prod-men-oxford-shirt.jpg",
        alt: "Brushed Oxford Button-Down Shirt in Slate Blue",
        colourSlug: "slate-blue",
        isPrimary: true,
      },
      {
        id: "img-4b",
        url: "/images/brand-craftsmanship.jpg",
        alt: "Oxford cotton weave detail",
      },
    ],
    availableSizes: storeConfig.sizeScales.men,
    availableColours: [COLOURS.slate, COLOURS.ivory, COLOURS.navy],
    variants: buildVariants(
      "FSP-MN-SH-104",
      storeConfig.sizeScales.men,
      [COLOURS.slate, COLOURS.ivory, COLOURS.navy],
      [11, 14, 9, 5, 3, 12, 8, 6, 0, 7]
    ),
    sizeGuide: MEN_SIZE_GUIDE,
  },
  {
    id: "prod-5",
    productCode: "FSP-TN-HD-201",
    name: "Heavyweight Boxy French Terry Hoodie",
    slug: "heavyweight-boxy-french-terry-hoodie",
    genderGroup: "teens",
    categorySlug: "hoodies",
    categoryName: "Hoodies",
    shortTagline: "380 GSM Combed French Terry · Drop-Shoulder Cut",
    description:
      "Built for teen layering with a structured double-lined hood, clean kangaroo pocket, and breathable unbrushed loopback cotton interior.",
    fabricInfo: "100% Combed Ring-Spun French Terry Cotton (380 GSM).",
    fitType: "Boxy Relaxed Fit",
    careInstructions: "Wash cold with similar colours. Dry flat to preserve shoulder structure.",
    basePrice: 1699,
    originalPrice: 1999,
    isNewArrival: true,
    isBestSeller: true,
    isFeatured: true,
    popularityScore: 94,
    createdAt: "2026-11-25T10:00:00Z",
    images: [
      {
        id: "img-5a",
        url: "/images/prod-teens-hoodie.jpg",
        alt: "Heavyweight Boxy French Terry Hoodie in Sage Green",
        colourSlug: "sage-green",
        isPrimary: true,
      },
      {
        id: "img-5b",
        url: "/images/cat-teens.jpg",
        alt: "Teens utility outfit look",
      },
    ],
    availableSizes: storeConfig.sizeScales.teens,
    availableColours: [COLOURS.sage, COLOURS.charcoal, COLOURS.stone],
    variants: buildVariants(
      "FSP-TN-HD-201",
      storeConfig.sizeScales.teens,
      [COLOURS.sage, COLOURS.charcoal, COLOURS.stone],
      [10, 12, 8, 4, 9, 3, 0, 11, 6, 5]
    ),
    sizeGuide: TEENS_SIZE_GUIDE,
  },
  {
    id: "prod-6",
    productCode: "FSP-TN-OW-202",
    name: "Indigo Washed Utility Denim Jacket",
    slug: "indigo-washed-utility-denim-jacket",
    genderGroup: "teens",
    categorySlug: "outerwear",
    categoryName: "Outerwear",
    shortTagline: "12 oz Enzyme-Washed Denim · Contrast Twin Stitching",
    description:
      "A modernised trucker silhouette with deep side-entry welt pockets, antique matte metal hardware, and softened 12 oz cotton denim.",
    fabricInfo: "100% Cotton 12 oz Ring-Spun Denim, enzyme stone-washed.",
    fitType: "Regular Street Fit",
    careInstructions: "Spot clean or wash separately in cold water. Hang dry.",
    basePrice: 2299,
    originalPrice: 2799,
    isNewArrival: true,
    isBestSeller: false,
    isFeatured: true,
    popularityScore: 88,
    createdAt: "2026-11-22T10:00:00Z",
    images: [
      {
        id: "img-6a",
        url: "/images/prod-teens-denim.jpg",
        alt: "Indigo Washed Utility Denim Jacket",
        colourSlug: "indigo-wash",
        isPrimary: true,
      },
      {
        id: "img-6b",
        url: "/images/cat-teens.jpg",
        alt: "Teen outerwear street styling",
      },
    ],
    availableSizes: storeConfig.sizeScales.teens,
    availableColours: [COLOURS.indigo, COLOURS.charcoal],
    variants: buildVariants(
      "FSP-TN-OW-202",
      storeConfig.sizeScales.teens,
      [COLOURS.indigo, COLOURS.charcoal],
      [7, 9, 11, 4, 2, 0, 8, 6]
    ),
    sizeGuide: TEENS_SIZE_GUIDE,
  },
  {
    id: "prod-7",
    productCode: "FSP-TN-SH-203",
    name: "Teens Relaxed Olive Field Overshirt",
    slug: "teens-relaxed-olive-field-overshirt",
    genderGroup: "teens",
    categorySlug: "shirts",
    categoryName: "Shirts",
    shortTagline: "Garment-Dyed Cotton Canvas · Easy Everyday Layer",
    description:
      "Garment-dyed for subtle depth of colour, this relaxed overshirt layers effortlessly over graphic or plain tees throughout the year.",
    fabricInfo: "100% Combed Cotton Canvas (240 GSM).",
    fitType: "Relaxed Fit",
    careInstructions: "Machine wash cold. Warm iron.",
    basePrice: 1499,
    originalPrice: null,
    isNewArrival: false,
    isBestSeller: true,
    isFeatured: false,
    popularityScore: 84,
    createdAt: "2026-11-15T10:00:00Z",
    images: [
      {
        id: "img-7a",
        url: "/images/cat-teens.jpg",
        alt: "Teens Relaxed Olive Field Overshirt",
        colourSlug: "olive-moss",
        isPrimary: true,
      },
      {
        id: "img-7b",
        url: "/images/prod-men-overshirt.jpg",
        alt: "Olive cotton twill fabric texture",
      },
    ],
    availableSizes: storeConfig.sizeScales.teens,
    availableColours: [COLOURS.olive, COLOURS.slate],
    variants: buildVariants(
      "FSP-TN-SH-203",
      storeConfig.sizeScales.teens,
      [COLOURS.olive, COLOURS.slate],
      [9, 11, 13, 5, 3, 8, 7, 4]
    ),
    sizeGuide: TEENS_SIZE_GUIDE,
  },
  {
    id: "prod-8",
    productCode: "FSP-BY-PL-301",
    name: "Junior Tipped Pique Cotton Polo",
    slug: "junior-tipped-pique-cotton-polo",
    genderGroup: "boys",
    categorySlug: "polos",
    categoryName: "Polos",
    shortTagline: "220 GSM Breathable Pique · Soft Ribbed Collar",
    description:
      "Knitted from soft breathable honeycomb pique with crisp contrast tipping along the collar and cuffs, reinforced at the side vents for active play.",
    fabricInfo: "100% Super-Combed Cotton Pique (220 GSM), pre-shrunk.",
    fitType: "Classic Comfort Fit",
    careInstructions: "Machine wash cold gentle cycle. Do not bleach.",
    basePrice: 899,
    originalPrice: 1199,
    isNewArrival: true,
    isBestSeller: true,
    isFeatured: true,
    popularityScore: 93,
    createdAt: "2026-11-27T10:00:00Z",
    images: [
      {
        id: "img-8a",
        url: "/images/prod-boys-polo.jpg",
        alt: "Junior Tipped Pique Cotton Polo in Deep Navy",
        colourSlug: "deep-navy",
        isPrimary: true,
      },
      {
        id: "img-8b",
        url: "/images/cat-boys.jpg",
        alt: "Boys Polo paired with chino shorts",
      },
    ],
    availableSizes: storeConfig.sizeScales.boys,
    availableColours: [COLOURS.navy, COLOURS.ivory, COLOURS.sage],
    variants: buildVariants(
      "FSP-BY-PL-301",
      storeConfig.sizeScales.boys,
      [COLOURS.navy, COLOURS.ivory, COLOURS.sage],
      [15, 18, 12, 6, 3, 10, 0, 9, 14, 5]
    ),
    sizeGuide: BOYS_SIZE_GUIDE,
  },
  {
    id: "prod-9",
    productCode: "FSP-BY-ST-302",
    name: "Boys Heritage Chino Shorts & Polo Set",
    slug: "boys-heritage-chino-shorts-polo-set",
    genderGroup: "boys",
    categorySlug: "shorts",
    categoryName: "Shorts",
    shortTagline: "Adjustable Inner Waistband · Soft Brushed Twill",
    description:
      "Tailored knee-length chino shorts crafted with a concealed adjustable elastic waistband and soft cotton pocket bags for all-day comfort.",
    fabricInfo: "100% Brushed Cotton Twill (230 GSM).",
    fitType: "Easy Everyday Fit",
    careInstructions: "Machine wash cold. Tumble dry low.",
    basePrice: 999,
    originalPrice: 1299,
    isNewArrival: false,
    isBestSeller: true,
    isFeatured: true,
    popularityScore: 87,
    createdAt: "2026-11-19T10:00:00Z",
    images: [
      {
        id: "img-9a",
        url: "/images/cat-boys.jpg",
        alt: "Boys Heritage Chino Shorts in Warm Stone",
        colourSlug: "warm-stone",
        isPrimary: true,
      },
      {
        id: "img-9b",
        url: "/images/prod-boys-polo.jpg",
        alt: "Boys everyday outfit styling",
      },
    ],
    availableSizes: storeConfig.sizeScales.boys,
    availableColours: [COLOURS.stone, COLOURS.navy],
    variants: buildVariants(
      "FSP-BY-ST-302",
      storeConfig.sizeScales.boys,
      [COLOURS.stone, COLOURS.navy],
      [12, 10, 8, 4, 2, 11, 7, 6]
    ),
    sizeGuide: BOYS_SIZE_GUIDE,
  },
  {
    id: "prod-10",
    productCode: "FSP-MN-SH-105",
    name: "Sandstone Resort Collar Linen Blend Shirt",
    slug: "sandstone-resort-collar-linen-blend-shirt",
    genderGroup: "men",
    categorySlug: "shirts",
    categoryName: "Shirts",
    shortTagline: "55% Linen 45% Cotton · Breathable Drape",
    description:
      "Cut with a relaxed open collar and clean straight hem, this linen-cotton blend shirt brings understated warmth to coastal weekends and summer evenings.",
    fabricInfo: "55% Linen, 45% Combed Cotton Slub (155 GSM).",
    fitType: "Relaxed Tailored Fit",
    careInstructions: "Machine wash cold gentle cycle. Hang dry.",
    basePrice: 1699,
    originalPrice: 2099,
    isNewArrival: true,
    isBestSeller: false,
    isFeatured: false,
    popularityScore: 86,
    createdAt: "2026-11-28T10:00:00Z",
    images: [
      {
        id: "img-10a",
        url: "/images/cat-men.jpg",
        alt: "Sandstone Resort Collar Linen Blend Shirt",
        colourSlug: "warm-stone",
        isPrimary: true,
      },
      {
        id: "img-10b",
        url: "/images/prod-men-linen-shirt.jpg",
        alt: "Ivory Sand linen drape view",
      },
    ],
    availableSizes: storeConfig.sizeScales.men,
    availableColours: [COLOURS.stone, COLOURS.ivory],
    variants: buildVariants(
      "FSP-MN-SH-105",
      storeConfig.sizeScales.men,
      [COLOURS.stone, COLOURS.ivory],
      [10, 12, 8, 5, 1, 9, 11, 3]
    ),
    sizeGuide: MEN_SIZE_GUIDE,
  },
];
