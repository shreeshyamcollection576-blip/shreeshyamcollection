import { API_BASE_URL, apiRequest, getServerApiUrls } from "./apiClient";
import type { CategoryTile, Product } from "@/types/storefront";
import type { PublicCmsPayload } from "@/types/cms";
import { CATEGORY_TILES, MOCK_PRODUCTS } from "@/data/mockCatalog";
import { DEFAULT_CMS } from "@/data/defaultCms";

export interface ProductDetailPayload extends Product {
  description: string;
  careInstructions?: string | null;
  images: Array<{ id: string; url: string; altText?: string | null; isPrimary: boolean }>;
  variants: Array<{
    id: string;
    sku: string;
    size: string;
    colorName: string;
    colorHex: string;
    stockQty: number;
  }>;
  reviews: Array<{
    id: string;
    rating: number;
    title?: string | null;
    comment: string;
    userName: string;
    createdAt: string;
  }>;
}

async function fetchCatalogApi(path: string): Promise<Response | null> {
  const candidates =
    typeof window === "undefined" ? getServerApiUrls() : [API_BASE_URL];
  for (const base of candidates) {
    try {
      return await fetch(`${base}${path}`, { cache: "no-store" });
    } catch {
      // Fall back to next candidate
    }
  }
  return null;
}

export async function fetchCmsFromApi(): Promise<PublicCmsPayload> {
  try {
    const res = await fetchCatalogApi("/cms");
    if (!res || !res.ok) return DEFAULT_CMS;
    const data = (await res.json()) as { ok?: boolean; cms?: PublicCmsPayload };
    if (data.ok && data.cms) {
      return data.cms;
    }
    return DEFAULT_CMS;
  } catch {
    return DEFAULT_CMS;
  }
}

export async function fetchProductBySlugFromApi(
  slug: string
): Promise<ProductDetailPayload | null> {
  try {
    const res = await fetchCatalogApi(
      `/products/${encodeURIComponent(slug)}`
    );
    if (!res || !res.ok) return null;
    const data = (await res.json()) as {
      ok?: boolean;
      product?: ProductDetailPayload;
    };
    return data.ok && data.product ? data.product : null;
  } catch {
    return null;
  }
}

interface ApiCategory {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  productCount: number;
}

export async function fetchProductsFromApi(query?: string): Promise<Product[]> {
  try {
    const qs = query ? `?q=${encodeURIComponent(query)}` : "";
    const res = await fetch(`${API_BASE_URL}/products${qs}`, {
      cache: "no-store",
    });
    if (!res.ok) return MOCK_PRODUCTS;
    const data = (await res.json()) as { ok?: boolean; products?: Product[] };
    if (data.ok && Array.isArray(data.products) && data.products.length > 0) {
      return data.products;
    }
    return query ? [] : MOCK_PRODUCTS;
  } catch {
    return MOCK_PRODUCTS;
  }
}

export async function fetchCategoriesFromApi(): Promise<CategoryTile[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/categories`, {
      cache: "no-store",
    });
    if (!res.ok) return CATEGORY_TILES;
    const data = (await res.json()) as {
      ok?: boolean;
      categories?: ApiCategory[];
    };
    if (
      data.ok &&
      Array.isArray(data.categories) &&
      data.categories.length > 0
    ) {
      return data.categories.map((cat) => ({
        id: `cat-${cat.id}`,
        slug: cat.slug as CategoryTile["slug"],
        title: cat.name,
        itemCount: `${cat.productCount} ${
          cat.productCount === 1 ? "Style" : "Styles"
        }`,
        href:
          cat.slug === "sarees"
            ? "#saree-collection"
            : cat.slug === "kurtis"
            ? "#kurti-collection"
            : cat.slug === "lehengas"
            ? "#festive-collection"
            : "#trending-collections",
        image: cat.imageUrl ?? "/images/cat-sarees.jpg",
      }));
    }
    return CATEGORY_TILES;
  } catch {
    return CATEGORY_TILES;
  }
}

export async function subscribeNewsletterRequest(
  email: string,
  source = "homepage"
): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>("/newsletter/subscribe", {
    method: "POST",
    body: JSON.stringify({ email, source }),
  });
}

export async function subscribePhoneOfferRequest(
  phone: string,
  source = "welcome_popup"
): Promise<{ ok: boolean; couponCode?: string }> {
  return apiRequest<{ ok: boolean; couponCode?: string }>(
    "/newsletter/subscribe",
    {
      method: "POST",
      body: JSON.stringify({ phone, source }),
    }
  );
}
