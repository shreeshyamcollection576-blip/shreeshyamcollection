import type { Response } from "express";
import { BannerSlot, DiscountType, OrderStatus } from "../generated/prisma/client.js";
import type { AuthenticatedRequest } from "../types/auth.types.js";
import {
  createAdminAnnouncement,
  createAdminBanner,
  createAdminCategory,
  createAdminCoupon,
  createAdminNavigation,
  createAdminProduct,
  deleteAdminAnnouncement,
  deleteAdminBanner,
  deleteAdminCategory,
  deleteAdminCoupon,
  deleteAdminNavigation,
  deleteAdminProduct,
  getAdminOverview,
  getAdminSiteSettings,
  listAdminAnnouncements,
  listAdminBanners,
  listAdminCategories,
  listAdminCoupons,
  listAdminCustomers,
  listAdminFooterColumns,
  listAdminNavigation,
  listAdminOrders,
  listAdminProducts,
  listAdminReviews,
  listAdminSections,
  listAdminSubscribers,
  updateAdminAnnouncement,
  updateAdminBanner,
  updateAdminCategory,
  updateAdminCoupon,
  updateAdminFooterColumn,
  updateAdminNavigation,
  updateAdminOrderStatus,
  updateAdminProduct,
  updateAdminReviewApproval,
  updateAdminSection,
  updateAdminSiteSettings,
} from "../services/admin.service.js";
import {
  createS3PresignedUpload,
  deleteS3Object,
  getS3Status,
  listS3Objects,
  syncLocalImagesToS3,
  uploadImageToS3,
} from "../services/s3.service.js";

function actorEmail(req: AuthenticatedRequest): string {
  return req.user?.email ?? req.user?.name ?? "shreeshyam_admin";
}

function paramId(req: AuthenticatedRequest): string {
  return typeof req.params.id === "string" ? req.params.id : "";
}

function handleError(res: Response, error: unknown) {
  const message =
    error instanceof Error ? error.message : "Operation failed.";
  const status = message.toLowerCase().includes("not found") ? 404 : 400;
  res.status(status).json({ error: message });
}

export async function adminOverviewHandler(_req: AuthenticatedRequest, res: Response) {
  const overview = await getAdminOverview();
  res.json({ ok: true, ...overview });
}

// Products
export async function adminListProductsHandler(_req: AuthenticatedRequest, res: Response) {
  const products = await listAdminProducts();
  res.json({ ok: true, products });
}

export async function adminCreateProductHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const body = req.body ?? {};
    if (!body.title || !body.categoryId || body.priceRupees === undefined || body.mrpRupees === undefined) {
      res.status(400).json({ error: "Title, category, price, and MRP are required." });
      return;
    }
    const product = await createAdminProduct(actorEmail(req), {
      title: String(body.title),
      slug: body.slug ? String(body.slug) : undefined,
      description: String(body.description || body.title),
      fabric: body.fabric ? String(body.fabric) : null,
      careInstructions: body.careInstructions ? String(body.careInstructions) : null,
      categoryId: String(body.categoryId),
      priceRupees: Number(body.priceRupees),
      mrpRupees: Number(body.mrpRupees),
      imageUrl: String(body.imageUrl || "/images/prod-saree-burgundy.jpg"),
      isNew: Boolean(body.isNew),
      isBestseller: Boolean(body.isBestseller),
      isTrending: Boolean(body.isTrending),
      isFeatured: Boolean(body.isFeatured),
      isActive: body.isActive !== false,
      variants: Array.isArray(body.variants) ? body.variants : undefined,
    });
    res.status(201).json({ ok: true, product });
  } catch (error) {
    handleError(res, error);
  }
}

export async function adminUpdateProductHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const product = await updateAdminProduct(actorEmail(req), paramId(req), req.body ?? {});
    res.json({ ok: true, product });
  } catch (error) {
    handleError(res, error);
  }
}

export async function adminDeleteProductHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const result = await deleteAdminProduct(actorEmail(req), paramId(req));
    res.json({ ok: true, ...result });
  } catch (error) {
    handleError(res, error);
  }
}

// Categories
export async function adminListCategoriesHandler(_req: AuthenticatedRequest, res: Response) {
  const categories = await listAdminCategories();
  res.json({ ok: true, categories });
}

export async function adminCreateCategoryHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const body = req.body ?? {};
    if (!body.name) {
      res.status(400).json({ error: "Category name is required." });
      return;
    }
    const category = await createAdminCategory(actorEmail(req), body);
    res.status(201).json({ ok: true, category });
  } catch (error) {
    handleError(res, error);
  }
}

export async function adminUpdateCategoryHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const category = await updateAdminCategory(actorEmail(req), paramId(req), req.body ?? {});
    res.json({ ok: true, category });
  } catch (error) {
    handleError(res, error);
  }
}

export async function adminDeleteCategoryHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const result = await deleteAdminCategory(actorEmail(req), paramId(req));
    res.json({ ok: true, ...result });
  } catch (error) {
    handleError(res, error);
  }
}

// Site Settings
export async function adminGetSettingsHandler(_req: AuthenticatedRequest, res: Response) {
  const settings = await getAdminSiteSettings();
  res.json({ ok: true, settings });
}

export async function adminUpdateSettingsHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const settings = await updateAdminSiteSettings(actorEmail(req), req.body ?? {});
    res.json({ ok: true, settings });
  } catch (error) {
    handleError(res, error);
  }
}

// Announcements
export async function adminListAnnouncementsHandler(_req: AuthenticatedRequest, res: Response) {
  const announcements = await listAdminAnnouncements();
  res.json({ ok: true, announcements });
}

export async function adminCreateAnnouncementHandler(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.body?.text) {
      res.status(400).json({ error: "Announcement text is required." });
      return;
    }
    const announcement = await createAdminAnnouncement(actorEmail(req), req.body);
    res.status(201).json({ ok: true, announcement });
  } catch (error) {
    handleError(res, error);
  }
}

export async function adminUpdateAnnouncementHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const announcement = await updateAdminAnnouncement(actorEmail(req), paramId(req), req.body ?? {});
    res.json({ ok: true, announcement });
  } catch (error) {
    handleError(res, error);
  }
}

export async function adminDeleteAnnouncementHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const result = await deleteAdminAnnouncement(actorEmail(req), paramId(req));
    res.json({ ok: true, ...result });
  } catch (error) {
    handleError(res, error);
  }
}

// Navigation
export async function adminListNavigationHandler(_req: AuthenticatedRequest, res: Response) {
  const navigation = await listAdminNavigation();
  res.json({ ok: true, navigation });
}

export async function adminCreateNavigationHandler(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.body?.label || !req.body?.href) {
      res.status(400).json({ error: "Navigation label and href are required." });
      return;
    }
    const item = await createAdminNavigation(actorEmail(req), req.body);
    res.status(201).json({ ok: true, item });
  } catch (error) {
    handleError(res, error);
  }
}

export async function adminUpdateNavigationHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const item = await updateAdminNavigation(actorEmail(req), paramId(req), req.body ?? {});
    res.json({ ok: true, item });
  } catch (error) {
    handleError(res, error);
  }
}

export async function adminDeleteNavigationHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const result = await deleteAdminNavigation(actorEmail(req), paramId(req));
    res.json({ ok: true, ...result });
  } catch (error) {
    handleError(res, error);
  }
}

// Banners
export async function adminListBannersHandler(req: AuthenticatedRequest, res: Response) {
  const slotQuery = typeof req.query.slot === "string" ? req.query.slot : undefined;
  const validSlot =
    slotQuery && Object.values(BannerSlot).includes(slotQuery as BannerSlot)
      ? (slotQuery as BannerSlot)
      : undefined;
  const banners = await listAdminBanners(validSlot);
  res.json({ ok: true, banners });
}

export async function adminCreateBannerHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const body = req.body ?? {};
    if (!body.slot || !body.title || !body.imageUrl) {
      res.status(400).json({ error: "Banner slot, title, and image URL are required." });
      return;
    }
    const banner = await createAdminBanner(actorEmail(req), body);
    res.status(201).json({ ok: true, banner });
  } catch (error) {
    handleError(res, error);
  }
}

export async function adminUpdateBannerHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const banner = await updateAdminBanner(actorEmail(req), paramId(req), req.body ?? {});
    res.json({ ok: true, banner });
  } catch (error) {
    handleError(res, error);
  }
}

export async function adminDeleteBannerHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const result = await deleteAdminBanner(actorEmail(req), paramId(req));
    res.json({ ok: true, ...result });
  } catch (error) {
    handleError(res, error);
  }
}

// Homepage Sections & Footer Columns
export async function adminListSectionsHandler(_req: AuthenticatedRequest, res: Response) {
  const sections = await listAdminSections();
  res.json({ ok: true, sections });
}

export async function adminUpdateSectionHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const section = await updateAdminSection(actorEmail(req), paramId(req), req.body ?? {});
    res.json({ ok: true, section });
  } catch (error) {
    handleError(res, error);
  }
}

export async function adminListFooterHandler(_req: AuthenticatedRequest, res: Response) {
  const columns = await listAdminFooterColumns();
  res.json({ ok: true, columns });
}

export async function adminUpdateFooterHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const column = await updateAdminFooterColumn(actorEmail(req), paramId(req), req.body ?? {});
    res.json({ ok: true, column });
  } catch (error) {
    handleError(res, error);
  }
}

// Coupons
export async function adminListCouponsHandler(_req: AuthenticatedRequest, res: Response) {
  const coupons = await listAdminCoupons();
  res.json({ ok: true, coupons });
}

export async function adminCreateCouponHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const body = req.body ?? {};
    if (!body.code || !body.discountValue) {
      res.status(400).json({ error: "Coupon code and discount value are required." });
      return;
    }
    const discountType =
      body.discountType === DiscountType.FLAT ? DiscountType.FLAT : DiscountType.PERCENTAGE;
    const coupon = await createAdminCoupon(actorEmail(req), {
      ...body,
      discountType,
    });
    res.status(201).json({ ok: true, coupon });
  } catch (error) {
    handleError(res, error);
  }
}

export async function adminUpdateCouponHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const coupon = await updateAdminCoupon(actorEmail(req), paramId(req), req.body ?? {});
    res.json({ ok: true, coupon });
  } catch (error) {
    handleError(res, error);
  }
}

export async function adminDeleteCouponHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const result = await deleteAdminCoupon(actorEmail(req), paramId(req));
    res.json({ ok: true, ...result });
  } catch (error) {
    handleError(res, error);
  }
}

// Subscribers, Customers, Orders, Reviews
export async function adminListSubscribersHandler(_req: AuthenticatedRequest, res: Response) {
  const subscribers = await listAdminSubscribers();
  res.json({ ok: true, subscribers });
}

export async function adminListCustomersHandler(_req: AuthenticatedRequest, res: Response) {
  const customers = await listAdminCustomers();
  res.json({ ok: true, customers });
}

export async function adminListOrdersHandler(_req: AuthenticatedRequest, res: Response) {
  const orders = await listAdminOrders();
  res.json({ ok: true, orders });
}

export async function adminUpdateOrderHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const statusVal = String(req.body?.status ?? "");
    if (!Object.values(OrderStatus).includes(statusVal as OrderStatus)) {
      res.status(400).json({ error: "Valid order status is required." });
      return;
    }
    const order = await updateAdminOrderStatus(actorEmail(req), paramId(req), {
      status: statusVal as OrderStatus,
      trackingNumber: req.body?.trackingNumber,
      courierName: req.body?.courierName,
      notes: req.body?.notes,
    });
    res.json({ ok: true, order });
  } catch (error) {
    handleError(res, error);
  }
}

export async function adminListReviewsHandler(_req: AuthenticatedRequest, res: Response) {
  const reviews = await listAdminReviews();
  res.json({ ok: true, reviews });
}

export async function adminUpdateReviewHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const review = await updateAdminReviewApproval(
      actorEmail(req),
      paramId(req),
      Boolean(req.body?.isApproved)
    );
    res.json({ ok: true, review });
  } catch (error) {
    handleError(res, error);
  }
}

// S3 Media Storage
export async function adminMediaStatusHandler(_req: AuthenticatedRequest, res: Response) {
  res.json({ ok: true, ...getS3Status() });
}

export async function adminListMediaHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const prefix =
      typeof req.query.prefix === "string" ? req.query.prefix : undefined;
    const result = await listS3Objects(prefix);
    res.json({ ok: true, ...result });
  } catch (error) {
    handleError(res, error);
  }
}

export async function adminUploadMediaHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const body = req.body ?? {};
    if (!body.fileName || !body.contentType || !body.dataBase64) {
      res
        .status(400)
        .json({ error: "fileName, contentType, and dataBase64 are required." });
      return;
    }
    const uploaded = await uploadImageToS3({
      fileName: String(body.fileName),
      contentType: String(body.contentType),
      dataBase64: String(body.dataBase64),
      folder: body.folder ? String(body.folder) : "products",
      adminEmail: actorEmail(req),
    });
    res.status(201).json({ ok: true, ...uploaded });
  } catch (error) {
    handleError(res, error);
  }
}

export async function adminPresignMediaHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const body = req.body ?? {};
    if (!body.fileName || !body.contentType) {
      res.status(400).json({ error: "fileName and contentType are required." });
      return;
    }
    const result = await createS3PresignedUpload({
      fileName: String(body.fileName),
      contentType: String(body.contentType),
      folder: body.folder ? String(body.folder) : "products",
    });
    res.json({ ok: true, ...result });
  } catch (error) {
    handleError(res, error);
  }
}

export async function adminSyncLocalMediaHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const result = await syncLocalImagesToS3(actorEmail(req));
    res.json({ ok: true, ...result });
  } catch (error) {
    handleError(res, error);
  }
}

export async function adminDeleteMediaHandler(req: AuthenticatedRequest, res: Response) {
  try {
    const key = typeof req.body?.key === "string" ? req.body.key : "";
    const result = await deleteS3Object(key, actorEmail(req));
    res.json({ ok: true, ...result });
  } catch (error) {
    handleError(res, error);
  }
}
