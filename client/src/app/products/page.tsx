import { Suspense } from "react";
import { fetchProductsFromApi } from "@/services/catalog.service";
import { ProductCard } from "@/components/product/ProductCard";
import { SectionHeader } from "@/components/ui/SectionHeader";

async function LiveProductGrid({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ category?: string; q?: string }>;
}) {
  const sp = await searchParamsPromise;
  const allProducts = await fetchProductsFromApi(sp.q);
  const filtered =
    sp.category && sp.category !== "all"
      ? allProducts.filter((p) => p.category === sp.category)
      : allProducts;

  return (
    <div className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
      <SectionHeader
        eyebrow="SHREE SHYAM CATALOGUE"
        title={
          sp.category && sp.category !== "all"
            ? `${sp.category.replace("-", " ").toUpperCase()} Edit`
            : "All Ethnic Collections"
        }
        subtitle={`Showing ${filtered.length} handcrafted ladies ethnic pieces`}
      />
      {filtered.length === 0 ? (
        <div className="card-surface p-10 text-center text-sm text-muted">
          No styles matched this filter right now.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProductsCatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 py-14 text-sm text-muted">
          Loading collection...
        </div>
      }
    >
      <LiveProductGrid searchParamsPromise={searchParams} />
    </Suspense>
  );
}
