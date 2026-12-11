export type BannerSlot =
  | "HERO_SLIDE"
  | "FESTIVE_BANNER"
  | "SAREE_SPOTLIGHT"
  | "KURTI_SPOTLIGHT"
  | "INSTAGRAM_TILE";

export interface CmsBannerItem {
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

export interface CmsSiteSettings {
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
}

export interface CmsAnnouncement {
  id: string;
  text: string;
  linkUrl: string | null;
  sortOrder: number;
}

export interface CmsNavigationItem {
  id: string;
  label: string;
  slug: string;
  href: string;
  isHighlighted: boolean;
  megaMenuJson: unknown;
  sortOrder: number;
}

export interface CmsHomepageSection {
  id: string;
  key: string;
  title: string;
  sortOrder: number;
  isVisible: boolean;
}

export interface CmsFooterColumn {
  id: string;
  heading: string;
  links: Array<{ label: string; href: string }>;
  sortOrder: number;
}

export interface PublicCmsPayload {
  settings: CmsSiteSettings;
  announcements: CmsAnnouncement[];
  navigation: CmsNavigationItem[];
  banners: {
    HERO_SLIDE: CmsBannerItem[];
    FESTIVE_BANNER: CmsBannerItem[];
    SAREE_SPOTLIGHT: CmsBannerItem[];
    KURTI_SPOTLIGHT: CmsBannerItem[];
    INSTAGRAM_TILE: CmsBannerItem[];
  };
  sections: CmsHomepageSection[];
  footerColumns: CmsFooterColumn[];
}
