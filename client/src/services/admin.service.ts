import { apiRequest } from "./apiClient";
import type { BannerSlot } from "@/types/cms";

export interface AdminOverviewPayload {
  kpis: {
    productsCount: number;
    activeProductsCount: number;
    categoriesCount: number;
    lowStockCount: number;
    customersCount: number;
    ordersCount: number;
    pendingOrdersCount: number;
    subscribersCount: number;
    activeCouponsCount: number;
    activeBannersCount: number;
    revenuePaise: number;
  };
  lowStockItems: Array<{
    variantId: string;
    productId: string;
    productTitle: string;
    sku: string;
    size: string;
    colorName: string;
    stockQty: number;
    lowStockThreshold: number;
  }>;
  recentLogs: Array<{
    id: string;
    adminEmail: string;
    action: string;
    entity: string;
    entityId: string | null;
    summary: string;
    createdAt: string;
  }>;
}

export interface AdminVariantRow {
  id?: string;
  sku: string;
  size: string;
  colorName: string;
  colorHex: string;
  isActive?: boolean;
  stockQty: number;
  lowStockThreshold?: number;
}

export interface AdminProductRow {
  id: string;
  title: string;
  slug: string;
  description: string;
  fabric: string | null;
  careInstructions: string | null;
  categoryId: string;
  category: { id: string; name: string; slug: string };
  priceRupees: number;
  mrpRupees: number;
  isNew: boolean;
  isBestseller: boolean;
  isTrending: boolean;
  isFeatured: boolean;
  isActive: boolean;
  imageUrl: string;
  secondaryImageUrl?: string;
  variants: AdminVariantRow[];
  totalStock: number;
  reviewCount: number;
}

export interface AdminCategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  parentId: string | null;
  sortOrder: number;
  isActive: boolean;
  parent: { id: string; name: string } | null;
  _count: { products: number; children: number };
}

export interface AdminSiteSettingsRow {
  id: string;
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

export interface AdminAnnouncementRow {
  id: string;
  text: string;
  linkUrl: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface AdminNavigationRow {
  id: string;
  label: string;
  slug: string;
  href: string;
  isHighlighted: boolean;
  sortOrder: number;
  isVisible: boolean;
}

export interface AdminBannerRow {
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
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
}

export interface AdminSectionRow {
  id: string;
  key: string;
  title: string;
  sortOrder: number;
  isVisible: boolean;
}

export interface AdminFooterColumnRow {
  id: string;
  heading: string;
  linksJson: Array<{ label: string; href: string }>;
  sortOrder: number;
  isVisible: boolean;
}

export interface AdminCouponRow {
  id: string;
  code: string;
  description: string | null;
  discountType: "PERCENTAGE" | "FLAT";
  discountValue: number;
  minOrderPaise: number;
  maxDiscountPaise: number | null;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
}

export interface AdminSubscriberRow {
  id: string;
  email: string | null;
  phone: string | null;
  source: string;
  isSubscribed: boolean;
  createdAt: string;
}

export interface AdminCustomerRow {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  role: "CUSTOMER" | "ADMIN";
  isActive: boolean;
  createdAt: string;
  _count: { orders: number; wishlist: number; reviews: number };
}

export interface AdminOrderAddressSnapshot {
  fullName?: string;
  phone?: string;
  email?: string | null;
  line1?: string;
  line2?: string;
  landmark?: string;
  city?: string;
  state?: string;
  pincode?: string;
}

export interface AdminOrderRow {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: "RAZORPAY" | "COD" | string;
  subtotalPaise: number;
  discountPaise: number;
  shippingPaise: number;
  totalPaise: number;
  couponCode: string | null;
  trackingNumber: string | null;
  courierName: string | null;
  notes: string | null;
  addressSnapshot: AdminOrderAddressSnapshot | null;
  createdAt: string;
  user: { id: string; name: string | null; email: string | null; phone: string | null };
  items: Array<{
    id: string;
    productTitle: string;
    sku: string;
    size: string;
    colorName: string;
    imageUrl: string | null;
    unitPricePaise: number;
    quantity: number;
    lineTotalPaise: number;
  }>;
  payments: Array<{
    id: string;
    provider: string;
    status: string;
    amountPaise: number;
    metadata: { paymentModeLabel?: string; upiId?: string | null } | null;
  }>;
}

export interface AdminReviewRow {
  id: string;
  rating: number;
  title: string | null;
  comment: string;
  isApproved: boolean;
  createdAt: string;
  product: { id: string; title: string; slug: string };
  user: { id: string; name: string | null; email: string | null };
}

export interface AdminS3Status {
  configured: boolean;
  bucket: string | null;
  region: string;
  publicBaseUrl: string | null;
}

export interface AdminS3Object {
  key: string;
  url: string;
  size: number;
  lastModified: string | null;
}

export const adminApi = {
  getOverview: () =>
    apiRequest<{ ok: boolean } & AdminOverviewPayload>("/admin/overview"),

  // Products
  listProducts: () =>
    apiRequest<{ ok: boolean; products: AdminProductRow[] }>("/admin/products"),
  createProduct: (payload: Record<string, unknown>) =>
    apiRequest<{ ok: boolean; product: AdminProductRow }>("/admin/products", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateProduct: (id: string, payload: Record<string, unknown>) =>
    apiRequest<{ ok: boolean; product: AdminProductRow }>(
      `/admin/products/${id}`,
      { method: "PATCH", body: JSON.stringify(payload) }
    ),
  deleteProduct: (id: string) =>
    apiRequest<{ ok: boolean; deleted?: boolean; archived?: boolean }>(
      `/admin/products/${id}`,
      { method: "DELETE" }
    ),

  // Categories
  listCategories: () =>
    apiRequest<{ ok: boolean; categories: AdminCategoryRow[] }>(
      "/admin/categories"
    ),
  createCategory: (payload: Record<string, unknown>) =>
    apiRequest<{ ok: boolean; category: AdminCategoryRow }>(
      "/admin/categories",
      { method: "POST", body: JSON.stringify(payload) }
    ),
  updateCategory: (id: string, payload: Record<string, unknown>) =>
    apiRequest<{ ok: boolean; category: AdminCategoryRow }>(
      `/admin/categories/${id}`,
      { method: "PATCH", body: JSON.stringify(payload) }
    ),
  deleteCategory: (id: string) =>
    apiRequest<{ ok: boolean }>(`/admin/categories/${id}`, {
      method: "DELETE",
    }),

  // Settings
  getSettings: () =>
    apiRequest<{ ok: boolean; settings: AdminSiteSettingsRow | null }>(
      "/admin/cms/settings"
    ),
  updateSettings: (payload: Record<string, unknown>) =>
    apiRequest<{ ok: boolean; settings: AdminSiteSettingsRow }>(
      "/admin/cms/settings",
      { method: "PATCH", body: JSON.stringify(payload) }
    ),

  // Announcements
  listAnnouncements: () =>
    apiRequest<{ ok: boolean; announcements: AdminAnnouncementRow[] }>(
      "/admin/cms/announcements"
    ),
  createAnnouncement: (payload: Record<string, unknown>) =>
    apiRequest<{ ok: boolean; announcement: AdminAnnouncementRow }>(
      "/admin/cms/announcements",
      { method: "POST", body: JSON.stringify(payload) }
    ),
  updateAnnouncement: (id: string, payload: Record<string, unknown>) =>
    apiRequest<{ ok: boolean; announcement: AdminAnnouncementRow }>(
      `/admin/cms/announcements/${id}`,
      { method: "PATCH", body: JSON.stringify(payload) }
    ),
  deleteAnnouncement: (id: string) =>
    apiRequest<{ ok: boolean }>(`/admin/cms/announcements/${id}`, {
      method: "DELETE",
    }),

  // Navigation
  listNavigation: () =>
    apiRequest<{ ok: boolean; navigation: AdminNavigationRow[] }>(
      "/admin/cms/navigation"
    ),
  createNavigation: (payload: Record<string, unknown>) =>
    apiRequest<{ ok: boolean; item: AdminNavigationRow }>(
      "/admin/cms/navigation",
      { method: "POST", body: JSON.stringify(payload) }
    ),
  updateNavigation: (id: string, payload: Record<string, unknown>) =>
    apiRequest<{ ok: boolean; item: AdminNavigationRow }>(
      `/admin/cms/navigation/${id}`,
      { method: "PATCH", body: JSON.stringify(payload) }
    ),
  deleteNavigation: (id: string) =>
    apiRequest<{ ok: boolean }>(`/admin/cms/navigation/${id}`, {
      method: "DELETE",
    }),

  // Banners
  listBanners: (slot?: BannerSlot) =>
    apiRequest<{ ok: boolean; banners: AdminBannerRow[] }>(
      slot ? `/admin/cms/banners?slot=${slot}` : "/admin/cms/banners"
    ),
  createBanner: (payload: Record<string, unknown>) =>
    apiRequest<{ ok: boolean; banner: AdminBannerRow }>("/admin/cms/banners", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateBanner: (id: string, payload: Record<string, unknown>) =>
    apiRequest<{ ok: boolean; banner: AdminBannerRow }>(
      `/admin/cms/banners/${id}`,
      { method: "PATCH", body: JSON.stringify(payload) }
    ),
  deleteBanner: (id: string) =>
    apiRequest<{ ok: boolean }>(`/admin/cms/banners/${id}`, {
      method: "DELETE",
    }),

  // Sections & Footer
  listSections: () =>
    apiRequest<{ ok: boolean; sections: AdminSectionRow[] }>(
      "/admin/cms/sections"
    ),
  updateSection: (id: string, payload: Record<string, unknown>) =>
    apiRequest<{ ok: boolean; section: AdminSectionRow }>(
      `/admin/cms/sections/${id}`,
      { method: "PATCH", body: JSON.stringify(payload) }
    ),
  listFooter: () =>
    apiRequest<{ ok: boolean; columns: AdminFooterColumnRow[] }>(
      "/admin/cms/footer"
    ),
  updateFooter: (id: string, payload: Record<string, unknown>) =>
    apiRequest<{ ok: boolean; column: AdminFooterColumnRow }>(
      `/admin/cms/footer/${id}`,
      { method: "PATCH", body: JSON.stringify(payload) }
    ),

  // Coupons & Subscribers
  listCoupons: () =>
    apiRequest<{ ok: boolean; coupons: AdminCouponRow[] }>("/admin/coupons"),
  createCoupon: (payload: Record<string, unknown>) =>
    apiRequest<{ ok: boolean; coupon: AdminCouponRow }>("/admin/coupons", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateCoupon: (id: string, payload: Record<string, unknown>) =>
    apiRequest<{ ok: boolean; coupon: AdminCouponRow }>(
      `/admin/coupons/${id}`,
      { method: "PATCH", body: JSON.stringify(payload) }
    ),
  deleteCoupon: (id: string) =>
    apiRequest<{ ok: boolean }>(`/admin/coupons/${id}`, { method: "DELETE" }),
  listSubscribers: () =>
    apiRequest<{ ok: boolean; subscribers: AdminSubscriberRow[] }>(
      "/admin/newsletter"
    ),

  // Customers, Orders, Reviews
  listCustomers: () =>
    apiRequest<{ ok: boolean; customers: AdminCustomerRow[] }>(
      "/admin/customers"
    ),
  listOrders: () =>
    apiRequest<{ ok: boolean; orders: AdminOrderRow[] }>("/admin/orders"),
  updateOrder: (id: string, payload: Record<string, unknown>) =>
    apiRequest<{ ok: boolean; order: AdminOrderRow }>(`/admin/orders/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  listReviews: () =>
    apiRequest<{ ok: boolean; reviews: AdminReviewRow[] }>("/admin/reviews"),
  updateReview: (id: string, isApproved: boolean) =>
    apiRequest<{ ok: boolean; review: AdminReviewRow }>(
      `/admin/reviews/${id}`,
      { method: "PATCH", body: JSON.stringify({ isApproved }) }
    ),

  // S3 Media Bucket
  getMediaStatus: () =>
    apiRequest<{ ok: boolean } & AdminS3Status>("/admin/media/status"),
  listS3Media: (prefix?: string) =>
    apiRequest<{ ok: boolean; configured: boolean; objects: AdminS3Object[] }>(
      prefix
        ? `/admin/media?prefix=${encodeURIComponent(prefix)}`
        : "/admin/media"
    ),
  uploadMediaToS3: (payload: {
    fileName: string;
    contentType: string;
    dataBase64: string;
    folder?: string;
  }) =>
    apiRequest<{
      ok: boolean;
      key: string;
      url: string;
      bucket: string;
      region: string;
      bytes: number;
    }>("/admin/media/upload", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  syncLocalImagesToS3: () =>
    apiRequest<{ ok: boolean; uploadedCount: number; updatedDbRefs: number }>(
      "/admin/media/sync-local",
      { method: "POST" }
    ),
  deleteS3Media: (key: string) =>
    apiRequest<{ ok: boolean; deleted: boolean; key: string }>(
      "/admin/media",
      { method: "DELETE", body: JSON.stringify({ key }) }
    ),
};
