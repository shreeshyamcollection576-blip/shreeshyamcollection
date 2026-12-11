import { prisma } from "../config/prisma.js";
import { paiseToRupees } from "../utils/money.js";

export interface ProductQueryFilters {
  category?: string;
  isNew?: boolean;
  isBestseller?: boolean;
  isTrending?: boolean;
  q?: string;
}

export async function listTopCategories() {
  const categories = await prisma.category.findMany({
    where: { isActive: true, parentId: null },
    orderBy: { sortOrder: "asc" },
    include: {
      children: {
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
        select: { id: true, name: true, slug: true },
      },
      _count: {
        select: { products: { where: { isActive: true } } },
      },
    },
  });

  return categories.map((cat) => ({
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    imageUrl: cat.imageUrl,
    productCount: cat._count.products,
    subcategories: cat.children,
  }));
}

const CATEGORY_FALLBACK_IMAGES: Record<string, string[]> = {
  sarees: [
    "/images/hero-royal-drape-2026.jpg",
    "/images/split-heritage.jpg",
    "/images/prod-saree-ivory.jpg",
    "/images/prod-saree-burgundy.jpg",
  ],
  kurtis: [
    "/images/hero-handloom-2026.jpg",
    "/images/split-everyday-clean.jpg",
    "/images/prod-kurti-ivory.jpg",
  ],
  "suit-sets": [
    "/images/split-everyday-clean.jpg",
    "/images/hero-handloom-2026.jpg",
    "/images/prod-kurta-anarkali.jpg",
  ],
  lehengas: [
    "/images/hero-festive-edit-2026.jpg",
    "/images/festive-banner.jpg",
    "/images/cat-lehengas.jpg",
  ],
  "co-ord-sets": [
    "/images/cat-co-ord-sets.jpg",
    "/images/split-everyday-clean.jpg",
  ],
  accessories: [
    "/images/cat-accessories.jpg",
    "/images/hero-festive-edit-2026.jpg",
  ],
};

function resolveSecondaryImages(categorySlug: string, primaryImage: string): string[] {
  const candidates = CATEGORY_FALLBACK_IMAGES[categorySlug] ?? [
    "/images/hero-royal-drape-2026.jpg",
    "/images/split-heritage.jpg",
    "/images/festive-banner.jpg",
  ];
  const extras = candidates.filter((url) => url !== primaryImage);
  if (!extras.includes("/images/split-heritage.jpg") && primaryImage !== "/images/split-heritage.jpg") {
    extras.push("/images/split-heritage.jpg");
  }
  return extras.slice(0, 2);
}

export async function listCatalogProducts(filters: ProductQueryFilters = {}) {
  const q = filters.q?.trim();

  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      ...(filters.category &&
      filters.category !== "all" &&
      filters.category !== "new-in" &&
      filters.category !== "festive-sale"
        ? { category: { slug: filters.category } }
        : {}),
      ...(filters.isNew || filters.category === "new-in" ? { isNew: true } : {}),
      ...(filters.isBestseller ? { isBestseller: true } : {}),
      ...(filters.isTrending ? { isTrending: true } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { fabric: { contains: q, mode: "insensitive" } },
              { description: { contains: q, mode: "insensitive" } },
              { category: { name: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    orderBy: [{ isNew: "desc" }, { isBestseller: "desc" }, { createdAt: "desc" }],
    take: 50,
    include: {
      category: { select: { slug: true, name: true } },
      images: { orderBy: { sortOrder: "asc" } },
      variants: {
        where: { isActive: true },
        include: { inventory: { select: { stockQty: true } } },
      },
      reviews: {
        where: { isApproved: true },
        select: { rating: true },
      },
    },
  });

  return products.map((p) => {
    const price = paiseToRupees(p.basePricePaise);
    const mrp = paiseToRupees(p.mrpPaise);
    const discountPct = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;

    const swatchMap = new Map<string, string>();
    const sizeSet = new Set<string>();
    for (const v of p.variants) {
      if (!swatchMap.has(v.colorName)) {
        swatchMap.set(v.colorName, v.colorHex);
      }
      sizeSet.add(v.size);
    }

    const reviewCount = p.reviews.length;
    const avgRating =
      reviewCount > 0
        ? Number(
            (
              p.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount
            ).toFixed(1)
          )
        : 4.8;

    const badge = p.isBestseller
      ? "BESTSELLER"
      : p.isNew && discountPct < 20
      ? "NEW"
      : discountPct > 0
      ? `${discountPct}% OFF`
      : undefined;

    const primaryImage = p.images[0]?.url ?? "/images/prod-saree-burgundy.jpg";
    const imageUrls = p.images.map((img) => img.url).filter(Boolean);
    const extras = resolveSecondaryImages(p.category.slug, primaryImage);
    const hoverImage = imageUrls[1] ?? extras[0] ?? primaryImage;
    const galleryImages =
      imageUrls.length >= 2
        ? imageUrls
        : Array.from(new Set([primaryImage, ...extras]));

    return {
      id: p.id,
      slug: p.slug,
      name: p.title,
      description: p.description,
      category: p.category.slug,
      categoryName: p.category.name,
      fabric: p.fabric ?? "Heritage Weave",
      price,
      mrp,
      badge,
      isNew: p.isNew,
      isBestseller: p.isBestseller,
      isTrending: p.isTrending,
      image: primaryImage,
      hoverImage,
      galleryImages,
      swatches: Array.from(swatchMap.entries()).map(([name, hex]) => ({
        name,
        hex,
      })),
      sizes: Array.from(sizeSet),
      variants: p.variants.map((v) => ({
        id: v.id,
        sku: v.sku,
        size: v.size,
        colorName: v.colorName,
        colorHex: v.colorHex,
        stockQty: v.inventory?.stockQty ?? 0,
      })),
      rating: avgRating,
      reviewCount,
    };
  });
}

export async function getProductBySlug(slug: string) {
  const p = await prisma.product.findFirst({
    where: { slug, isActive: true },
    include: {
      category: { select: { slug: true, name: true } },
      images: { orderBy: { sortOrder: "asc" } },
      variants: {
        where: { isActive: true },
        include: { inventory: { select: { stockQty: true } } },
      },
      reviews: {
        where: { isApproved: true },
        orderBy: { createdAt: "desc" },
        take: 25,
        include: { user: { select: { name: true } } },
      },
    },
  });

  if (!p) return null;

  const price = paiseToRupees(p.basePricePaise);
  const mrp = paiseToRupees(p.mrpPaise);
  const discountPct = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;

  const swatchMap = new Map<string, string>();
  const sizeSet = new Set<string>();
  for (const v of p.variants) {
    if (!swatchMap.has(v.colorName)) {
      swatchMap.set(v.colorName, v.colorHex);
    }
    sizeSet.add(v.size);
  }

  const reviewCount = p.reviews.length;
  const avgRating =
    reviewCount > 0
      ? Number(
          (
            p.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount
          ).toFixed(1)
        )
      : 4.8;

  const badge = p.isBestseller
    ? "BESTSELLER"
    : p.isNew && discountPct < 20
    ? "NEW"
    : discountPct > 0
    ? `${discountPct}% OFF`
    : undefined;

  const primaryImage = p.images[0]?.url ?? "/images/prod-saree-burgundy.jpg";
  const extras = resolveSecondaryImages(p.category.slug, primaryImage);
  const mappedImages =
    p.images.length >= 2
      ? p.images.map((img) => ({
          id: img.id,
          url: img.url,
          altText: img.altText,
          isPrimary: img.isPrimary,
        }))
      : [
          {
            id: p.images[0]?.id ?? `${p.id}-img-1`,
            url: primaryImage,
            altText: p.images[0]?.altText ?? p.title,
            isPrimary: true,
          },
          ...extras.map((url, idx) => ({
            id: `${p.id}-img-alt-${idx + 1}`,
            url,
            altText: `${p.title} — Alternate View ${idx + 1}`,
            isPrimary: false,
          })),
        ];

  return {
    id: p.id,
    slug: p.slug,
    name: p.title,
    description: p.description,
    careInstructions: p.careInstructions,
    category: p.category.slug,
    categoryName: p.category.name,
    fabric: p.fabric ?? "Heritage Weave",
    price,
    mrp,
    badge,
    isNew: p.isNew,
    isBestseller: p.isBestseller,
    isTrending: p.isTrending,
    image: primaryImage,
    hoverImage: mappedImages[1]?.url ?? extras[0] ?? primaryImage,
    galleryImages: mappedImages.map((img) => img.url),
    images: mappedImages,
    swatches: Array.from(swatchMap.entries()).map(([name, hex]) => ({
      name,
      hex,
    })),
    sizes: Array.from(sizeSet),
    variants: p.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      size: v.size,
      colorName: v.colorName,
      colorHex: v.colorHex,
      stockQty: v.inventory?.stockQty ?? 0,
    })),
    reviews: p.reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      userName: r.user?.name ?? "Verified Buyer",
      createdAt: r.createdAt.toISOString(),
    })),
    rating: avgRating,
    reviewCount,
  };
}

export async function subscribeToNewsletter(email: string, source = "homepage") {
  const normalized = email.trim().toLowerCase();
  return prisma.newsletterSubscriber.upsert({
    where: { email: normalized },
    update: { isSubscribed: true, source },
    create: { email: normalized, isSubscribed: true, source },
  });
}

export async function subscribePhoneToCircle(
  phone: string,
  source = "welcome_popup"
) {
  const digits = phone.replace(/\D/g, "").slice(-10);
  const normalized = `+91${digits}`;
  return prisma.welcomeOfferLead.upsert({
    where: { phone: normalized },
    update: { source },
    create: { phone: normalized, couponCode: "SHYAM10", source },
  });
}
