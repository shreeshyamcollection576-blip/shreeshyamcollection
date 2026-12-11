import { MOCK_PRODUCTS } from "@/data/mockCatalog";
import { ProductCard } from "@/components/product/ProductCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import type { Product } from "@/types/storefront";

export function BestsellersSection({
  products = MOCK_PRODUCTS,
}: {
  products?: Product[];
}) {
  const bestsellers = products.filter((p) => p.isBestseller).slice(0, 4);

  return (
    <section
      id="bestsellers"
      className="bg-white/75 border-y border-hairline py-14 lg:py-20"
    >
      <div className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="MOST LOVED BY CUSTOMERS"
          title="Bestsellers"
          actionLabel="Shop all favourites"
          actionHref="#trending-collections"
        />

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {bestsellers.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}
