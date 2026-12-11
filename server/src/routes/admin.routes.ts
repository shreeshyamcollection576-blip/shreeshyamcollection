import { Router } from "express";
import {
  adminCreateAnnouncementHandler,
  adminCreateBannerHandler,
  adminCreateCategoryHandler,
  adminCreateCouponHandler,
  adminCreateNavigationHandler,
  adminCreateProductHandler,
  adminDeleteAnnouncementHandler,
  adminDeleteBannerHandler,
  adminDeleteCategoryHandler,
  adminDeleteCouponHandler,
  adminDeleteNavigationHandler,
  adminDeleteProductHandler,
  adminGetSettingsHandler,
  adminListAnnouncementsHandler,
  adminListBannersHandler,
  adminListCategoriesHandler,
  adminListCouponsHandler,
  adminListCustomersHandler,
  adminListFooterHandler,
  adminListMediaHandler,
  adminListNavigationHandler,
  adminListOrdersHandler,
  adminListProductsHandler,
  adminListReviewsHandler,
  adminListSectionsHandler,
  adminListSubscribersHandler,
  adminMediaStatusHandler,
  adminOverviewHandler,
  adminPresignMediaHandler,
  adminSyncLocalMediaHandler,
  adminUpdateAnnouncementHandler,
  adminUpdateBannerHandler,
  adminUpdateCategoryHandler,
  adminUpdateCouponHandler,
  adminUpdateFooterHandler,
  adminUpdateNavigationHandler,
  adminUpdateOrderHandler,
  adminUpdateProductHandler,
  adminUpdateReviewHandler,
  adminUpdateSectionHandler,
  adminUpdateSettingsHandler,
  adminUploadMediaHandler,
  adminDeleteMediaHandler,
} from "../controllers/admin.controller.js";

const router = Router();

router.get("/overview", adminOverviewHandler);

// Products
router.get("/products", adminListProductsHandler);
router.post("/products", adminCreateProductHandler);
router.patch("/products/:id", adminUpdateProductHandler);
router.delete("/products/:id", adminDeleteProductHandler);

// Categories
router.get("/categories", adminListCategoriesHandler);
router.post("/categories", adminCreateCategoryHandler);
router.patch("/categories/:id", adminUpdateCategoryHandler);
router.delete("/categories/:id", adminDeleteCategoryHandler);

// 360 CMS
router.get("/cms/settings", adminGetSettingsHandler);
router.patch("/cms/settings", adminUpdateSettingsHandler);

router.get("/cms/announcements", adminListAnnouncementsHandler);
router.post("/cms/announcements", adminCreateAnnouncementHandler);
router.patch("/cms/announcements/:id", adminUpdateAnnouncementHandler);
router.delete("/cms/announcements/:id", adminDeleteAnnouncementHandler);

router.get("/cms/navigation", adminListNavigationHandler);
router.post("/cms/navigation", adminCreateNavigationHandler);
router.patch("/cms/navigation/:id", adminUpdateNavigationHandler);
router.delete("/cms/navigation/:id", adminDeleteNavigationHandler);

router.get("/cms/banners", adminListBannersHandler);
router.post("/cms/banners", adminCreateBannerHandler);
router.patch("/cms/banners/:id", adminUpdateBannerHandler);
router.delete("/cms/banners/:id", adminDeleteBannerHandler);

router.get("/cms/sections", adminListSectionsHandler);
router.patch("/cms/sections/:id", adminUpdateSectionHandler);

router.get("/cms/footer", adminListFooterHandler);
router.patch("/cms/footer/:id", adminUpdateFooterHandler);

// Coupons & Subscribers
router.get("/coupons", adminListCouponsHandler);
router.post("/coupons", adminCreateCouponHandler);
router.patch("/coupons/:id", adminUpdateCouponHandler);
router.delete("/coupons/:id", adminDeleteCouponHandler);

router.get("/newsletter", adminListSubscribersHandler);

// Orders, Customers & Reviews
router.get("/customers", adminListCustomersHandler);
router.get("/orders", adminListOrdersHandler);
router.patch("/orders/:id", adminUpdateOrderHandler);
router.get("/reviews", adminListReviewsHandler);
router.patch("/reviews/:id", adminUpdateReviewHandler);

// S3 Media Bucket
router.get("/media/status", adminMediaStatusHandler);
router.get("/media", adminListMediaHandler);
router.post("/media/upload", adminUploadMediaHandler);
router.post("/media/presign", adminPresignMediaHandler);
router.post("/media/sync-local", adminSyncLocalMediaHandler);
router.delete("/media", adminDeleteMediaHandler);

export default router;
