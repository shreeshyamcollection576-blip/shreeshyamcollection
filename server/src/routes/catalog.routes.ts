import { Router } from "express";
import {
  getCategoriesHandler,
  getProductDetailHandler,
  getProductsHandler,
  getStorefrontCmsHandler,
  subscribeNewsletterHandler,
} from "../controllers/catalog.controller.js";

const router = Router();

router.get("/cms", getStorefrontCmsHandler);
router.get("/categories", getCategoriesHandler);
router.get("/products", getProductsHandler);
router.get("/products/:slug", getProductDetailHandler);
router.post("/newsletter/subscribe", subscribeNewsletterHandler);

export default router;
