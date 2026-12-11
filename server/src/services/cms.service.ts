import { BannerSlot } from "../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";

export interface PublicBannerItem {
  id: string;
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
}

export interface PublicCmsPayload {
  settings: {
    brandName: string;
    brandSubname: string;
    tagline: string;
    footerBio: string;
    primaryColor: string;
    accentColor: string;
    backgroundColor: string;
    supportPhone: string;
    supportEmail: string;
    storeAddress: string;
    instagramHandle: string;
    freeShippingPaise: number;
    codEnabled: boolean;
    newsletterHeadline: string;
    newsletterSubcopy: string;
    copyrightText: string;
  };
  announcements: Array<{
    id: string;
    text: string;
    linkUrl: string | null;
    sortOrder: number;
  }>;
  navigation: Array<{
    id: string;
    label: string;
    slug: string;
    href: string;
    isHighlighted: boolean;
    megaMenuJson: unknown;
    sortOrder: number;
  }>;
  banners: {
    HERO_SLIDE: PublicBannerItem[];
    FESTIVE_BANNER: PublicBannerItem[];
    SAREE_SPOTLIGHT: PublicBannerItem[];
    KURTI_SPOTLIGHT: PublicBannerItem[];
    INSTAGRAM_TILE: PublicBannerItem[];
  };
  sections: Array<{
    id: string;
    key: string;
    title: string;
    sortOrder: number;
    isVisible: boolean;
  }>;
  footerColumns: Array<{
    id: string;
    heading: string;
    links: Array<{ label: string; href: string }>;
    sortOrder: number;
  }>;
}

export async function getPublicStorefrontCms(): Promise<PublicCmsPayload> {
  const now = new Date();

  const [settingsRow, announcements, navigation, banners, sections, footerColumns] =
    await Promise.all([
      prisma.siteSettings.findUnique({ where: { id: "default" } }),
      prisma.announcement.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
        select: { id: true, text: true, linkUrl: true, sortOrder: true },
      }),
      prisma.navigationItem.findMany({
        where: { isVisible: true },
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          label: true,
          slug: true,
          href: true,
          isHighlighted: true,
          megaMenuJson: true,
          sortOrder: true,
        },
      }),
      prisma.banner.findMany({
        where: {
          isActive: true,
          AND: [
            { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
            { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
          ],
        },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          slot: true,
          badge: true,
          title: true,
          subtitle: true,
          ctaLabel: true,
          ctaHref: true,
          secondaryLabel: true,
          secondaryHref: true,
          imageUrl: true,
          sortOrder: true,
        },
      }),
      prisma.homepageSection.findMany({
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          key: true,
          title: true,
          sortOrder: true,
          isVisible: true,
        },
      }),
      prisma.footerColumn.findMany({
        where: { isVisible: true },
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          heading: true,
          linksJson: true,
          sortOrder: true,
        },
      }),
    ]);

  const groupedBanners: PublicCmsPayload["banners"] = {
    HERO_SLIDE: [],
    FESTIVE_BANNER: [],
    SAREE_SPOTLIGHT: [],
    KURTI_SPOTLIGHT: [],
    INSTAGRAM_TILE: [],
  };

  for (const banner of banners) {
    groupedBanners[banner.slot].push(banner);
  }

  return {
    settings: settingsRow
      ? {
          brandName: settingsRow.brandName,
          brandSubname: settingsRow.brandSubname,
          tagline: settingsRow.tagline,
          footerBio: settingsRow.footerBio,
          primaryColor: settingsRow.primaryColor,
          accentColor: settingsRow.accentColor,
          backgroundColor: settingsRow.backgroundColor,
          supportPhone: settingsRow.supportPhone,
          supportEmail: settingsRow.supportEmail,
          storeAddress: settingsRow.storeAddress,
          instagramHandle: settingsRow.instagramHandle,
          freeShippingPaise: settingsRow.freeShippingPaise,
          codEnabled: settingsRow.codEnabled,
          newsletterHeadline: settingsRow.newsletterHeadline,
          newsletterSubcopy: settingsRow.newsletterSubcopy,
          copyrightText: settingsRow.copyrightText,
        }
      : {
          brandName: "SHREE SHYAM",
          brandSubname: "COLLECTION",
          tagline: "Heritage Weaves. Eternal Grace.",
          footerBio:
            "Heritage Weaves. Eternal Grace. Destination for ladies ethnic fashion—featuring Banarasi silk sarees, Jaipur kurtis, suit sets, bridal lehengas, and ethnic co-ord sets.",
          primaryColor: "#641E32",
          accentColor: "#D5AD72",
          backgroundColor: "#FAF8F4",
          supportPhone: "+91 7678227838",
          supportEmail: "shreeshyamcollection576@gmail.com",
          storeAddress: "Ground Floor, 1404, Gali No. 8, Indra Nagar, Faridabad, Haryana 121006",
          instagramHandle: "@shreeshyamcollection",
          freeShippingPaise: 99900,
          codEnabled: true,
          newsletterHeadline: "Unlock 10% Off Your First Order",
          newsletterSubcopy:
            "Join our boutique insider list for early access to limited Banarasi weaves, festive launches, and private bridal previews.",
          copyrightText: "© 2026 Shree Shyam Collection. All rights reserved.",
        },
    announcements,
    navigation,
    banners: groupedBanners,
    sections,
    footerColumns: footerColumns.map((col) => ({
      id: col.id,
      heading: col.heading,
      links: Array.isArray(col.linksJson)
        ? (col.linksJson as Array<{ label: string; href: string }>)
        : [],
      sortOrder: col.sortOrder,
    })),
  };
}
