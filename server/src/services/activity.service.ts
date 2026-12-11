import { ActivityAction } from "../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import { paiseToRupees } from "../utils/money.js";

function mapProductToStorefrontCard(p: {
  id: string;
  slug: string;
  title: string;
  fabric: string | null;
  basePricePaise: number;
  mrpPaise: number;
  isNew: boolean;
  isBestseller: boolean;
  isTrending: boolean;
  category: { slug: string };
  images: Array<{ url: string }>;
  variants: Array<{ size: string; colorName: string; colorHex: string }>;
  reviews: Array<{ rating: number }>;
}) {
  const price = paiseToRupees(p.basePricePaise);
  const mrp = paiseToRupees(p.mrpPaise);
  const swatchMap = new Map<string, string>();
  const sizeSet = new Set<string>();
  for (const v of p.variants) {
    if (!swatchMap.has(v.colorName)) swatchMap.set(v.colorName, v.colorHex);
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

  return {
    id: p.id,
    slug: p.slug,
    name: p.title,
    category: p.category.slug,
    fabric: p.fabric ?? "Artisan Craft",
    price,
    mrp,
    badge: p.isNew ? "NEW" : p.isBestseller ? "BESTSELLER" : undefined,
    isNew: p.isNew,
    isBestseller: p.isBestseller,
    isTrending: p.isTrending,
    image: p.images[0]?.url ?? "/images/prod-saree-burgundy.jpg",
    swatches: Array.from(swatchMap.entries()).map(([name, hex]) => ({
      name,
      hex,
    })),
    sizes: Array.from(sizeSet),
    rating: avgRating,
    reviewCount,
  };
}

export async function recordCustomerActivity(
  userId: string,
  productIdentifier: string,
  action: ActivityAction
) {
  const product = await prisma.product.findFirst({
    where: {
      OR: [{ id: productIdentifier }, { slug: productIdentifier }],
      isActive: true,
    },
    select: { id: true },
  });
  if (!product) return null;

  if (action === ActivityAction.VIEWED) {
    const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000);
    const recent = await prisma.activityLog.findFirst({
      where: {
        userId,
        productId: product.id,
        action: ActivityAction.VIEWED,
        createdAt: { gte: tenMinAgo },
      },
      select: { id: true },
    });
    if (recent) return recent;
  }

  return prisma.activityLog.create({
    data: {
      userId,
      productId: product.id,
      action,
    },
  });
}

export async function getCustomerInsights(userId: string) {
  const logs = await prisma.activityLog.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 40,
    include: {
      product: {
        include: {
          category: { select: { id: true, slug: true } },
          images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }], take: 1 },
          variants: { where: { isActive: true } },
          reviews: { where: { isApproved: true }, select: { rating: true } },
        },
      },
    },
  });

  const seenViewedIds = new Set<string>();
  const recentlyViewed = [];
  const categoryScore = new Map<string, number>();
  const interactedProductIds = new Set<string>();

  for (const log of logs) {
    if (!log.product.isActive) continue;
    interactedProductIds.add(log.productId);

    const weight =
      log.action === ActivityAction.PURCHASED
        ? 4
        : log.action === ActivityAction.ADDED_TO_CART
        ? 3
        : 1;
    const catId = log.product.categoryId;
    categoryScore.set(catId, (categoryScore.get(catId) ?? 0) + weight);

    if (
      log.action === ActivityAction.VIEWED &&
      !seenViewedIds.has(log.productId) &&
      recentlyViewed.length < 6
    ) {
      seenViewedIds.add(log.productId);
      recentlyViewed.push(mapProductToStorefrontCard(log.product));
    }
  }

  const topCategories = Array.from(categoryScore.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([catId]) => catId);

  const recommendedRows = await prisma.product.findMany({
    where: {
      isActive: true,
      ...(topCategories.length > 0 ? { categoryId: { in: topCategories } } : {}),
      ...(interactedProductIds.size > 0
        ? { id: { notIn: Array.from(interactedProductIds) } }
        : {}),
    },
    orderBy: [{ isBestseller: "desc" }, { isTrending: "desc" }],
    take: 4,
    include: {
      category: { select: { slug: true } },
      images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }], take: 1 },
      variants: { where: { isActive: true } },
      reviews: { where: { isApproved: true }, select: { rating: true } },
    },
  });

  // Fallback to trending items if fewer than 4 fresh category matches
  const fallbackRows =
    recommendedRows.length < 4
      ? await prisma.product.findMany({
          where: {
            isActive: true,
            id: {
              notIn: recommendedRows.map((r) => r.id),
            },
          },
          orderBy: [{ isTrending: "desc" }, { isBestseller: "desc" }],
          take: 4 - recommendedRows.length,
          include: {
            category: { select: { slug: true } },
            images: {
              orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
              take: 1,
            },
            variants: { where: { isActive: true } },
            reviews: { where: { isApproved: true }, select: { rating: true } },
          },
        })
      : [];

  return {
    recentlyViewed,
    recommendations: [...recommendedRows, ...fallbackRows].map(
      mapProductToStorefrontCard
    ),
  };
}
