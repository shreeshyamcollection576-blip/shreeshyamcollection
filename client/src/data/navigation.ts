import { NavItem } from "@/types/storefront";

export const ANNOUNCEMENTS = [
  "FREE INSURED SHIPPING ON ORDERS ABOVE ₹999",
  "EASY 7-DAY RETURNS & SIZE EXCHANGES",
  "FESTIVE OFFER: EXTRA 10% OFF FIRST ORDER — CODE: SHYAM10",
];

export const NAV_ITEMS: NavItem[] = [
  {
    label: "NEW IN",
    href: "/#new-arrivals",
    slug: "new-in",
  },
  {
    label: "SAREES",
    href: "/#saree-collection",
    slug: "sarees",
    megaMenu: {
      columns: [
        {
          heading: "Shop by Weave",
          links: [
            { label: "Banarasi Silk Sarees", href: "/#saree-collection" },
            { label: "Kanjeevaram Heritage", href: "/#saree-collection" },
            { label: "Chanderi & Organza", href: "/#saree-collection" },
            { label: "Pure Cotton & Linen", href: "/#saree-collection" },
            { label: "Georgette Embroidered", href: "/#saree-collection" },
          ],
        },
        {
          heading: "Shop by Occasion",
          links: [
            { label: "Bridal & Wedding", href: "/#festive-collection" },
            { label: "Festive Celebrations", href: "/#festive-collection" },
            { label: "Reception & Cocktail", href: "/#trending-collections" },
            { label: "Everyday Grace", href: "/#saree-collection" },
          ],
        },
      ],
      featured: {
        badge: "HERITAGE EDIT",
        title: "Royal Banarasi Silk",
        subtitle: "Handwoven zari drapes crafted for timeless celebrations.",
        href: "/#saree-collection",
        image: "/images/cat-sarees.jpg",
      },
    },
  },
  {
    label: "KURTIS",
    href: "/#kurti-collection",
    slug: "kurtis",
    megaMenu: {
      columns: [
        {
          heading: "Kurti Styles",
          links: [
            { label: "Straight & A-Line Kurtis", href: "/#kurti-collection" },
            { label: "Lucknowi Chikankari", href: "/#kurti-collection" },
            { label: "Jaipur Handblock Cotton", href: "/#kurti-collection" },
            { label: "Short Tunics & Daily Wear", href: "/#kurti-collection" },
          ],
        },
        {
          heading: "Fabrics",
          links: [
            { label: "Pure Mulmul Cotton", href: "/#kurti-collection" },
            { label: "Chanderi Silk Blend", href: "/#kurti-collection" },
            { label: "Rayon & Viscose Crepe", href: "/#kurti-collection" },
          ],
        },
      ],
      featured: {
        badge: "EVERYDAY CHIC",
        title: "Jaipur Artisan Kurtis",
        subtitle: "Breathable handblock prints & delicate embroidery.",
        href: "/#kurti-collection",
        image: "/images/cat-kurtis.jpg",
      },
    },
  },
  {
    label: "SUIT SETS",
    href: "/#trending-collections",
    slug: "suit-sets",
    megaMenu: {
      columns: [
        {
          heading: "Silhouettes",
          links: [
            { label: "Gota Patti Anarkali Sets", href: "/#trending-collections" },
            { label: "Kurta, Palazzo & Dupatta", href: "/#trending-collections" },
            { label: "Festive Sharara & Gharara", href: "/#trending-collections" },
            { label: "Velvet Winter Suit Sets", href: "/#trending-collections" },
          ],
        },
        {
          heading: "Occasions",
          links: [
            { label: "Haldi & Mehendi", href: "/#festive-collection" },
            { label: "Puja & Family Gatherings", href: "/#trending-collections" },
            { label: "Workwear Elegance", href: "/#trending-collections" },
          ],
        },
      ],
      featured: {
        badge: "BESTSELLER",
        title: "Signature Suit Sets",
        subtitle: "3-piece embroidered sets tailored for effortless poise.",
        href: "/#trending-collections",
        image: "/images/cat-kurta-sets.jpg",
      },
    },
  },
  {
    label: "LEHENGAS",
    href: "/#festive-collection",
    slug: "lehengas",
    megaMenu: {
      columns: [
        {
          heading: "Shop by Style",
          links: [
            { label: "Bridal Velvet & Silk", href: "/#festive-collection" },
            { label: "Pastel Mirror Work", href: "/#trending-collections" },
            { label: "Sangeet & Mehendi", href: "/#festive-collection" },
            { label: "Floral Organza Lehengas", href: "/#trending-collections" },
          ],
        },
        {
          heading: "Craftsmanship",
          links: [
            { label: "Zardozi & Gota Patti", href: "/#festive-collection" },
            { label: "Sequins & Threadwork", href: "/#trending-collections" },
          ],
        },
      ],
      featured: {
        badge: "BRIDAL & SANGEET",
        title: "Pastel & Bridal Lehengas",
        subtitle: "Intricate handwork silhouettes with regal flare.",
        href: "/#festive-collection",
        image: "/images/cat-lehengas.jpg",
      },
    },
  },
  {
    label: "CO-ORD SETS",
    href: "/#trending-collections",
    slug: "co-ord-sets",
    megaMenu: {
      columns: [
        {
          heading: "Indo-Western Edits",
          links: [
            { label: "Embroidered Silk Co-ords", href: "/#trending-collections" },
            { label: "Printed Cotton Co-ords", href: "/#trending-collections" },
            { label: "Cape & Drape Co-ord Sets", href: "/#trending-collections" },
            { label: "Resort & Brunch Co-ords", href: "/#trending-collections" },
          ],
        },
      ],
      featured: {
        badge: "NEW TREND",
        title: "Modern Ethnic Co-ord Sets",
        subtitle: "Effortless two-piece silhouettes with traditional motifs.",
        href: "/#trending-collections",
        image: "/images/cat-co-ord-sets.jpg",
      },
    },
  },
  {
    label: "ACCESSORIES",
    href: "/#trending-collections",
    slug: "accessories",
    megaMenu: {
      columns: [
        {
          heading: "Finishing Touches",
          links: [
            { label: "Kundan & Polki Jewellery", href: "/#trending-collections" },
            { label: "Embroidered Potli Bags", href: "/#trending-collections" },
            { label: "Banarasi Dupattas & Stoles", href: "/#trending-collections" },
            { label: "Bridal Juttis & Clutches", href: "/#trending-collections" },
          ],
        },
      ],
      featured: {
        badge: "CURATED ACCENTS",
        title: "Heritage Jewellery & Potlis",
        subtitle: "Handcrafted accents to complete your festive ensemble.",
        href: "/#trending-collections",
        image: "/images/cat-accessories.jpg",
      },
    },
  },
  {
    label: "FESTIVE SALE",
    href: "/#festive-collection",
    slug: "festive-sale",
    highlight: true,
  },
];

export const FOOTER_COLUMNS = [
  {
    heading: "Shop Ladies Wear",
    links: [
      { label: "New Arrivals", href: "/#new-arrivals" },
      { label: "Silk & Bridal Sarees", href: "/#saree-collection" },
      { label: "Jaipur Kurtis", href: "/#kurti-collection" },
      { label: "Designer Suit Sets", href: "/#trending-collections" },
      { label: "Bridal Lehengas", href: "/#festive-collection" },
      { label: "Ethnic Co-ord Sets", href: "/#trending-collections" },
    ],
  },
  {
    heading: "Customer Care",
    links: [
      { label: "Contact Us", href: "/contact" },
      { label: "Track Your Order", href: "/#footer" },
      { label: "Shipping & Delivery", href: "/#footer" },
      { label: "7-Day Easy Returns", href: "/#footer" },
      { label: "Size & Drape Guide", href: "/#footer" },
      { label: "Customer Reviews", href: "/#customer-reviews" },
    ],
  },
  {
    heading: "Shree Shyam House",
    links: [
      { label: "Our Heritage Story", href: "/#saree-collection" },
      { label: "Artisan Craftsmanship", href: "/#kurti-collection" },
      { label: "Instagram Lookbook", href: "/#instagram-gallery" },
      { label: "Privacy Policy", href: "/#footer" },
      { label: "Terms of Service", href: "/#footer" },
    ],
  },
];
