"use client";

import { useState } from "react";
import Image from "next/image";
import { Edit3, Plus, Search, Trash2, X } from "lucide-react";
import {
  adminApi,
  type AdminCategoryRow,
  type AdminProductRow,
  type AdminVariantRow,
} from "@/services/admin.service";
import { BOUTIQUE_IMAGE_OPTIONS } from "./imageOptions";
import { S3ImageUploadField } from "./S3ImageUploadField";

interface CatalogPanelProps {
  products: AdminProductRow[];
  categories: AdminCategoryRow[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}

const EMPTY_PRODUCT_FORM = {
  id: "",
  title: "",
  slug: "",
  description: "",
  fabric: "Pure Silk",
  careInstructions: "Dry clean only",
  categoryId: "",
  priceRupees: 2999,
  mrpRupees: 3999,
  imageUrl: "/images/prod-saree-burgundy.jpg",
  secondaryImageUrl: "",
  isNew: true,
  isBestseller: false,
  isTrending: true,
  isFeatured: false,
  isActive: true,
  variants: [
    {
      sku: "",
      size: "Free Size",
      colorName: "Royal Burgundy",
      colorHex: "#641E32",
      stockQty: 15,
    },
  ] as AdminVariantRow[],
};

export function AdminProductsPanel({
  products,
  categories,
  onRefresh,
  onNotify,
}: CatalogPanelProps) {
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_PRODUCT_FORM);

  const filtered = products.filter((p) => {
    const matchesCat = catFilter === "all" || p.categoryId === catFilter;
    const matchesQuery =
      !search.trim() ||
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.slug.toLowerCase().includes(search.toLowerCase()) ||
      (p.fabric ?? "").toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesQuery;
  });

  const openCreate = () => {
    setForm({
      ...EMPTY_PRODUCT_FORM,
      categoryId: categories[0]?.id ?? "",
      variants: [
        {
          sku: "",
          size: "Free Size",
          colorName: "Royal Burgundy",
          colorHex: "#641E32",
          stockQty: 15,
        },
      ],
    });
    setModalOpen(true);
  };

  const openEdit = (p: AdminProductRow) => {
    setForm({
      id: p.id,
      title: p.title,
      slug: p.slug,
      description: p.description,
      fabric: p.fabric ?? "",
      careInstructions: p.careInstructions ?? "",
      categoryId: p.categoryId,
      priceRupees: p.priceRupees,
      mrpRupees: p.mrpRupees,
      imageUrl: p.imageUrl,
      secondaryImageUrl: p.secondaryImageUrl ?? "",
      isNew: p.isNew,
      isBestseller: p.isBestseller,
      isTrending: p.isTrending,
      isFeatured: p.isFeatured,
      isActive: p.isActive,
      variants:
        p.variants.length > 0
          ? p.variants
          : [
              {
                sku: "",
                size: "Free Size",
                colorName: "Royal Burgundy",
                colorHex: "#641E32",
                stockQty: 10,
              },
            ],
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        slug: form.slug || undefined,
        description: form.description || form.title,
        fabric: form.fabric,
        careInstructions: form.careInstructions,
        categoryId: form.categoryId,
        priceRupees: Number(form.priceRupees),
        mrpRupees: Number(form.mrpRupees),
        imageUrl: form.imageUrl,
        secondaryImageUrl: form.secondaryImageUrl,
        isNew: form.isNew,
        isBestseller: form.isBestseller,
        isTrending: form.isTrending,
        isFeatured: form.isFeatured,
        isActive: form.isActive,
        variants: form.variants,
      };
      if (form.id) {
        await adminApi.updateProduct(form.id, payload);
        onNotify(`Updated "${form.title}"`);
      } else {
        await adminApi.createProduct(payload);
        onNotify(`Created "${form.title}"`);
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Failed to save product",
        true
      );
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggle = async (
    p: AdminProductRow,
    field: "isActive" | "isNew" | "isBestseller" | "isTrending"
  ) => {
    try {
      await adminApi.updateProduct(p.id, { [field]: !p[field] });
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Toggle failed", true);
    }
  };

  const handleDelete = async (p: AdminProductRow) => {
    try {
      const res = await adminApi.deleteProduct(p.id);
      onNotify(
        res.archived
          ? `"${p.title}" archived (has order history)`
          : `Deleted "${p.title}"`
      );
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Delete failed", true);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search sarees, kurtis, SKU fabric..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-hairline bg-white text-sm text-espresso focus:outline-none focus:border-burgundy"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-hairline bg-white text-sm text-espresso"
          >
            <option value="all">All Categories ({products.length})</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c._count.products})
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="px-4 py-2.5 rounded-xl btn-burgundy text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Product
        </button>
      </div>

      <div className="card-surface overflow-x-auto">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-ivory border-b border-hairline text-[11px] uppercase tracking-wider text-muted">
            <tr>
              <th className="py-3 px-4">Product</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Price / MRP</th>
              <th className="py-3 px-4">Stock</th>
              <th className="py-3 px-4">Flags</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {filtered.map((p) => (
              <tr key={p.id} className="hover:bg-ivory/40">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3">
                    <div className="relative w-11 h-14 rounded-lg overflow-hidden bg-ivory border border-hairline shrink-0">
                      <Image
                        src={p.imageUrl}
                        alt={p.title}
                        fill
                        unoptimized
                        className="object-cover object-top"
                      />
                    </div>
                    <div>
                      <p className="font-semibold text-espresso">{p.title}</p>
                      <p className="text-[11px] text-muted">{p.fabric ?? "Ethnic Couture"}</p>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-4 text-xs text-espresso">
                  {p.category.name}
                </td>
                <td className="py-3 px-4 tabular-nums">
                  <span className="font-bold text-espresso">
                    ₹{p.priceRupees.toLocaleString("en-IN")}
                  </span>
                  {p.mrpRupees > p.priceRupees && (
                    <span className="block text-[11px] text-muted line-through">
                      ₹{p.mrpRupees.toLocaleString("en-IN")}
                    </span>
                  )}
                </td>
                <td className="py-3 px-4 text-xs tabular-nums">
                  <span
                    className={`px-2 py-0.5 rounded-full font-semibold ${
                      p.totalStock <= 5
                        ? "bg-red-100 text-red-700"
                        : "bg-emerald-50 text-emerald-700"
                    }`}
                  >
                    {p.totalStock} units ({p.variants.length} var)
                  </span>
                </td>
                <td className="py-3 px-4">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ["isActive", "Live"],
                        ["isNew", "New"],
                        ["isBestseller", "Best"],
                        ["isTrending", "Trend"],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleQuickToggle(p, key)}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border cursor-pointer ${
                          p[key]
                            ? "bg-burgundy text-white border-burgundy"
                            : "bg-white text-muted border-hairline"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </td>
                <td className="py-3 px-4 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="p-2 rounded-lg text-espresso hover:bg-ivory inline-flex"
                    title="Edit product"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p)}
                    className="p-2 rounded-lg text-red-600 hover:bg-red-50 inline-flex"
                    title="Delete product"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-espresso/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-hairline shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-hairline flex items-center justify-between sticky top-0 bg-white z-10">
              <h3 className="font-serif text-xl font-semibold text-espresso">
                {form.id ? "Edit Product" : "Add New Ethnic Product"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-ivory text-muted"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-espresso mb-1">
                    Product Title *
                  </label>
                  <input
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-hairline"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-espresso mb-1">
                    Category *
                  </label>
                  <select
                    required
                    value={form.categoryId}
                    onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-hairline"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-espresso mb-1">
                    Selling Price (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={form.priceRupees}
                    onChange={(e) =>
                      setForm({ ...form, priceRupees: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-hairline"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-espresso mb-1">
                    MRP (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={form.mrpRupees}
                    onChange={(e) =>
                      setForm({ ...form, mrpRupees: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-hairline"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-espresso mb-1">
                    Fabric / Craft
                  </label>
                  <input
                    value={form.fabric}
                    onChange={(e) => setForm({ ...form, fabric: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-hairline"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-espresso mb-1">
                    URL Slug (auto if blank)
                  </label>
                  <input
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-hairline"
                  />
                </div>
              </div>

              <S3ImageUploadField
                label="Primary Product Image (Upload to S3, Pick Boutique Photo, or Paste URL)"
                value={form.imageUrl}
                folder="products"
                onChange={(url) => setForm({ ...form, imageUrl: url })}
                onNotify={onNotify}
              />

              <S3ImageUploadField
                label="Second Look / Hover Image (Optional — shown on hover & mobile swipe)"
                value={form.secondaryImageUrl}
                folder="products"
                onChange={(url) => setForm({ ...form, secondaryImageUrl: url })}
                onNotify={onNotify}
              />

              <div>
                <label className="block text-xs font-semibold text-espresso mb-1">
                  Description *
                </label>
                <textarea
                  rows={2}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-hairline"
                />
              </div>

              {/* Variants & Stock */}
              <div className="space-y-2 border-t border-hairline pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-espresso">
                    Variants &amp; Stock
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        variants: [
                          ...form.variants,
                          {
                            sku: "",
                            size: "M",
                            colorName: "Champagne Gold",
                            colorHex: "#D5AD72",
                            stockQty: 10,
                          },
                        ],
                      })
                    }
                    className="text-xs font-semibold text-burgundy hover:underline"
                  >
                    + Add Variant
                  </button>
                </div>

                {form.variants.map((v, idx) => (
                  <div
                    key={v.id ?? `new-${idx}`}
                    className="grid grid-cols-2 sm:grid-cols-5 gap-2 p-2.5 rounded-xl bg-ivory border border-hairline items-center"
                  >
                    <input
                      value={v.size}
                      placeholder="Size (S/M/Free)"
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx] = { ...next[idx], size: e.target.value };
                        setForm({ ...form, variants: next });
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-hairline bg-white text-xs"
                    />
                    <input
                      value={v.colorName}
                      placeholder="Colour"
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx] = { ...next[idx], colorName: e.target.value };
                        setForm({ ...form, variants: next });
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-hairline bg-white text-xs"
                    />
                    <input
                      type="color"
                      value={v.colorHex}
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx] = { ...next[idx], colorHex: e.target.value };
                        setForm({ ...form, variants: next });
                      }}
                      className="w-full h-8 rounded-lg border border-hairline bg-white cursor-pointer"
                    />
                    <input
                      type="number"
                      min={0}
                      value={v.stockQty}
                      placeholder="Stock"
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx] = {
                          ...next[idx],
                          stockQty: Number(e.target.value),
                        };
                        setForm({ ...form, variants: next });
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-hairline bg-white text-xs"
                    />
                    <input
                      value={v.sku}
                      placeholder="SKU (auto)"
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx] = { ...next[idx], sku: e.target.value };
                        setForm({ ...form, variants: next });
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-hairline bg-white text-xs"
                    />
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-4 pt-1 text-xs">
                {(
                  [
                    ["isActive", "Visible on Storefront"],
                    ["isNew", "New Arrival"],
                    ["isBestseller", "Bestseller"],
                    ["isTrending", "Trending Edit"],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form[key]}
                      onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                      className="accent-burgundy"
                    />
                    {label}
                  </label>
                ))}
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-hairline">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-hairline text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl btn-burgundy text-xs font-semibold uppercase tracking-wider"
                >
                  {saving ? "Saving..." : form.id ? "Save Changes" : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminCategoriesPanel({
  categories,
  onRefresh,
  onNotify,
}: {
  categories: AdminCategoryRow[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [name, setName] = useState("");
  const [imageUrl, setImageUrl] = useState("/images/cat-sarees.jpg");
  const [sortOrder, setSortOrder] = useState(10);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      await adminApi.createCategory({ name, imageUrl, sortOrder });
      setName("");
      onNotify(`Created category "${name}"`);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed", true);
    }
  };

  const handleToggle = async (c: AdminCategoryRow) => {
    try {
      await adminApi.updateCategory(c.id, { isActive: !c.isActive });
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Update failed", true);
    }
  };

  const handleDelete = async (c: AdminCategoryRow) => {
    try {
      await adminApi.deleteCategory(c.id);
      onNotify(`Deleted category "${c.name}"`);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Delete failed", true);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleCreate}
        className="card-surface p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-semibold text-espresso mb-1">
            New Category Name
          </label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Dupattas & Shawls"
            className="w-full px-3 py-2 rounded-xl border border-hairline text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-espresso mb-1">
            Category Photo
          </label>
          <select
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-hairline text-sm"
          >
            {BOUTIQUE_IMAGE_OPTIONS.map((opt) => (
              <option key={opt.url} value={opt.url}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-espresso mb-1">
            Sort Order
          </label>
          <input
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-xl border border-hairline text-sm"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2.5 rounded-xl btn-burgundy text-xs font-semibold uppercase tracking-wider"
        >
          + Add Category
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {categories.map((c) => (
          <div
            key={c.id}
            className="card-surface p-4 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <div className="relative w-12 h-14 rounded-lg overflow-hidden bg-ivory border border-hairline shrink-0">
                <Image
                  src={c.imageUrl ?? "/images/cat-sarees.jpg"}
                  alt={c.name}
                  fill
                  unoptimized
                  className="object-cover"
                />
              </div>
              <div>
                <p className="font-semibold text-espresso text-sm">{c.name}</p>
                <p className="text-xs text-muted">
                  /{c.slug} · {c._count.products} products
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleToggle(c)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                  c.isActive
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-gray-100 text-muted"
                }`}
              >
                {c.isActive ? "Active" : "Hidden"}
              </button>
              <button
                type="button"
                onClick={() => handleDelete(c)}
                className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                title="Delete category"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
