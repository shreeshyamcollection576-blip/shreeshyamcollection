import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getServerApiUrls } from "@/services/apiClient";
import type { AuthUser } from "@/services/auth.service";
import type { Product } from "@/types/storefront";

export const SESSION_COOKIE_NAME = "ssc_session";
export const REFRESH_COOKIE_NAME = "ssc_refresh";

async function buildForwardCookieHeader(): Promise<string | null> {
  const cookieStore = await cookies();
  const parts: string[] = [];
  const access = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const refresh = cookieStore.get(REFRESH_COOKIE_NAME)?.value;
  if (access) parts.push(`${SESSION_COOKIE_NAME}=${access}`);
  if (refresh) parts.push(`${REFRESH_COOKIE_NAME}=${refresh}`);
  return parts.length > 0 ? parts.join("; ") : null;
}

async function fetchServerApi(path: string, cookieHeader: string): Promise<Response | null> {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  for (const baseUrl of getServerApiUrls()) {
    try {
      const res = await fetch(`${baseUrl}${normalizedPath}`, {
        method: "GET",
        headers: {
          Cookie: cookieHeader,
        },
        cache: "no-store",
      });
      return res;
    } catch {
      // Try next API base candidate (e.g. 127.0.0.1:5000 -> public API URL)
    }
  }
  return null;
}

export async function getServerUser(): Promise<AuthUser | null> {
  const cookieHeader = await buildForwardCookieHeader();
  if (!cookieHeader) return null;

  try {
    const res = await fetchServerApi("/auth/me", cookieHeader);
    if (!res || !res.ok) return null;
    const data = (await res.json()) as { user: AuthUser | null };
    return data.user ?? null;
  } catch {
    return null;
  }
}

export async function requireServerUser(
  redirectPath = "/login"
): Promise<AuthUser> {
  const user = await getServerUser();
  if (!user) {
    redirect(redirectPath);
  }
  return user;
}

export async function requireServerAdmin(): Promise<AuthUser> {
  const user = await getServerUser();
  if (!user) {
    redirect("/admin/login");
  }
  if (user.role !== "ADMIN") {
    redirect("/admin/login?error=forbidden");
  }
  return user;
}

export interface CustomerOrderRecord {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  subtotalPaise: number;
  discountPaise: number;
  shippingPaise: number;
  totalPaise: number;
  couponCode: string | null;
  courierName: string | null;
  trackingNumber: string | null;
  addressSnapshot: {
    fullName?: string;
    phone?: string;
    email?: string | null;
    line1?: string;
    line2?: string;
    landmark?: string;
    city?: string;
    state?: string;
    pincode?: string;
  } | null;
  createdAt: string;
  items: Array<{
    id: string;
    productTitle: string;
    size: string;
    colorName: string;
    imageUrl: string | null;
    quantity: number;
    lineTotalPaise: number;
    unitPricePaise?: number;
    productSlug?: string;
  }>;
  payments: Array<{
    status: string;
    metadata: { paymentModeLabel?: string; upiId?: string | null } | null;
  }>;
}

export interface CustomerSavedAddress {
  id: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  landmark: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export async function getServerCustomerAccountData(): Promise<{
  orders: CustomerOrderRecord[];
  addresses: CustomerSavedAddress[];
  recentlyViewed: Product[];
  recommendations: Product[];
}> {
  const cookieHeader = await buildForwardCookieHeader();
  if (!cookieHeader) {
    return { orders: [], addresses: [], recentlyViewed: [], recommendations: [] };
  }

  try {
    const [ordersRes, insightsRes] = await Promise.all([
      fetchServerApi("/orders/my", cookieHeader),
      fetchServerApi("/account/insights", cookieHeader),
    ]);

    const ordersData = ordersRes?.ok
      ? ((await ordersRes.json()) as {
          orders?: CustomerOrderRecord[];
          addresses?: CustomerSavedAddress[];
        })
      : {};
    const insightsData = insightsRes?.ok
      ? ((await insightsRes.json()) as {
          recentlyViewed?: Product[];
          recommendations?: Product[];
        })
      : {};

    return {
      orders: ordersData.orders ?? [],
      addresses: ordersData.addresses ?? [],
      recentlyViewed: insightsData.recentlyViewed ?? [],
      recommendations: insightsData.recommendations ?? [],
    };
  } catch {
    return { orders: [], addresses: [], recentlyViewed: [], recommendations: [] };
  }
}
