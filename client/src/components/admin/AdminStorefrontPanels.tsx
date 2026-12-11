"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Save, Trash2 } from "lucide-react";
import {
  adminApi,
  type AdminAnnouncementRow,
  type AdminBannerRow,
  type AdminFooterColumnRow,
  type AdminNavigationRow,
  type AdminSectionRow,
  type AdminSiteSettingsRow,
} from "@/services/admin.service";
import type { BannerSlot } from "@/types/cms";
import { S3ImageUploadField } from "./S3ImageUploadField";

const BANNER_SLOTS: Array<{ value: BannerSlot; label: string }> = [
  { value: "HERO_SLIDE", label: "Hero Carousel Slides" },
  { value: "FESTIVE_BANNER", label: "Festive Mid-Page Banner" },
  { value: "SAREE_SPOTLIGHT", label: "Saree Collection Spotlight" },
  { value: "KURTI_SPOTLIGHT", label: "Kurti Collection Spotlight" },
  { value: "INSTAGRAM_TILE", label: "Instagram Lookbook Tiles" },
];

export function AdminHeaderNavPanel({
  announcements,
  navigation,
  onRefresh,
  onNotify,
}: {
  announcements: AdminAnnouncementRow[];
  navigation: AdminNavigationRow[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [annText, setAnnText] = useState("");
  const [annLink, setAnnLink] = useState("");
  const [navLabel, setNavLabel] = useState("");
  const [navHref, setNavHref] = useState("/#trending-collections");
  const [navHighlight, setNavHighlight] = useState(false);

  const addAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annText.trim()) return;
    try {
      await adminApi.createAnnouncement({
        text: annText,
        linkUrl: annLink || null,
        sortOrder: announcements.length + 1,
      });
      setAnnText("");
      setAnnLink("");
      onNotify("Announcement added & live on storefront");
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed", true);
    }
  };

  const addNavLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!navLabel.trim() || !navHref.trim()) return;
    try {
      await adminApi.createNavigation({
        label: navLabel,
        href: navHref,
        isHighlighted: navHighlight,
        sortOrder: navigation.length + 1,
      });
      setNavLabel("");
      onNotify("Header link added");
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed", true);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Announcement Bar */}
      <div className="card-surface p-5 space-y-4">
        <div>
          <h3 className="font-serif text-lg font-semibold text-espresso">
            Top Announcement Bar
          </h3>
          <p className="text-xs text-muted">
            Controls the top espresso promo ticker (3 shown on desktop, rotating on mobile).
          </p>
        </div>

        <form onSubmit={addAnnouncement} className="space-y-2.5">
          <input
            required
            value={annText}
            onChange={(e) => setAnnText(e.target.value)}
            placeholder="e.g. FESTIVE FLASH SALE: EXTRA 15% OFF WITH CODE SHYAM15"
            className="w-full px-3 py-2 rounded-xl border border-hairline text-xs sm:text-sm"
          />
          <div className="flex gap-2">
            <input
              value={annLink}
              onChange={(e) => setAnnLink(e.target.value)}
              placeholder="Optional link (e.g. /#festive-collection)"
              className="flex-1 px-3 py-2 rounded-xl border border-hairline text-xs"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl btn-burgundy text-xs font-semibold uppercase"
            >
              Add Strip
            </button>
          </div>
        </form>

        <div className="divide-y divide-hairline">
          {announcements.map((a) => (
            <div key={a.id} className="py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-medium text-espresso truncate">{a.text}</p>
                {a.linkUrl && (
                  <p className="text-[11px] text-muted truncate">{a.linkUrl}</p>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    await adminApi.updateAnnouncement(a.id, { isActive: !a.isActive });
                    await onRefresh();
                  }}
                  className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${
                    a.isActive
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-gray-100 text-muted"
                  }`}
                >
                  {a.isActive ? "Active" : "Paused"}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await adminApi.deleteAnnouncement(a.id);
                    onNotify("Announcement deleted");
                    await onRefresh();
                  }}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Header Navigation Links */}
      <div className="card-surface p-5 space-y-4">
        <div>
          <h3 className="font-serif text-lg font-semibold text-espresso">
            Header Navigation Menu
          </h3>
          <p className="text-xs text-muted">
            Toggle visibility, highlight sale items, or add new top bar links.
          </p>
        </div>

        <form onSubmit={addNavLink} className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <input
              required
              value={navLabel}
              onChange={(e) => setNavLabel(e.target.value)}
              placeholder="Label (e.g. BRIDAL EDIT)"
              className="px-3 py-2 rounded-xl border border-hairline text-xs"
            />
            <input
              required
              value={navHref}
              onChange={(e) => setNavHref(e.target.value)}
              placeholder="Href (/#trending-collections)"
              className="px-3 py-2 rounded-xl border border-hairline text-xs"
            />
          </div>
          <div className="flex items-center justify-between">
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={navHighlight}
                onChange={(e) => setNavHighlight(e.target.checked)}
                className="accent-burgundy"
              />
              Highlight in Burgundy
            </label>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl btn-burgundy text-xs font-semibold uppercase"
            >
              Add Menu Link
            </button>
          </div>
        </form>

        <div className="divide-y divide-hairline">
          {navigation.map((n) => (
            <div key={n.id} className="py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p
                  className={`text-xs font-bold uppercase ${
                    n.isHighlighted ? "text-burgundy" : "text-espresso"
                  }`}
                >
                  {n.label}
                </p>
                <p className="text-[11px] text-muted truncate">{n.href}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    await adminApi.updateNavigation(n.id, {
                      isVisible: !n.isVisible,
                    });
                    await onRefresh();
                  }}
                  className="p-1.5 rounded hover:bg-ivory text-espresso"
                  title="Toggle visibility"
                >
                  {n.isVisible ? (
                    <Eye className="w-4 h-4 text-emerald-700" />
                  ) : (
                    <EyeOff className="w-4 h-4 text-muted" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await adminApi.deleteNavigation(n.id);
                    onNotify(`Removed "${n.label}"`);
                    await onRefresh();
                  }}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminBannersPanel({
  banners,
  onRefresh,
  onNotify,
}: {
  banners: AdminBannerRow[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [slotFilter, setSlotFilter] = useState<BannerSlot | "ALL">("ALL");
  const [title, setTitle] = useState("");
  const [badge, setBadge] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [ctaLabel, setCtaLabel] = useState("Shop Now");
  const [ctaHref, setCtaHref] = useState("#trending-collections");
  const [slot, setSlot] = useState<BannerSlot>("HERO_SLIDE");
  const [imageUrl, setImageUrl] = useState("/images/hero-royal-drape.jpg");

  const filtered =
    slotFilter === "ALL" ? banners : banners.filter((b) => b.slot === slotFilter);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminApi.createBanner({
        slot,
        badge: badge || null,
        title,
        subtitle: subtitle || null,
        ctaLabel: ctaLabel || null,
        ctaHref: ctaHref || null,
        imageUrl,
        sortOrder: filtered.length + 1,
      });
      setTitle("");
      setBadge("");
      setSubtitle("");
      onNotify("Banner saved & published");
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed", true);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="card-surface p-5 space-y-3">
        <h3 className="font-serif text-lg font-semibold text-espresso">
          Create Banner / Hero Slide / Lookbook Tile
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            value={slot}
            onChange={(e) => setSlot(e.target.value as BannerSlot)}
            className="px-3 py-2 rounded-xl border border-hairline text-xs"
          >
            {BANNER_SLOTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Banner Title *"
            className="px-3 py-2 rounded-xl border border-hairline text-xs"
          />
          <input
            value={badge}
            onChange={(e) => setBadge(e.target.value)}
            placeholder="Eyebrow Badge (optional)"
            className="px-3 py-2 rounded-xl border border-hairline text-xs"
          />
          <input
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="Subtitle copy"
            className="px-3 py-2 rounded-xl border border-hairline text-xs sm:col-span-3"
          />
          <div className="sm:col-span-3">
            <S3ImageUploadField
              label="Banner Image (Upload to S3 or Select Local)"
              value={imageUrl}
              folder="banners"
              onChange={setImageUrl}
              onNotify={onNotify}
            />
          </div>
          <input
            value={ctaLabel}
            onChange={(e) => setCtaLabel(e.target.value)}
            placeholder="CTA Label"
            className="px-3 py-2 rounded-xl border border-hairline text-xs"
          />
          <input
            value={ctaHref}
            onChange={(e) => setCtaHref(e.target.value)}
            placeholder="CTA Href (#new-arrivals)"
            className="px-3 py-2 rounded-xl border border-hairline text-xs"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl btn-burgundy text-xs font-semibold uppercase inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Publish Banner
          </button>
        </div>
      </form>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSlotFilter("ALL")}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
            slotFilter === "ALL"
              ? "bg-burgundy text-white border-burgundy"
              : "bg-white text-espresso border-hairline"
          }`}
        >
          All Slots ({banners.length})
        </button>
        {BANNER_SLOTS.map((s) => (
          <button
            key={s.value}
            type="button"
            onClick={() => setSlotFilter(s.value)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
              slotFilter === s.value
                ? "bg-burgundy text-white border-burgundy"
                : "bg-white text-espresso border-hairline"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((b) => (
          <div key={b.id} className="card-surface p-4 flex gap-4">
            <div className="relative w-24 h-28 rounded-xl overflow-hidden bg-ivory border border-hairline shrink-0">
              <Image
                src={b.imageUrl}
                alt={b.title}
                fill
                unoptimized
                className="object-cover"
              />
            </div>
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-burgundy">
                  {b.slot}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      await adminApi.updateBanner(b.id, { isActive: !b.isActive });
                      await onRefresh();
                    }}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      b.isActive
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-gray-100 text-muted"
                    }`}
                  >
                    {b.isActive ? "Live" : "Hidden"}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminApi.deleteBanner(b.id);
                      onNotify(`Deleted banner "${b.title}"`);
                      await onRefresh();
                    }}
                    className="p-1 text-red-600 hover:bg-red-50 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <p className="font-serif font-semibold text-sm text-espresso truncate">
                {b.title}
              </p>
              {b.subtitle && (
                <p className="text-xs text-muted line-clamp-2">{b.subtitle}</p>
              )}
              {b.ctaLabel && (
                <p className="text-[11px] text-espresso font-medium">
                  Button: {b.ctaLabel} → {b.ctaHref}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminLayoutThemePanel({
  sections,
  footerColumns,
  settings,
  onRefresh,
  onNotify,
}: {
  sections: AdminSectionRow[];
  footerColumns: AdminFooterColumnRow[];
  settings: AdminSiteSettingsRow | null;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [form, setForm] = useState<AdminSiteSettingsRow>(
    settings ?? {
      id: "default",
      brandName: "SHREE SHYAM",
      brandSubname: "COLLECTION",
      tagline: "Heritage Weaves. Eternal Grace.",
      footerBio: "",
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
      newsletterSubcopy: "",
      copyrightText: "© 2026 Shree Shyam Collection. All rights reserved.",
    }
  );
  const [savingSettings, setSavingSettings] = useState(false);

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await adminApi.updateSettings(
        form as unknown as Record<string, unknown>
      );
      onNotify("Global brand & theme settings updated live!");
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Save failed", true);
    } finally {
      setSavingSettings(false);
    }
  };

  const moveSection = async (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= sections.length) return;
    const current = sections[idx];
    const swap = sections[targetIdx];
    await Promise.all([
      adminApi.updateSection(current.id, { sortOrder: swap.sortOrder }),
      adminApi.updateSection(swap.id, { sortOrder: current.sortOrder }),
    ]);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Global Theme & Contact Settings */}
      <form onSubmit={saveSettings} className="card-surface p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-serif text-lg font-semibold text-espresso">
              Brand Identity, Theme Colors &amp; Store Rules
            </h3>
            <p className="text-xs text-muted">
              Changes reflect immediately across header, hero, trust bar, and footer.
            </p>
          </div>
          <button
            type="submit"
            disabled={savingSettings}
            className="px-5 py-2.5 rounded-xl btn-burgundy text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            {savingSettings ? "Saving..." : "Save Global Settings"}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold mb-1">Brand Main Name</label>
            <input
              value={form.brandName}
              onChange={(e) => setForm({ ...form, brandName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-hairline"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Brand Subname</label>
            <input
              value={form.brandSubname}
              onChange={(e) => setForm({ ...form, brandSubname: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-hairline"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Instagram Handle</label>
            <input
              value={form.instagramHandle}
              onChange={(e) => setForm({ ...form, instagramHandle: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-hairline"
            />
          </div>

          <div className="flex items-center gap-3">
            <input
              type="color"
              value={form.primaryColor}
              onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
              className="w-10 h-10 rounded-lg border border-hairline cursor-pointer"
            />
            <div>
              <label className="block font-semibold">Primary Burgundy</label>
              <span className="text-muted">{form.primaryColor}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={form.accentColor}
              onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
              className="w-10 h-10 rounded-lg border border-hairline cursor-pointer"
            />
            <div>
              <label className="block font-semibold">Champagne Gold</label>
              <span className="text-muted">{form.accentColor}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={form.backgroundColor}
              onChange={(e) =>
                setForm({ ...form, backgroundColor: e.target.value })
              }
              className="w-10 h-10 rounded-lg border border-hairline cursor-pointer"
            />
            <div>
              <label className="block font-semibold">Ivory Surface</label>
              <span className="text-muted">{form.backgroundColor}</span>
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1">Support Phone</label>
            <input
              value={form.supportPhone}
              onChange={(e) => setForm({ ...form, supportPhone: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-hairline"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Support Email</label>
            <input
              value={form.supportEmail}
              onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-hairline"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">
              Free Shipping Above (₹)
            </label>
            <input
              type="number"
              value={Math.round(form.freeShippingPaise / 100)}
              onChange={(e) =>
                setForm({
                  ...form,
                  freeShippingPaise: Math.max(0, Number(e.target.value)) * 100,
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-hairline"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold mb-1">Newsletter Headline</label>
            <input
              value={form.newsletterHeadline}
              onChange={(e) =>
                setForm({ ...form, newsletterHeadline: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-hairline"
            />
          </div>
          <div className="flex items-end pb-2">
            <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
              <input
                type="checkbox"
                checked={form.codEnabled}
                onChange={(e) => setForm({ ...form, codEnabled: e.target.checked })}
                className="accent-burgundy"
              />
              Enable Cash on Delivery (COD)
            </label>
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold mb-1">Boutique Address</label>
            <input
              value={form.storeAddress}
              onChange={(e) =>
                setForm({ ...form, storeAddress: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-hairline"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Copyright Line</label>
            <input
              value={form.copyrightText}
              onChange={(e) =>
                setForm({ ...form, copyrightText: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-hairline"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block font-semibold mb-1">Footer Brand Bio</label>
            <textarea
              rows={2}
              value={form.footerBio}
              onChange={(e) => setForm({ ...form, footerBio: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-hairline"
            />
          </div>
        </div>
      </form>

      {/* Homepage Sections Order & Visibility */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-surface p-5 space-y-3">
          <h3 className="font-serif text-lg font-semibold text-espresso">
            Homepage Section Manager
          </h3>
          <p className="text-xs text-muted">
            Show, hide, or reorder sections on your landing page.
          </p>
          <div className="divide-y divide-hairline">
            {sections.map((sec, idx) => (
              <div
                key={sec.id}
                className="py-2.5 flex items-center justify-between gap-2"
              >
                <div>
                  <p className="text-xs font-semibold text-espresso">
                    {idx + 1}. {sec.title}
                  </p>
                  <p className="text-[11px] text-muted">{sec.key}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveSection(idx, -1)}
                    className="p-1.5 rounded hover:bg-ivory disabled:opacity-30"
                    title="Move up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === sections.length - 1}
                    onClick={() => moveSection(idx, 1)}
                    className="p-1.5 rounded hover:bg-ivory disabled:opacity-30"
                    title="Move down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminApi.updateSection(sec.id, {
                        isVisible: !sec.isVisible,
                      });
                      onNotify(
                        `"${sec.title}" ${sec.isVisible ? "hidden" : "shown"}`
                      );
                      await onRefresh();
                    }}
                    className={`ml-1 px-2.5 py-1 rounded text-[10px] font-bold uppercase ${
                      sec.isVisible
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-gray-100 text-muted"
                    }`}
                  >
                    {sec.isVisible ? "Visible" : "Hidden"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer Columns */}
        <div className="card-surface p-5 space-y-3">
          <h3 className="font-serif text-lg font-semibold text-espresso">
            Footer Columns Control
          </h3>
          <p className="text-xs text-muted">
            Edit footer column headings, add or remove links, and toggle visibility.
          </p>
          <div className="space-y-4">
            {footerColumns.map((col) => (
              <FooterColumnEditor
                key={col.id}
                col={col}
                onRefresh={onRefresh}
                onNotify={onNotify}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function FooterColumnEditor({
  col,
  onRefresh,
  onNotify,
}: {
  col: AdminFooterColumnRow;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [heading, setHeading] = useState(col.heading);
  const [links, setLinks] = useState(col.linksJson);
  const [newLabel, setNewLabel] = useState("");
  const [newHref, setNewHref] = useState("/#trending-collections");

  const saveColumn = async (
    nextLinks = links,
    nextHeading = heading,
    isVisible = col.isVisible
  ) => {
    try {
      await adminApi.updateFooter(col.id, {
        heading: nextHeading,
        links: nextLinks,
        isVisible,
      });
      onNotify(`Saved footer column "${nextHeading}"`);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed", true);
    }
  };

  return (
    <div className="p-3.5 rounded-xl bg-ivory border border-hairline space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <input
          value={heading}
          onChange={(e) => setHeading(e.target.value)}
          onBlur={() => {
            if (heading.trim() && heading !== col.heading) {
              void saveColumn(links, heading, col.isVisible);
            }
          }}
          className="font-serif font-semibold text-sm text-espresso bg-white px-2.5 py-1 rounded-lg border border-hairline flex-1"
        />
        <button
          type="button"
          onClick={() => void saveColumn(links, heading, !col.isVisible)}
          className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${
            col.isVisible
              ? "bg-emerald-50 text-emerald-700"
              : "bg-gray-100 text-muted"
          }`}
        >
          {col.isVisible ? "Visible" : "Hidden"}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {links.map((l, idx) => (
          <span
            key={`${l.label}-${idx}`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-hairline text-[11px] text-espresso"
          >
            <span>{l.label}</span>
            <button
              type="button"
              onClick={() => {
                const next = links.filter((_, i) => i !== idx);
                setLinks(next);
                void saveColumn(next, heading, col.isVisible);
              }}
              className="text-red-500 hover:text-red-700 font-bold"
              title="Remove link"
            >
              ×
            </button>
          </span>
        ))}
      </div>

      <div className="flex gap-1.5">
        <input
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          placeholder="New link label"
          className="flex-1 px-2.5 py-1.5 rounded-lg border border-hairline bg-white text-xs"
        />
        <input
          value={newHref}
          onChange={(e) => setNewHref(e.target.value)}
          placeholder="/#section"
          className="flex-1 px-2.5 py-1.5 rounded-lg border border-hairline bg-white text-xs"
        />
        <button
          type="button"
          onClick={() => {
            if (!newLabel.trim()) return;
            const next = [
              ...links,
              { label: newLabel.trim(), href: newHref.trim() || "/" },
            ];
            setLinks(next);
            setNewLabel("");
            void saveColumn(next, heading, col.isVisible);
          }}
          className="px-3 py-1.5 rounded-lg btn-burgundy text-[11px] font-semibold"
        >
          Add
        </button>
      </div>
    </div>
  );
}
