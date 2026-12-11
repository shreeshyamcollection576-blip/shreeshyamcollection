import { Suspense } from "react";
import { HeroCarousel } from "@/components/home/HeroCarousel";
import { CategoryShowcase } from "@/components/home/CategoryShowcase";
import { NewArrivalsSection } from "@/components/home/NewArrivalsSection";
import { BestsellersSection } from "@/components/home/BestsellersSection";
import { FestiveBanner } from "@/components/home/FestiveBanner";
import { SareeCollectionSection } from "@/components/home/SareeCollectionSection";
import { KurtiCollectionSection } from "@/components/home/KurtiCollectionSection";
import { TrendingCollectionsSection } from "@/components/home/TrendingCollectionsSection";
import { CustomerReviewsSection } from "@/components/home/CustomerReviewsSection";
import { InstagramGallerySection } from "@/components/home/InstagramGallerySection";
import { NewsletterSection } from "@/components/home/NewsletterSection";
import {
  fetchCategoriesFromApi,
  fetchCmsFromApi,
  fetchProductsFromApi,
} from "@/services/catalog.service";

async function LiveStorefrontHome() {
  const [categories, products, cms] = await Promise.all([
    fetchCategoriesFromApi(),
    fetchProductsFromApi(),
    fetchCmsFromApi(),
  ]);

  const orderedVisibleSections = cms.sections
    .filter((s) => s.isVisible)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <>
      {orderedVisibleSections.map((section) => {
        switch (section.key) {
          case "hero_carousel":
            return (
              <HeroCarousel
                key={section.key}
                slides={cms.banners.HERO_SLIDE}
              />
            );
          case "shop_by_category":
            return <CategoryShowcase key={section.key} categories={categories} />;
          case "new_arrivals":
            return <NewArrivalsSection key={section.key} products={products} />;
          case "bestsellers":
            return <BestsellersSection key={section.key} products={products} />;
          case "festive_banner":
            return (
              <FestiveBanner
                key={section.key}
                banner={cms.banners.FESTIVE_BANNER[0]}
              />
            );
          case "saree_collection":
            return (
              <SareeCollectionSection
                key={section.key}
                products={products}
                spotlight={cms.banners.SAREE_SPOTLIGHT[0]}
              />
            );
          case "kurti_collection":
            return (
              <KurtiCollectionSection
                key={section.key}
                products={products}
                spotlight={cms.banners.KURTI_SPOTLIGHT[0]}
              />
            );
          case "trending_collections":
            return (
              <TrendingCollectionsSection
                key={section.key}
                products={products}
              />
            );
          case "customer_reviews":
            return <CustomerReviewsSection key={section.key} />;
          case "instagram_gallery":
            return (
              <InstagramGallerySection
                key={section.key}
                tiles={cms.banners.INSTAGRAM_TILE}
                instagramHandle={cms.settings.instagramHandle}
              />
            );
          case "newsletter":
            return (
              <NewsletterSection
                key={section.key}
                headline={cms.settings.newsletterHeadline}
                subcopy={cms.settings.newsletterSubcopy}
              />
            );
          default:
            return null;
        }
      })}
    </>
  );
}

function StaticCatalogFallback() {
  return (
    <>
      <HeroCarousel />
      <CategoryShowcase />
      <NewArrivalsSection />
      <BestsellersSection />
      <FestiveBanner />
      <SareeCollectionSection />
      <KurtiCollectionSection />
      <TrendingCollectionsSection />
      <CustomerReviewsSection />
      <InstagramGallerySection />
      <NewsletterSection />
    </>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<StaticCatalogFallback />}>
      <LiveStorefrontHome />
    </Suspense>
  );
}
