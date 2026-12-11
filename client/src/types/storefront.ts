export type CategorySlug =
  | "all"
  | "new-in"
  | "sarees"
  | "kurtis"
  | "suit-sets"
  | "lehengas"
  | "co-ord-sets"
  | "accessories"
  | "festive-sale"
  | (string & {});

export interface MegaMenuColumn {
  heading: string;
  links: { label: string; href: string }[];
}

export interface MegaMenuFeatured {
  title: string;
  subtitle: string;
  href: string;
  image: string;
  badge: string;
}

export interface NavItem {
  label: string;
  href: string;
  slug: CategorySlug;
  highlight?: boolean;
  megaMenu?: {
    columns: MegaMenuColumn[];
    featured: MegaMenuFeatured;
  };
}

export interface ProductSwatch {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: Exclude<CategorySlug, "all" | "new-in" | "festive-sale">;
  fabric: string;
  price: number;
  mrp: number;
  badge?: string;
  isNew?: boolean;
  isBestseller?: boolean;
  isTrending?: boolean;
  image: string;
  hoverImage?: string;
  galleryImages?: string[];
  swatches: ProductSwatch[];
  sizes: string[];
  rating: number;
  reviewCount: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedSize: string;
  selectedColor: string;
}

export interface HeroSlide {
  id: string;
  badge: string;
  headline: string;
  subcopy: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  image: string;
}

export interface CategoryTile {
  id: string;
  slug: CategorySlug;
  title: string;
  itemCount: string;
  href: string;
  image: string;
  isSale?: boolean;
}

export interface CustomerReview {
  id: string;
  name: string;
  city: string;
  productName: string;
  rating: number;
  quote: string;
  verifiedDate: string;
}

export interface GalleryPost {
  id: string;
  handle: string;
  caption: string;
  category: string;
  image: string;
}
