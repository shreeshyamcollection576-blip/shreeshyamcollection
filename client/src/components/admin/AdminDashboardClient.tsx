"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CloudUpload,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Megaphone,
  Package,
  Paintbrush,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Tag,
} from "lucide-react";
import type { AuthUser } from "@/services/auth.service";
import {
  adminApi,
  type AdminAnnouncementRow,
  type AdminBannerRow,
  type AdminCategoryRow,
  type AdminCouponRow,
  type AdminCustomerRow,
  type AdminFooterColumnRow,
  type AdminNavigationRow,
  type AdminOrderRow,
  type AdminOverviewPayload,
  type AdminProductRow,
  type AdminReviewRow,
  type AdminSectionRow,
  type AdminSiteSettingsRow,
  type AdminSubscriberRow,
} from "@/services/admin.service";
import { useStorefront } from "@/context/StorefrontContext";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { BrandLogo } from "@/components/ui/BrandLogo";
import {
  AdminCategoriesPanel,
  AdminProductsPanel,
} from "./AdminCatalogPanels";
import {
  AdminBannersPanel,
  AdminHeaderNavPanel,
  AdminLayoutThemePanel,
} from "./AdminStorefrontPanels";
import {
  AdminCouponsSubscribersPanel,
  AdminOrdersCustomersPanel,
} from "./AdminOperationsPanels";
import { AdminMediaS3Panel } from "./AdminMediaS3Panel";

type AdminTab =
  | "overview"
  | "products"
  | "categories"
  | "media"
  | "header"
  | "banners"
  | "layout"
  | "coupons"
  | "orders";

const NAV_TABS: Array<{
  id: AdminTab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "products", label: "Products & Stock", icon: Package },
  { id: "categories", label: "Categories", icon: Layers },
  { id: "media", label: "Media & S3 Bucket", icon: CloudUpload },
  { id: "header", label: "Header & Ticker", icon: Megaphone },
  { id: "banners", label: "Banners & Hero", icon: ImageIcon },
  { id: "layout", label: "Sections, Footer & Theme", icon: Paintbrush },
  { id: "coupons", label: "Coupons & Circle", icon: Tag },
  { id: "orders", label: "Orders, Users & Reviews", icon: ShoppingBag },
];

async function fetchAdminBundle() {
  return Promise.all([
    adminApi.getOverview(),
    adminApi.listProducts(),
    adminApi.listCategories(),
    adminApi.getSettings(),
    adminApi.listAnnouncements(),
    adminApi.listNavigation(),
    adminApi.listBanners(),
    adminApi.listSections(),
    adminApi.listFooter(),
    adminApi.listCoupons(),
    adminApi.listSubscribers(),
    adminApi.listCustomers(),
    adminApi.listOrders(),
    adminApi.listReviews(),
  ]);
}

export function AdminDashboardClient({ admin }: { admin: AuthUser }) {
  const { refreshCms } = useStorefront();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ text: string; isError?: boolean } | null>(
    null
  );

  const [overview, setOverview] = useState<AdminOverviewPayload | null>(null);
  const [products, setProducts] = useState<AdminProductRow[]>([]);
  const [categories, setCategories] = useState<AdminCategoryRow[]>([]);
  const [settings, setSettings] = useState<AdminSiteSettingsRow | null>(null);
  const [announcements, setAnnouncements] = useState<AdminAnnouncementRow[]>([]);
  const [navigation, setNavigation] = useState<AdminNavigationRow[]>([]);
  const [banners, setBanners] = useState<AdminBannerRow[]>([]);
  const [sections, setSections] = useState<AdminSectionRow[]>([]);
  const [footerColumns, setFooterColumns] = useState<AdminFooterColumnRow[]>([]);
  const [coupons, setCoupons] = useState<AdminCouponRow[]>([]);
  const [subscribers, setSubscribers] = useState<AdminSubscriberRow[]>([]);
  const [customers, setCustomers] = useState<AdminCustomerRow[]>([]);
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [reviews, setReviews] = useState<AdminReviewRow[]>([]);

  const notify = useCallback((text: string, isError = false) => {
    setToast({ text, isError });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const applyBundle = useCallback(
    (bundle: Awaited<ReturnType<typeof fetchAdminBundle>>) => {
      const [
        ov,
        prods,
        cats,
        sett,
        anns,
        navs,
        bans,
        secs,
        foot,
        coups,
        subs,
        custs,
        ords,
        revs,
      ] = bundle;

      setOverview({
        kpis: ov.kpis,
        lowStockItems: ov.lowStockItems,
        recentLogs: ov.recentLogs,
      });
      setProducts(prods.products);
      setCategories(cats.categories);
      setSettings(sett.settings);
      setAnnouncements(anns.announcements);
      setNavigation(navs.navigation);
      setBanners(bans.banners);
      setSections(secs.sections);
      setFooterColumns(foot.columns);
      setCoupons(coups.coupons);
      setSubscribers(subs.subscribers);
      setCustomers(custs.customers);
      setOrders(ords.orders);
      setReviews(revs.reviews);
    },
    []
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const bundle = await fetchAdminBundle();
      applyBundle(bundle);
      await refreshCms();
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to load admin data",
        true
      );
    } finally {
      setLoading(false);
    }
  }, [applyBundle, notify, refreshCms]);

  useEffect(() => {
    let active = true;
    fetchAdminBundle()
      .then((bundle) => {
        if (active) applyBundle(bundle);
      })
      .catch((err) => {
        if (active) {
          notify(
            err instanceof Error ? err.message : "Failed to load admin data",
            true
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyBundle, notify]);

  const activeNav = NAV_TABS.find((t) => t.id === tab);

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-ivory">
      {/* Full-Height Left Espresso Sidebar */}
      <aside className="w-full lg:w-64 xl:w-72 shrink-0 bg-espresso text-ivory flex flex-col border-b lg:border-b-0 lg:border-r border-champagne/20">
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-2">
          <BrandLogo variant="light" compact />
        </div>

        <nav
          className="flex lg:flex-col gap-1 p-3 overflow-x-auto lg:overflow-x-visible flex-1"
          aria-label="Admin Navigation"
        >
          {NAV_TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? "bg-burgundy text-white shadow-sm"
                    : "text-ivory/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0 text-champagne" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:block p-4 pb-14 border-t border-white/10 space-y-3 text-xs">
          <div className="flex items-center gap-2 text-champagne font-semibold">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span className="truncate">{admin.name ?? admin.email}</span>
          </div>
          <div className="flex items-center gap-2">
            <LogoutButton redirectTo="/admin/login" />
          </div>
        </div>
      </aside>

      {/* Main Full-Width Edge-to-Edge Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sleek Sticky Top Bar */}
        <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 bg-white/95 backdrop-blur-md border-b border-hairline flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <h1 className="font-serif text-lg sm:text-xl font-semibold text-espresso truncate">
              {activeNav?.label ?? "Admin Studio"}
            </h1>
            <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full bg-ivory border border-champagne/40 text-[10px] font-bold uppercase tracking-wider text-burgundy">
              360° Live Control
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void loadAll()}
              className="px-3 py-1.5 rounded-lg border border-hairline bg-white hover:bg-ivory text-espresso text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Sync DB</span>
            </button>
            <Link
              href="/"
              target="_blank"
              className="px-3.5 py-1.5 rounded-lg btn-burgundy text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5"
            >
              <span>Live Storefront</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <div className="lg:hidden">
              <LogoutButton redirectTo="/admin/login" />
            </div>
          </div>
        </header>

        {/* Fluid Workspace Body */}
        <div className="p-4 sm:p-6 flex-1 space-y-5">
          {toast && (
            <div
              className={`px-4 py-3 rounded-xl border text-xs font-semibold shadow-sm ${
                toast.isError
                  ? "bg-red-50 border-red-200 text-red-700"
                  : "bg-emerald-50 border-emerald-200 text-emerald-800"
              }`}
            >
              {toast.text}
            </div>
          )}

          {tab === "overview" && overview && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  {
                    label: "Active Products",
                    value: `${overview.kpis.activeProductsCount} / ${overview.kpis.productsCount}`,
                  },
                  {
                    label: "Live Banners",
                    value: String(overview.kpis.activeBannersCount),
                  },
                  {
                    label: "Orders / Revenue",
                    value: `₹${Math.round(overview.kpis.revenuePaise / 100).toLocaleString("en-IN")}`,
                  },
                  {
                    label: "Subscribers",
                    value: String(overview.kpis.subscribersCount),
                  },
                ].map((card) => (
                  <div key={card.label} className="card-surface p-4 space-y-1">
                    <p className="text-[11px] uppercase tracking-wider text-muted font-semibold">
                      {card.label}
                    </p>
                    <p className="font-serif text-2xl font-bold text-espresso tabular-nums">
                      {card.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="card-surface p-5 space-y-3">
                  <div className="flex items-center gap-2 text-espresso">
                    <AlertTriangle className="w-4 h-4 text-burgundy" />
                    <h2 className="font-serif text-lg font-semibold">
                      Low Stock Variants ({overview.lowStockItems.length})
                    </h2>
                  </div>
                  {overview.lowStockItems.length === 0 ? (
                    <p className="text-xs text-muted">
                      All active variants are well stocked above threshold.
                    </p>
                  ) : (
                    <div className="divide-y divide-hairline">
                      {overview.lowStockItems.map((item) => (
                        <div
                          key={item.variantId}
                          className="py-2 flex items-center justify-between text-xs"
                        >
                          <div>
                            <p className="font-semibold text-espresso">
                              {item.productTitle}
                            </p>
                            <p className="text-muted">
                              {item.size} · {item.colorName} ({item.sku})
                            </p>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-red-100 text-red-700 font-bold">
                            {item.stockQty} left
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="card-surface p-5 space-y-3">
                  <h2 className="font-serif text-lg font-semibold text-espresso">
                    Recent Admin Audit Trail
                  </h2>
                  {overview.recentLogs.length === 0 ? (
                    <p className="text-xs text-muted">
                      Your product, banner, header, and footer edits will log here automatically.
                    </p>
                  ) : (
                    <div className="divide-y divide-hairline max-h-[260px] overflow-y-auto">
                      {overview.recentLogs.map((log) => (
                        <div key={log.id} className="py-2 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-burgundy">
                              {log.action} {log.entity}
                            </span>
                            <span className="text-[11px] text-muted">
                              {new Date(log.createdAt).toLocaleTimeString("en-IN", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                          <p className="text-espresso">{log.summary}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === "products" && (
            <AdminProductsPanel
              products={products}
              categories={categories}
              onRefresh={loadAll}
              onNotify={notify}
            />
          )}

          {tab === "categories" && (
            <AdminCategoriesPanel
              categories={categories}
              onRefresh={loadAll}
              onNotify={notify}
            />
          )}

          {tab === "media" && (
            <AdminMediaS3Panel onRefresh={loadAll} onNotify={notify} />
          )}

          {tab === "header" && (
            <AdminHeaderNavPanel
              announcements={announcements}
              navigation={navigation}
              onRefresh={loadAll}
              onNotify={notify}
            />
          )}

          {tab === "banners" && (
            <AdminBannersPanel
              banners={banners}
              onRefresh={loadAll}
              onNotify={notify}
            />
          )}

          {tab === "layout" && (
            <AdminLayoutThemePanel
              sections={sections}
              footerColumns={footerColumns}
              settings={settings}
              onRefresh={loadAll}
              onNotify={notify}
            />
          )}

          {tab === "coupons" && (
            <AdminCouponsSubscribersPanel
              coupons={coupons}
              subscribers={subscribers}
              onRefresh={loadAll}
              onNotify={notify}
            />
          )}

          {tab === "orders" && (
            <AdminOrdersCustomersPanel
              orders={orders}
              customers={customers}
              reviews={reviews}
              onRefresh={loadAll}
              onNotify={notify}
            />
          )}
        </div>
      </div>
    </div>
  );
}
