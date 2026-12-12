import {
  BannerSlot,
  DiscountType,
  OrderStatus,
  UserRole,
} from "../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import { rupeesToPaise, paiseToRupees } from "../utils/money.js";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function recordAudit(
  adminEmail: string,
  action: string,
  entity: string,
  entityId: string | null,
  summary: string
) {
  await prisma.adminAuditLog.create({
    data: { adminEmail, action, entity, entityId, summary },
  });
}

export async function getAdminOverview() {
  const [
    productsCount,
    activeProductsCount,
    categoriesCount,
    customersCount,
    ordersCount,
    pendingOrdersCount,
    subscribersCount,
    activeCouponsCount,
    activeBannersCount,
    revenueAgg,
    variantsWithInv,
    recentLogs,
  ] = await Promise.all([
    prisma.product.count(),
    prisma.product.count({ where: { isActive: true } }),
    prisma.category.count({ where: { isActive: true } }),
    prisma.user.count({ where: { role: UserRole.CUSTOMER } }),
    prisma.order.count(),
    prisma.order.count({
      where: { status: { in: [OrderStatus.PENDING, OrderStatus.CONFIRMED, OrderStatus.PACKED] } },
    }),
    prisma.newsletterSubscriber.count({ where: { isSubscribed: true } }),
    prisma.coupon.count({ where: { isActive: true } }),
    prisma.banner.count({ where: { isActive: true } }),
    prisma.order.aggregate({
      where: { status: { notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED] } },
      _sum: { totalPaise: true },
    }),
    prisma.productVariant.findMany({
      where: { isActive: true },
      include: {
        product: { select: { id: true, title: true, slug: true } },
        inventory: true,
      },
    }),
    prisma.adminAuditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 12,
    }),
  ]);

  const lowStockItems = variantsWithInv
    .filter((v) => {
      const qty = v.inventory?.stockQty ?? 0;
      const threshold = v.inventory?.lowStockThreshold ?? 5;
      return qty <= threshold;
    })
    .slice(0, 10)
    .map((v) => ({
      variantId: v.id,
      productId: v.product.id,
      productTitle: v.product.title,
      sku: v.sku,
      size: v.size,
      colorName: v.colorName,
      stockQty: v.inventory?.stockQty ?? 0,
      lowStockThreshold: v.inventory?.lowStockThreshold ?? 5,
    }));

  return {
    kpis: {
      productsCount,
      activeProductsCount,
      categoriesCount,
      lowStockCount: lowStockItems.length,
      customersCount,
      ordersCount,
      pendingOrdersCount,
      subscribersCount,
      activeCouponsCount,
      activeBannersCount,
      revenuePaise: revenueAgg._sum.totalPaise ?? 0,
    },
    lowStockItems,
    recentLogs,
  };
}

// ---------------------------------------------------------------------------
// Products & Variants
// ---------------------------------------------------------------------------

export async function listAdminProducts() {
  const rows = await prisma.product.findMany({
    orderBy: [{ createdAt: "desc" }],
    take: 50,
    include: {
      category: { select: { id: true, name: true, slug: true } },
      images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
      variants: {
        orderBy: [{ size: "asc" }, { colorName: "asc" }],
        include: { inventory: true },
      },
      _count: { select: { reviews: true } },
    },
  });

  return rows.map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    description: p.description,
    fabric: p.fabric,
    careInstructions: p.careInstructions,
    categoryId: p.categoryId,
    category: p.category,
    priceRupees: paiseToRupees(p.basePricePaise),
    mrpRupees: paiseToRupees(p.mrpPaise),
    isNew: p.isNew,
    isBestseller: p.isBestseller,
    isTrending: p.isTrending,
    isFeatured: p.isFeatured,
    isActive: p.isActive,
    imageUrl: p.images[0]?.url ?? "/images/prod-saree-burgundy.jpg",
    secondaryImageUrl: p.images[1]?.url ?? "",
    images: p.images,
    variants: p.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      size: v.size,
      colorName: v.colorName,
      colorHex: v.colorHex,
      isActive: v.isActive,
      stockQty: v.inventory?.stockQty ?? 0,
      lowStockThreshold: v.inventory?.lowStockThreshold ?? 5,
    })),
    totalStock: p.variants.reduce((acc, v) => acc + (v.inventory?.stockQty ?? 0), 0),
    reviewCount: p._count.reviews,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  }));
}

export interface AdminProductInput {
  title: string;
  slug?: string;
  description: string;
  fabric?: string | null;
  careInstructions?: string | null;
  categoryId: string;
  priceRupees: number;
  mrpRupees: number;
  imageUrl: string;
  secondaryImageUrl?: string;
  isNew?: boolean;
  isBestseller?: boolean;
  isTrending?: boolean;
  isFeatured?: boolean;
  isActive?: boolean;
  variants?: Array<{
    id?: string;
    sku?: string;
    size: string;
    colorName: string;
    colorHex: string;
    stockQty: number;
  }>;
}

export async function createAdminProduct(
  adminEmail: string,
  input: AdminProductInput
) {
  const baseSlug = slugify(input.slug?.trim() || input.title);
  const existing = await prisma.product.findUnique({ where: { slug: baseSlug } });
  const finalSlug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

  const variantsToCreate =
    input.variants && input.variants.length > 0
      ? input.variants
      : [
          {
            size: "Free Size",
            colorName: "Royal Burgundy",
            colorHex: "#641E32",
            stockQty: 15,
          },
        ];

  const created = await prisma.product.create({
    data: {
      title: input.title.trim(),
      slug: finalSlug,
      description: input.description.trim(),
      fabric: input.fabric?.trim() || null,
      careInstructions: input.careInstructions?.trim() || null,
      categoryId: input.categoryId,
      basePricePaise: rupeesToPaise(Number(input.priceRupees)),
      mrpPaise: rupeesToPaise(Number(input.mrpRupees)),
      isNew: Boolean(input.isNew),
      isBestseller: Boolean(input.isBestseller),
      isTrending: Boolean(input.isTrending),
      isFeatured: Boolean(input.isFeatured),
      isActive: input.isActive ?? true,
      images: {
        create: [
          {
            url: input.imageUrl.trim(),
            altText: input.title.trim(),
            sortOrder: 0,
            isPrimary: true,
          },
          ...(input.secondaryImageUrl?.trim()
            ? [
                {
                  url: input.secondaryImageUrl.trim(),
                  altText: `${input.title.trim()} — Alternate View`,
                  sortOrder: 1,
                  isPrimary: false,
                },
              ]
            : []),
        ],
      },
      variants: {
        create: variantsToCreate.map((v, idx) => ({
          sku:
            v.sku?.trim() ||
            `SSC-${finalSlug.slice(0, 6).toUpperCase()}-${idx + 1}-${Date.now()
              .toString()
              .slice(-3)}`,
          size: v.size.trim(),
          colorName: v.colorName.trim(),
          colorHex: v.colorHex.trim() || "#641E32",
          inventory: {
            create: {
              stockQty: Math.max(0, Math.round(Number(v.stockQty) || 0)),
              lowStockThreshold: 5,
            },
          },
        })),
      },
    },
  });

  await recordAudit(
    adminEmail,
    "CREATE",
    "Product",
    created.id,
    `Created product "${created.title}" (${finalSlug})`
  );
  return created;
}

export async function updateAdminProduct(
  adminEmail: string,
  id: string,
  input: Partial<AdminProductInput>
) {
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) throw new Error("Product not found.");

  const nextSlug =
    input.slug && input.slug.trim() !== existing.slug
      ? slugify(input.slug)
      : existing.slug;

  const updated = await prisma.product.update({
    where: { id },
    data: {
      ...(input.title !== undefined ? { title: input.title.trim() } : {}),
      slug: nextSlug,
      ...(input.description !== undefined
        ? { description: input.description.trim() }
        : {}),
      ...(input.fabric !== undefined ? { fabric: input.fabric?.trim() || null } : {}),
      ...(input.careInstructions !== undefined
        ? { careInstructions: input.careInstructions?.trim() || null }
        : {}),
      ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
      ...(input.priceRupees !== undefined
        ? { basePricePaise: rupeesToPaise(Number(input.priceRupees)) }
        : {}),
      ...(input.mrpRupees !== undefined
        ? { mrpPaise: rupeesToPaise(Number(input.mrpRupees)) }
        : {}),
      ...(input.isNew !== undefined ? { isNew: Boolean(input.isNew) } : {}),
      ...(input.isBestseller !== undefined
        ? { isBestseller: Boolean(input.isBestseller) }
        : {}),
      ...(input.isTrending !== undefined
        ? { isTrending: Boolean(input.isTrending) }
        : {}),
      ...(input.isFeatured !== undefined
        ? { isFeatured: Boolean(input.isFeatured) }
        : {}),
      ...(input.isActive !== undefined ? { isActive: Boolean(input.isActive) } : {}),
    },
  });

  if (input.imageUrl?.trim()) {
    const primaryImg = await prisma.productImage.findFirst({
      where: { productId: id, isPrimary: true },
    });
    if (primaryImg) {
      await prisma.productImage.update({
        where: { id: primaryImg.id },
        data: { url: input.imageUrl.trim(), altText: updated.title },
      });
    } else {
      await prisma.productImage.create({
        data: {
          productId: id,
          url: input.imageUrl.trim(),
          altText: updated.title,
          sortOrder: 0,
          isPrimary: true,
        },
      });
    }
  }

  if (input.secondaryImageUrl !== undefined) {
    const secondaryImg = await prisma.productImage.findFirst({
      where: { productId: id, isPrimary: false },
      orderBy: { sortOrder: "asc" },
    });
    const trimmedSecondary = input.secondaryImageUrl.trim();
    if (trimmedSecondary) {
      if (secondaryImg) {
        await prisma.productImage.update({
          where: { id: secondaryImg.id },
          data: {
            url: trimmedSecondary,
            altText: `${updated.title} — Alternate View`,
          },
        });
      } else {
        await prisma.productImage.create({
          data: {
            productId: id,
            url: trimmedSecondary,
            altText: `${updated.title} — Alternate View`,
            sortOrder: 1,
            isPrimary: false,
          },
        });
      }
    } else if (secondaryImg) {
      await prisma.productImage.delete({ where: { id: secondaryImg.id } });
    }
  }

  if (Array.isArray(input.variants)) {
    for (const v of input.variants) {
      if (v.id) {
        await prisma.productVariant.update({
          where: { id: v.id },
          data: {
            size: v.size.trim(),
            colorName: v.colorName.trim(),
            colorHex: v.colorHex.trim() || "#641E32",
            ...(v.sku?.trim() ? { sku: v.sku.trim() } : {}),
          },
        });
        await prisma.inventory.upsert({
          where: { variantId: v.id },
          update: { stockQty: Math.max(0, Math.round(Number(v.stockQty) || 0)) },
          create: {
            variantId: v.id,
            stockQty: Math.max(0, Math.round(Number(v.stockQty) || 0)),
            lowStockThreshold: 5,
          },
        });
      } else {
        await prisma.productVariant.create({
          data: {
            productId: id,
            sku:
              v.sku?.trim() ||
              `SSC-${nextSlug.slice(0, 6).toUpperCase()}-${Date.now()
                .toString()
                .slice(-4)}`,
            size: v.size.trim(),
            colorName: v.colorName.trim(),
            colorHex: v.colorHex.trim() || "#641E32",
            inventory: {
              create: {
                stockQty: Math.max(0, Math.round(Number(v.stockQty) || 0)),
                lowStockThreshold: 5,
              },
            },
          },
        });
      }
    }
  }

  await recordAudit(
    adminEmail,
    "UPDATE",
    "Product",
    updated.id,
    `Updated product "${updated.title}"`
  );
  return updated;
}

export async function deleteAdminProduct(adminEmail: string, id: string) {
  const existing = await prisma.product.findUnique({
    where: { id },
    include: {
      variants: { include: { _count: { select: { orderItems: true } } } },
    },
  });
  if (!existing) throw new Error("Product not found.");

  const hasOrders = existing.variants.some((v) => v._count.orderItems > 0);
  if (hasOrders) {
    await prisma.product.update({ where: { id }, data: { isActive: false } });
    await recordAudit(
      adminEmail,
      "ARCHIVE",
      "Product",
      id,
      `Archived product "${existing.title}" because it has order history`
    );
    return { archived: true };
  }

  await prisma.product.delete({ where: { id } });
  await recordAudit(
    adminEmail,
    "DELETE",
    "Product",
    id,
    `Deleted product "${existing.title}"`
  );
  return { deleted: true };
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

export async function listAdminCategories() {
  return prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      parent: { select: { id: true, name: true } },
      _count: { select: { products: true, children: true } },
    },
  });
}

export async function createAdminCategory(
  adminEmail: string,
  input: {
    name: string;
    slug?: string;
    description?: string | null;
    imageUrl?: string | null;
    parentId?: string | null;
    sortOrder?: number;
    isActive?: boolean;
  }
) {
  const finalSlug = slugify(input.slug?.trim() || input.name);
  const created = await prisma.category.create({
    data: {
      name: input.name.trim(),
      slug: finalSlug,
      description: input.description?.trim() || null,
      imageUrl: input.imageUrl?.trim() || null,
      parentId: input.parentId || null,
      sortOrder: Number(input.sortOrder ?? 0),
      isActive: input.isActive ?? true,
    },
  });
  await recordAudit(
    adminEmail,
    "CREATE",
    "Category",
    created.id,
    `Created category "${created.name}"`
  );
  return created;
}

export async function updateAdminCategory(
  adminEmail: string,
  id: string,
  input: {
    name?: string;
    slug?: string;
    description?: string | null;
    imageUrl?: string | null;
    parentId?: string | null;
    sortOrder?: number;
    isActive?: boolean;
  }
) {
  const updated = await prisma.category.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.slug !== undefined ? { slug: slugify(input.slug) } : {}),
      ...(input.description !== undefined
        ? { description: input.description?.trim() || null }
        : {}),
      ...(input.imageUrl !== undefined
        ? { imageUrl: input.imageUrl?.trim() || null }
        : {}),
      ...(input.parentId !== undefined ? { parentId: input.parentId || null } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: Number(input.sortOrder) } : {}),
      ...(input.isActive !== undefined ? { isActive: Boolean(input.isActive) } : {}),
    },
  });
  await recordAudit(
    adminEmail,
    "UPDATE",
    "Category",
    updated.id,
    `Updated category "${updated.name}"`
  );
  return updated;
}

export async function deleteAdminCategory(adminEmail: string, id: string) {
  const cat = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { products: true } } },
  });
  if (!cat) throw new Error("Category not found.");
  if (cat._count.products > 0) {
    throw new Error(
      `Cannot delete "${cat.name}" while ${cat._count.products} products belong to it.`
    );
  }
  await prisma.category.delete({ where: { id } });
  await recordAudit(
    adminEmail,
    "DELETE",
    "Category",
    id,
    `Deleted category "${cat.name}"`
  );
  return { deleted: true };
}

// ---------------------------------------------------------------------------
// Storefront 360 CMS: SiteSettings, Announcements, Navigation, Banners, Sections, Footer
// ---------------------------------------------------------------------------

export async function getAdminSiteSettings() {
  return prisma.siteSettings.findUnique({ where: { id: "default" } });
}

export async function updateAdminSiteSettings(
  adminEmail: string,
  input: {
    brandName?: string;
    brandSubname?: string;
    tagline?: string;
    footerBio?: string;
    primaryColor?: string;
    accentColor?: string;
    backgroundColor?: string;
    supportPhone?: string;
    supportEmail?: string;
    storeAddress?: string;
    instagramHandle?: string;
    freeShippingPaise?: number;
    codEnabled?: boolean;
    newsletterHeadline?: string;
    newsletterSubcopy?: string;
    copyrightText?: string;
  }
) {
  const updated = await prisma.siteSettings.upsert({
    where: { id: "default" },
    update: {
      ...(input.brandName !== undefined ? { brandName: input.brandName.trim() } : {}),
      ...(input.brandSubname !== undefined
        ? { brandSubname: input.brandSubname.trim() }
        : {}),
      ...(input.tagline !== undefined ? { tagline: input.tagline.trim() } : {}),
      ...(input.footerBio !== undefined ? { footerBio: input.footerBio.trim() } : {}),
      ...(input.primaryColor !== undefined
        ? { primaryColor: input.primaryColor.trim() }
        : {}),
      ...(input.accentColor !== undefined ? { accentColor: input.accentColor.trim() } : {}),
      ...(input.backgroundColor !== undefined
        ? { backgroundColor: input.backgroundColor.trim() }
        : {}),
      ...(input.supportPhone !== undefined
        ? { supportPhone: input.supportPhone.trim() }
        : {}),
      ...(input.supportEmail !== undefined
        ? { supportEmail: input.supportEmail.trim() }
        : {}),
      ...(input.storeAddress !== undefined
        ? { storeAddress: input.storeAddress.trim() }
        : {}),
      ...(input.instagramHandle !== undefined
        ? { instagramHandle: input.instagramHandle.trim() }
        : {}),
      ...(input.freeShippingPaise !== undefined
        ? { freeShippingPaise: Math.max(0, Math.round(Number(input.freeShippingPaise))) }
        : {}),
      ...(input.codEnabled !== undefined ? { codEnabled: Boolean(input.codEnabled) } : {}),
      ...(input.newsletterHeadline !== undefined
        ? { newsletterHeadline: input.newsletterHeadline.trim() }
        : {}),
      ...(input.newsletterSubcopy !== undefined
        ? { newsletterSubcopy: input.newsletterSubcopy.trim() }
        : {}),
      ...(input.copyrightText !== undefined
        ? { copyrightText: input.copyrightText.trim() }
        : {}),
    },
    create: {
      id: "default",
      brandName: input.brandName ?? "SHREE SHYAM",
      brandSubname: input.brandSubname ?? "COLLECTION",
      tagline: input.tagline ?? "Heritage Weaves. Eternal Grace.",
      footerBio:
        input.footerBio ??
        "Heritage Weaves. Eternal Grace. Destination for ladies ethnic fashion.",
      newsletterSubcopy:
        input.newsletterSubcopy ??
        "Join our boutique insider list for early access and private bridal previews.",
    },
  });

  await recordAudit(
    adminEmail,
    "UPDATE",
    "SiteSettings",
    "default",
    "Updated storefront global settings & branding"
  );
  return updated;
}

export async function listAdminAnnouncements() {
  return prisma.announcement.findMany({ orderBy: { sortOrder: "asc" } });
}

export async function createAdminAnnouncement(
  adminEmail: string,
  input: { text: string; linkUrl?: string | null; sortOrder?: number; isActive?: boolean }
) {
  const created = await prisma.announcement.create({
    data: {
      text: input.text.trim(),
      linkUrl: input.linkUrl?.trim() || null,
      sortOrder: Number(input.sortOrder ?? 0),
      isActive: input.isActive ?? true,
    },
  });
  await recordAudit(
    adminEmail,
    "CREATE",
    "Announcement",
    created.id,
    `Added announcement: "${created.text}"`
  );
  return created;
}

export async function updateAdminAnnouncement(
  adminEmail: string,
  id: string,
  input: { text?: string; linkUrl?: string | null; sortOrder?: number; isActive?: boolean }
) {
  const updated = await prisma.announcement.update({
    where: { id },
    data: {
      ...(input.text !== undefined ? { text: input.text.trim() } : {}),
      ...(input.linkUrl !== undefined ? { linkUrl: input.linkUrl?.trim() || null } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: Number(input.sortOrder) } : {}),
      ...(input.isActive !== undefined ? { isActive: Boolean(input.isActive) } : {}),
    },
  });
  await recordAudit(
    adminEmail,
    "UPDATE",
    "Announcement",
    updated.id,
    `Updated announcement: "${updated.text}"`
  );
  return updated;
}

export async function deleteAdminAnnouncement(adminEmail: string, id: string) {
  const existing = await prisma.announcement.findUnique({ where: { id } });
  if (!existing) throw new Error("Announcement not found.");
  await prisma.announcement.delete({ where: { id } });
  await recordAudit(
    adminEmail,
    "DELETE",
    "Announcement",
    id,
    `Deleted announcement: "${existing.text}"`
  );
  return { deleted: true };
}

export async function listAdminNavigation() {
  return prisma.navigationItem.findMany({ orderBy: { sortOrder: "asc" } });
}

export async function createAdminNavigation(
  adminEmail: string,
  input: {
    label: string;
    slug?: string;
    href: string;
    isHighlighted?: boolean;
    sortOrder?: number;
    isVisible?: boolean;
  }
) {
  const created = await prisma.navigationItem.create({
    data: {
      label: input.label.trim().toUpperCase(),
      slug: slugify(input.slug?.trim() || input.label),
      href: input.href.trim(),
      isHighlighted: Boolean(input.isHighlighted),
      sortOrder: Number(input.sortOrder ?? 0),
      isVisible: input.isVisible ?? true,
    },
  });
  await recordAudit(
    adminEmail,
    "CREATE",
    "NavigationItem",
    created.id,
    `Added header link "${created.label}" -> ${created.href}`
  );
  return created;
}

export async function updateAdminNavigation(
  adminEmail: string,
  id: string,
  input: {
    label?: string;
    slug?: string;
    href?: string;
    isHighlighted?: boolean;
    sortOrder?: number;
    isVisible?: boolean;
  }
) {
  const updated = await prisma.navigationItem.update({
    where: { id },
    data: {
      ...(input.label !== undefined ? { label: input.label.trim() } : {}),
      ...(input.slug !== undefined ? { slug: slugify(input.slug) } : {}),
      ...(input.href !== undefined ? { href: input.href.trim() } : {}),
      ...(input.isHighlighted !== undefined
        ? { isHighlighted: Boolean(input.isHighlighted) }
        : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: Number(input.sortOrder) } : {}),
      ...(input.isVisible !== undefined ? { isVisible: Boolean(input.isVisible) } : {}),
    },
  });
  await recordAudit(
    adminEmail,
    "UPDATE",
    "NavigationItem",
    updated.id,
    `Updated header link "${updated.label}"`
  );
  return updated;
}

export async function deleteAdminNavigation(adminEmail: string, id: string) {
  const existing = await prisma.navigationItem.findUnique({ where: { id } });
  if (!existing) throw new Error("Navigation item not found.");
  await prisma.navigationItem.delete({ where: { id } });
  await recordAudit(
    adminEmail,
    "DELETE",
    "NavigationItem",
    id,
    `Removed header link "${existing.label}"`
  );
  return { deleted: true };
}

export async function listAdminBanners(slot?: BannerSlot) {
  return prisma.banner.findMany({
    where: slot ? { slot } : undefined,
    orderBy: [{ slot: "asc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
  });
}

export async function createAdminBanner(
  adminEmail: string,
  input: {
    slot: BannerSlot;
    badge?: string | null;
    title: string;
    subtitle?: string | null;
    ctaLabel?: string | null;
    ctaHref?: string | null;
    secondaryLabel?: string | null;
    secondaryHref?: string | null;
    imageUrl: string;
    sortOrder?: number;
    isActive?: boolean;
    startsAt?: string | null;
    endsAt?: string | null;
  }
) {
  const created = await prisma.banner.create({
    data: {
      slot: input.slot,
      badge: input.badge?.trim() || null,
      title: input.title.trim(),
      subtitle: input.subtitle?.trim() || null,
      ctaLabel: input.ctaLabel?.trim() || null,
      ctaHref: input.ctaHref?.trim() || null,
      secondaryLabel: input.secondaryLabel?.trim() || null,
      secondaryHref: input.secondaryHref?.trim() || null,
      imageUrl: input.imageUrl.trim(),
      sortOrder: Number(input.sortOrder ?? 0),
      isActive: input.isActive ?? true,
      startsAt: input.startsAt ? new Date(input.startsAt) : null,
      endsAt: input.endsAt ? new Date(input.endsAt) : null,
    },
  });
  await recordAudit(
    adminEmail,
    "CREATE",
    "Banner",
    created.id,
    `Created ${created.slot} banner "${created.title}"`
  );
  return created;
}

export async function updateAdminBanner(
  adminEmail: string,
  id: string,
  input: Partial<{
    slot: BannerSlot;
    badge: string | null;
    title: string;
    subtitle: string | null;
    ctaLabel: string | null;
    ctaHref: string | null;
    secondaryLabel: string | null;
    secondaryHref: string | null;
    imageUrl: string;
    sortOrder: number;
    isActive: boolean;
    startsAt: string | null;
    endsAt: string | null;
  }>
) {
  const updated = await prisma.banner.update({
    where: { id },
    data: {
      ...(input.slot !== undefined ? { slot: input.slot } : {}),
      ...(input.badge !== undefined ? { badge: input.badge?.trim() || null } : {}),
      ...(input.title !== undefined ? { title: input.title.trim() } : {}),
      ...(input.subtitle !== undefined ? { subtitle: input.subtitle?.trim() || null } : {}),
      ...(input.ctaLabel !== undefined ? { ctaLabel: input.ctaLabel?.trim() || null } : {}),
      ...(input.ctaHref !== undefined ? { ctaHref: input.ctaHref?.trim() || null } : {}),
      ...(input.secondaryLabel !== undefined
        ? { secondaryLabel: input.secondaryLabel?.trim() || null }
        : {}),
      ...(input.secondaryHref !== undefined
        ? { secondaryHref: input.secondaryHref?.trim() || null }
        : {}),
      ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl.trim() } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: Number(input.sortOrder) } : {}),
      ...(input.isActive !== undefined ? { isActive: Boolean(input.isActive) } : {}),
      ...(input.startsAt !== undefined
        ? { startsAt: input.startsAt ? new Date(input.startsAt) : null }
        : {}),
      ...(input.endsAt !== undefined
        ? { endsAt: input.endsAt ? new Date(input.endsAt) : null }
        : {}),
    },
  });
  await recordAudit(
    adminEmail,
    "UPDATE",
    "Banner",
    updated.id,
    `Updated ${updated.slot} banner "${updated.title}"`
  );
  return updated;
}

export async function deleteAdminBanner(adminEmail: string, id: string) {
  const existing = await prisma.banner.findUnique({ where: { id } });
  if (!existing) throw new Error("Banner not found.");
  await prisma.banner.delete({ where: { id } });
  await recordAudit(
    adminEmail,
    "DELETE",
    "Banner",
    id,
    `Deleted ${existing.slot} banner "${existing.title}"`
  );
  return { deleted: true };
}

export async function listAdminSections() {
  return prisma.homepageSection.findMany({ orderBy: { sortOrder: "asc" } });
}

export async function updateAdminSection(
  adminEmail: string,
  id: string,
  input: { title?: string; sortOrder?: number; isVisible?: boolean }
) {
  const updated = await prisma.homepageSection.update({
    where: { id },
    data: {
      ...(input.title !== undefined ? { title: input.title.trim() } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: Number(input.sortOrder) } : {}),
      ...(input.isVisible !== undefined ? { isVisible: Boolean(input.isVisible) } : {}),
    },
  });
  await recordAudit(
    adminEmail,
    "UPDATE",
    "HomepageSection",
    updated.id,
    `Updated section "${updated.title}" (visible: ${updated.isVisible}, order: ${updated.sortOrder})`
  );
  return updated;
}

export async function listAdminFooterColumns() {
  return prisma.footerColumn.findMany({ orderBy: { sortOrder: "asc" } });
}

export async function updateAdminFooterColumn(
  adminEmail: string,
  id: string,
  input: {
    heading?: string;
    links?: Array<{ label: string; href: string }>;
    sortOrder?: number;
    isVisible?: boolean;
  }
) {
  const updated = await prisma.footerColumn.update({
    where: { id },
    data: {
      ...(input.heading !== undefined ? { heading: input.heading.trim() } : {}),
      ...(input.links !== undefined ? { linksJson: input.links } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: Number(input.sortOrder) } : {}),
      ...(input.isVisible !== undefined ? { isVisible: Boolean(input.isVisible) } : {}),
    },
  });
  await recordAudit(
    adminEmail,
    "UPDATE",
    "FooterColumn",
    updated.id,
    `Updated footer column "${updated.heading}"`
  );
  return updated;
}

// ---------------------------------------------------------------------------
// Coupons, Subscribers, Customers, Orders, Reviews
// ---------------------------------------------------------------------------

export async function listAdminCoupons() {
  return prisma.coupon.findMany({ orderBy: { createdAt: "desc" } });
}

export async function createAdminCoupon(
  adminEmail: string,
  input: {
    code: string;
    description?: string | null;
    discountType: DiscountType;
    discountValue: number;
    minOrderRupees?: number;
    maxDiscountRupees?: number | null;
    usageLimit?: number | null;
    isActive?: boolean;
  }
) {
  const created = await prisma.coupon.create({
    data: {
      code: input.code.trim().toUpperCase(),
      description: input.description?.trim() || null,
      discountType: input.discountType,
      discountValue: Math.max(1, Math.round(Number(input.discountValue))),
      minOrderPaise: rupeesToPaise(Number(input.minOrderRupees ?? 0)),
      maxDiscountPaise: input.maxDiscountRupees
        ? rupeesToPaise(Number(input.maxDiscountRupees))
        : null,
      usageLimit: input.usageLimit ? Math.round(Number(input.usageLimit)) : null,
      isActive: input.isActive ?? true,
    },
  });
  await recordAudit(
    adminEmail,
    "CREATE",
    "Coupon",
    created.id,
    `Created coupon ${created.code}`
  );
  return created;
}

export async function updateAdminCoupon(
  adminEmail: string,
  id: string,
  input: Partial<{
    code: string;
    description: string | null;
    discountType: DiscountType;
    discountValue: number;
    minOrderRupees: number;
    maxDiscountRupees: number | null;
    usageLimit: number | null;
    isActive: boolean;
  }>
) {
  const updated = await prisma.coupon.update({
    where: { id },
    data: {
      ...(input.code !== undefined ? { code: input.code.trim().toUpperCase() } : {}),
      ...(input.description !== undefined
        ? { description: input.description?.trim() || null }
        : {}),
      ...(input.discountType !== undefined ? { discountType: input.discountType } : {}),
      ...(input.discountValue !== undefined
        ? { discountValue: Math.max(1, Math.round(Number(input.discountValue))) }
        : {}),
      ...(input.minOrderRupees !== undefined
        ? { minOrderPaise: rupeesToPaise(Number(input.minOrderRupees)) }
        : {}),
      ...(input.maxDiscountRupees !== undefined
        ? {
            maxDiscountPaise: input.maxDiscountRupees
              ? rupeesToPaise(Number(input.maxDiscountRupees))
              : null,
          }
        : {}),
      ...(input.usageLimit !== undefined
        ? { usageLimit: input.usageLimit ? Math.round(Number(input.usageLimit)) : null }
        : {}),
      ...(input.isActive !== undefined ? { isActive: Boolean(input.isActive) } : {}),
    },
  });
  await recordAudit(
    adminEmail,
    "UPDATE",
    "Coupon",
    updated.id,
    `Updated coupon ${updated.code}`
  );
  return updated;
}

export async function deleteAdminCoupon(adminEmail: string, id: string) {
  const existing = await prisma.coupon.findUnique({ where: { id } });
  if (!existing) throw new Error("Coupon not found.");
  await prisma.coupon.delete({ where: { id } });
  await recordAudit(
    adminEmail,
    "DELETE",
    "Coupon",
    id,
    `Deleted coupon ${existing.code}`
  );
  return { deleted: true };
}

export async function listAdminSubscribers() {
  const [emails, phoneLeads] = await Promise.all([
    prisma.newsletterSubscriber.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.welcomeOfferLead.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  return [
    ...emails.map((item) => ({
      id: item.id,
      email: item.email,
      phone: null as string | null,
      source: item.source,
      isSubscribed: item.isSubscribed,
      createdAt: item.createdAt,
    })),
    ...phoneLeads.map((lead) => ({
      id: lead.id,
      email: null as string | null,
      phone: lead.phone,
      source: `${lead.source} (${lead.couponCode})`,
      isSubscribed: true,
      createdAt: lead.createdAt,
    })),
  ]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 50);
}

export async function listAdminCustomers() {
  return prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      createdAt: true,
      _count: { select: { orders: true, wishlist: true, reviews: true } },
    },
  });
}

export async function listAdminOrders() {
  return prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
      items: true,
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
}

export async function updateAdminOrderStatus(
  adminEmail: string,
  id: string,
  input: {
    status: OrderStatus;
    trackingNumber?: string | null;
    courierName?: string | null;
    notes?: string | null;
  }
) {
  const updated = await prisma.order.update({
    where: { id },
    data: {
      status: input.status,
      ...(input.trackingNumber !== undefined
        ? { trackingNumber: input.trackingNumber?.trim() || null }
        : {}),
      ...(input.courierName !== undefined
        ? { courierName: input.courierName?.trim() || null }
        : {}),
      ...(input.notes !== undefined ? { notes: input.notes?.trim() || null } : {}),
    },
  });
  await recordAudit(
    adminEmail,
    "UPDATE",
    "Order",
    updated.id,
    `Order ${updated.orderNumber} status -> ${updated.status}`
  );
  return updated;
}

export async function listAdminReviews() {
  return prisma.review.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      product: { select: { id: true, title: true, slug: true } },
      user: { select: { id: true, name: true, email: true } },
    },
  });
}

export async function updateAdminReviewApproval(
  adminEmail: string,
  id: string,
  isApproved: boolean
) {
  const updated = await prisma.review.update({
    where: { id },
    data: { isApproved },
  });
  await recordAudit(
    adminEmail,
    "UPDATE",
    "Review",
    updated.id,
    `Set review approval to ${isApproved}`
  );
  return updated;
}
