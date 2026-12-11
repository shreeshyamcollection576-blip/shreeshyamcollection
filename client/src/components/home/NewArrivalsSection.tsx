import { MOCK_PRODUCTS } from "@/data/mockCatalog";
import { ProductCard } from "@/components/product/ProductCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import type { Product } from "@/types/storefront";

export function NewArrivalsSection({
  products = MOCK_PRODUCTS,
}: {
  products?: Product[];
}) {
  const newProducts = products.filter((p) => p.isNew).slice(0, 4);

  return (
    <section
      id="new-arrivals"
      className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 pb-14 lg:pb-20"
    >
      <SectionHeader
        eyebrow="JUST LANDED"
        title="New Arrivals"
        actionLabel="View all new"
        actionHref="#trending-collections"
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
        {newProducts.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
