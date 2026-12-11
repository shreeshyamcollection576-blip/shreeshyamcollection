import type { Request, Response } from "express";
import {
  getProductBySlug,
  listCatalogProducts,
  listTopCategories,
  subscribePhoneToCircle,
  subscribeToNewsletter,
} from "../services/catalog.service.js";
import { getPublicStorefrontCms } from "../services/cms.service.js";

export async function getStorefrontCmsHandler(_req: Request, res: Response) {
  const cms = await getPublicStorefrontCms();
  res.json({ ok: true, cms });
}

export async function getCategoriesHandler(_req: Request, res: Response) {
  const categories = await listTopCategories();
  res.json({ ok: true, categories });
}

export async function getProductsHandler(req: Request, res: Response) {
  const category =
    typeof req.query.category === "string" ? req.query.category : undefined;
  const q = typeof req.query.q === "string" ? req.query.q : undefined;
  const isNew = req.query.new === "true";
  const isBestseller = req.query.bestseller === "true";
  const isTrending = req.query.trending === "true";

  const products = await listCatalogProducts({
    category,
    q,
    isNew,
    isBestseller,
    isTrending,
  });

  res.json({ ok: true, products });
}

export async function getProductDetailHandler(req: Request, res: Response) {
  const slug = typeof req.params.slug === "string" ? req.params.slug : "";
  const product = await getProductBySlug(slug);

  if (!product) {
    res.status(404).json({ error: "Product not found." });
    return;
  }

  res.json({ ok: true, product });
}

export async function subscribeNewsletterHandler(req: Request, res: Response) {
  const body = (req.body ?? {}) as {
    email?: unknown;
    phone?: unknown;
    source?: unknown;
  };
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const rawPhone = typeof body.phone === "string" ? body.phone.trim() : "";
  const source = typeof body.source === "string" ? body.source : "homepage";

  if (rawPhone) {
    const digits = rawPhone.replace(/\D/g, "").slice(-10);
    if (!/^[6-9]\d{9}$/.test(digits)) {
      res
        .status(400)
        .json({ error: "Please enter a valid 10-digit Indian mobile number." });
      return;
    }

    const subscriber = await subscribePhoneToCircle(digits, source);
    res.json({
      ok: true,
      couponCode: "SHYAM10",
      subscriber: { id: subscriber.id, phone: subscriber.phone },
    });
    return;
  }

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: "Please enter a valid email address." });
    return;
  }

  const subscriber = await subscribeToNewsletter(email, source);
  res.json({
    ok: true,
    subscriber: { id: subscriber.id, email: subscriber.email },
  });
}
