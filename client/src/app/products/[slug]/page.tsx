import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  fetchProductBySlugFromApi,
  fetchProductsFromApi,
} from "@/services/catalog.service";
import { ProductDetailClient } from "@/components/product/ProductDetailClient";

async function LiveProductDetail({
  paramsPromise,
}: {
  paramsPromise: Promise<{ slug: string }>;
}) {
  const { slug } = await paramsPromise;
  const [product, allProducts] = await Promise.all([
    fetchProductBySlugFromApi(slug),
    fetchProductsFromApi(),
  ]);

  if (!product) {
    notFound();
  }

  const others = allProducts.filter((p) => p.slug !== product.slug);
  const sameCategory = others.filter((p) => p.category === product.category);
  const differentCategory = others.filter(
    (p) => p.category !== product.category
  );
  const recommendedProducts = [...sameCategory, ...differentCategory].slice(
    0,
    8
  );

  return (
    <ProductDetailClient
      product={product}
      recommendedProducts={recommendedProducts}
    />
  );
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center space-y-3">
          <p className="font-serif text-xl text-espresso">
            Loading Shree Shyam couture details...
          </p>
          <Link href="/products" className="text-xs text-burgundy underline">
            Back to all collections
          </Link>
        </div>
      }
    >
      <LiveProductDetail paramsPromise={params} />
    </Suspense>
  );
}
