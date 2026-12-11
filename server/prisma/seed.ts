import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { BannerSlot, DiscountType, PrismaClient, UserRole } from "../src/generated/prisma/client.js";
import { rupeesToPaise } from "../src/utils/money.js";

const connectionString =
  process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is required in server/.env to run seed.ts");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

async function main() {
  console.log("Seeding Shree Shyam Collection Neon database...");

  // 1. Top-level Ladies Fashion Categories
  const categoryDefs = [
    { name: "Sarees", slug: "sarees", sortOrder: 1, imageUrl: "/images/cat-sarees.jpg" },
    { name: "Kurtis", slug: "kurtis", sortOrder: 2, imageUrl: "/images/cat-kurtis.jpg" },
    { name: "Suit Sets", slug: "suit-sets", sortOrder: 3, imageUrl: "/images/cat-kurta-sets.jpg" },
    { name: "Lehengas", slug: "lehengas", sortOrder: 4, imageUrl: "/images/cat-lehengas.jpg" },
    { name: "Co-ord Sets", slug: "co-ord-sets", sortOrder: 5, imageUrl: "/images/cat-co-ord-sets.jpg" },
    { name: "Accessories", slug: "accessories", sortOrder: 6, imageUrl: "/images/cat-accessories.jpg" },
  ];

  const categories: Record<string, string> = {};
  for (const cat of categoryDefs) {
    const saved = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, sortOrder: cat.sortOrder, imageUrl: cat.imageUrl, isActive: true },
      create: cat,
    });
    categories[cat.slug] = saved.id;
  }

  // Subcategories
  const subCategoryDefs = [
    { name: "Banarasi Silk Sarees", slug: "banarasi-silk-sarees", parentSlug: "sarees", sortOrder: 1 },
    { name: "Kanjeevaram Heritage", slug: "kanjeevaram-heritage", parentSlug: "sarees", sortOrder: 2 },
    { name: "Lucknowi Chikankari Kurtis", slug: "lucknowi-chikankari-kurtis", parentSlug: "kurtis", sortOrder: 1 },
    { name: "Gota Patti Suit Sets", slug: "gota-patti-suit-sets", parentSlug: "suit-sets", sortOrder: 1 },
    { name: "Bridal Lehengas", slug: "bridal-lehengas", parentSlug: "lehengas", sortOrder: 1 },
  ];

  for (const sub of subCategoryDefs) {
    await prisma.category.upsert({
      where: { slug: sub.slug },
      update: { name: sub.name, parentId: categories[sub.parentSlug], sortOrder: sub.sortOrder },
      create: {
        name: sub.name,
        slug: sub.slug,
        parentId: categories[sub.parentSlug],
        sortOrder: sub.sortOrder,
      },
    });
  }

  // 2. Complete Ladies Ethnic Catalogue (10 Products + Variants + Inventory)
  const productSeeds = [
    {
      slug: "royal-burgundy-banarasi-silk-saree",
      title: "Royal Burgundy Zari Banarasi Silk Saree",
      description:
        "Handwoven Katan silk Banarasi saree featuring rich antique gold zari motifs and an heirloom pallu crafted for weddings and festive occasions.",
      fabric: "Katan Silk",
      careInstructions: "Dry clean only. Store wrapped in soft muslin cloth.",
      categorySlug: "sarees",
      priceInr: 3899,
      mrpInr: 5199,
      isNew: true,
      isBestseller: true,
      isTrending: true,
      imageUrl: "/images/prod-saree-burgundy.jpg",
      variants: [
        { sku: "SSC-SAR-BNR-BUR-FS", size: "Free Size (5.5m + Blouse)", colorName: "Royal Burgundy", colorHex: "#641E32", stockQty: 18 },
        { sku: "SSC-SAR-BNR-CHM-FS", size: "Free Size (5.5m + Blouse)", colorName: "Champagne Gold", colorHex: "#D5AD72", stockQty: 12 },
      ],
    },
    {
      slug: "kanjeevaram-temple-border-silk-saree",
      title: "Kanjeevaram Temple Border Heritage Saree",
      description:
        "Pure mulberry silk Kanjeevaram weave highlighted with intricate temple zari borders and rich contrast pallu.",
      fabric: "Pure Mulberry Silk",
      careInstructions: "Dry clean only.",
      categorySlug: "sarees",
      priceInr: 4499,
      mrpInr: 5999,
      isNew: false,
      isBestseller: true,
      isTrending: true,
      imageUrl: "/images/prod-saree-espresso.jpg",
      variants: [
        { sku: "SSC-SAR-KNJ-ESP-FS", size: "Free Size (5.5m + Blouse)", colorName: "Deep Espresso", colorHex: "#292321", stockQty: 14 },
        { sku: "SSC-SAR-KNJ-RBY-FS", size: "Free Size (5.5m + Blouse)", colorName: "Ruby Crimson", colorHex: "#8B1E3F", stockQty: 9 },
      ],
    },
    {
      slug: "ivory-gold-tissue-chanderi-saree",
      title: "Ivory & Champagne Gold Tissue Chanderi Saree",
      description:
        "Luminous Chanderi tissue drape woven with fine champagne gold zari threads for sunlit pujas and daytime receptions.",
      fabric: "Chanderi Tissue",
      careInstructions: "Dry clean only.",
      categorySlug: "sarees",
      priceInr: 2799,
      mrpInr: 3699,
      isNew: true,
      isBestseller: false,
      isTrending: true,
      imageUrl: "/images/prod-saree-ivory.jpg",
      variants: [
        { sku: "SSC-SAR-CHN-IVR-FS", size: "Free Size (5.5m + Blouse)", colorName: "Ivory Gold", colorHex: "#EBDDC3", stockQty: 16 },
        { sku: "SSC-SAR-CHN-SAG-FS", size: "Free Size (5.5m + Blouse)", colorName: "Sage Mist", colorHex: "#9CAF98", stockQty: 10 },
      ],
    },
    {
      slug: "rose-champagne-mirror-work-lehenga",
      title: "Rose Champagne Mirror Work Bridal Lehenga",
      description:
        "Regal raw silk kalidar lehenga embellished with hand-sewn mirror work, zari embroidery, and an airy organza dupatta.",
      fabric: "Raw Silk & Organza",
      careInstructions: "Professional dry clean only.",
      categorySlug: "lehengas",
      priceInr: 6999,
      mrpInr: 9499,
      isNew: true,
      isBestseller: true,
      isTrending: true,
      imageUrl: "/images/prod-lehenga-pastel.jpg",
      variants: [
        { sku: "SSC-LEH-MIR-ROS-S", size: "S", colorName: "Blush Rose", colorHex: "#D99B9B", stockQty: 6 },
        { sku: "SSC-LEH-MIR-ROS-M", size: "M", colorName: "Blush Rose", colorHex: "#D99B9B", stockQty: 8 },
        { sku: "SSC-LEH-MIR-ROS-L", size: "L", colorName: "Blush Rose", colorHex: "#D99B9B", stockQty: 5 },
        { sku: "SSC-LEH-MIR-BUR-M", size: "M", colorName: "Royal Burgundy", colorHex: "#641E32", stockQty: 7 },
        { sku: "SSC-LEH-MIR-CHM-M", size: "M", colorName: "Champagne Gold", colorHex: "#D5AD72", stockQty: 6 },
      ],
    },
    {
      slug: "jaipur-embroidered-anarkali-suit-set",
      title: "Jaipur Gota Patti Embroidered Suit Set",
      description:
        "Three-piece festive Chanderi silk suit set paired with matching flared palazzo pants and a scalloped zari organza dupatta.",
      fabric: "Chanderi Silk",
      careInstructions: "Dry clean recommended.",
      categorySlug: "suit-sets",
      priceInr: 2499,
      mrpInr: 3299,
      isNew: false,
      isBestseller: true,
      isTrending: true,
      imageUrl: "/images/prod-kurta-anarkali.jpg",
      variants: [
        { sku: "SSC-SUT-JPR-MAR-S", size: "S", colorName: "Maroon Wine", colorHex: "#641E32", stockQty: 10 },
        { sku: "SSC-SUT-JPR-MAR-M", size: "M", colorName: "Maroon Wine", colorHex: "#641E32", stockQty: 14 },
        { sku: "SSC-SUT-JPR-MAR-L", size: "L", colorName: "Maroon Wine", colorHex: "#641E32", stockQty: 11 },
        { sku: "SSC-SUT-JPR-EMR-M", size: "M", colorName: "Emerald Green", colorHex: "#1E5640", stockQty: 9 },
        { sku: "SSC-SUT-JPR-IVR-M", size: "M", colorName: "Ivory Cream", colorHex: "#EBDDC3", stockQty: 10 },
      ],
    },
    {
      slug: "ivory-lucknowi-chikankari-kurti",
      title: "Ivory & Champagne Lucknowi Chikankari Kurti",
      description:
        "Breathable pure mulmul cotton kurti adorned with intricate Lucknowi Chikankari embroidery along the yoke and cuffs.",
      fabric: "Pure Mulmul Cotton",
      careInstructions: "Gentle hand wash separately in cold water.",
      categorySlug: "kurtis",
      priceInr: 1299,
      mrpInr: 1799,
      isNew: true,
      isBestseller: false,
      isTrending: true,
      imageUrl: "/images/prod-kurti-ivory.jpg",
      variants: [
        { sku: "SSC-KUR-CHK-IVR-S", size: "S", colorName: "Ivory Cream", colorHex: "#F3EAD8", stockQty: 20 },
        { sku: "SSC-KUR-CHK-IVR-M", size: "M", colorName: "Ivory Cream", colorHex: "#F3EAD8", stockQty: 25 },
        { sku: "SSC-KUR-CHK-IVR-L", size: "L", colorName: "Ivory Cream", colorHex: "#F3EAD8", stockQty: 16 },
        { sku: "SSC-KUR-CHK-ROS-M", size: "M", colorName: "Blush Rose", colorHex: "#D99B9B", stockQty: 14 },
        { sku: "SSC-KUR-CHK-SAG-M", size: "M", colorName: "Sage Mist", colorHex: "#9CAF98", stockQty: 12 },
      ],
    },
    {
      slug: "jaipur-handblock-a-line-festive-kurti",
      title: "Jaipur Zari Yoke Handblock Straight Kurti",
      description:
        "Artisan handblock printed cotton-silk kurti finished with antique gota neckline detailing for effortless everyday grace.",
      fabric: "Cotton Silk",
      careInstructions: "Gentle cold hand wash.",
      categorySlug: "kurtis",
      priceInr: 1499,
      mrpInr: 1999,
      isNew: false,
      isBestseller: true,
      isTrending: true,
      imageUrl: "/images/prod-kurta-mustard.jpg",
      variants: [
        { sku: "SSC-KUR-HND-SAF-S", size: "S", colorName: "Saffron Gold", colorHex: "#D69A2D", stockQty: 14 },
        { sku: "SSC-KUR-HND-SAF-M", size: "M", colorName: "Saffron Gold", colorHex: "#D69A2D", stockQty: 18 },
        { sku: "SSC-KUR-HND-SAF-L", size: "L", colorName: "Saffron Gold", colorHex: "#D69A2D", stockQty: 12 },
        { sku: "SSC-KUR-HND-BUR-M", size: "M", colorName: "Royal Burgundy", colorHex: "#641E32", stockQty: 12 },
        { sku: "SSC-KUR-HND-TEL-M", size: "M", colorName: "Peacock Teal", colorHex: "#1E5F6B", stockQty: 10 },
      ],
    },
    {
      slug: "champagne-zari-silk-ethnic-co-ord-set",
      title: "Champagne Gold Embroidered Ethnic Co-ord Set",
      description:
        "Contemporary Indo-western modal satin co-ord set featuring an embroidered peplum tunic with belt and tailored wide-leg trousers.",
      fabric: "Modal Satin Silk",
      careInstructions: "Dry clean or cold gentle wash.",
      categorySlug: "co-ord-sets",
      priceInr: 2699,
      mrpInr: 3599,
      isNew: true,
      isBestseller: false,
      isTrending: true,
      imageUrl: "/images/prod-coord-burgundy.jpg",
      variants: [
        { sku: "SSC-CRD-ZAR-BUR-S", size: "S", colorName: "Royal Burgundy", colorHex: "#641E32", stockQty: 15 },
        { sku: "SSC-CRD-ZAR-BUR-M", size: "M", colorName: "Royal Burgundy", colorHex: "#641E32", stockQty: 18 },
        { sku: "SSC-CRD-ZAR-BUR-L", size: "L", colorName: "Royal Burgundy", colorHex: "#641E32", stockQty: 11 },
        { sku: "SSC-CRD-ZAR-CHM-M", size: "M", colorName: "Champagne Gold", colorHex: "#D5AD72", stockQty: 12 },
        { sku: "SSC-CRD-ZAR-ESP-M", size: "M", colorName: "Deep Espresso", colorHex: "#292321", stockQty: 9 },
      ],
    },
    {
      slug: "saffron-mustard-chanderi-sharara-suit-set",
      title: "Saffron Festive Straight Suit & Dupatta Set",
      description:
        "Warm saffron Chanderi suit paired with embroidered hem trousers and a lightweight zari organza dupatta.",
      fabric: "Pure Mulmul Silk",
      careInstructions: "Dry clean recommended.",
      categorySlug: "suit-sets",
      priceInr: 2199,
      mrpInr: 2899,
      isNew: false,
      isBestseller: false,
      isTrending: true,
      imageUrl: "/images/prod-kurta-mustard.jpg",
      variants: [
        { sku: "SSC-SUT-SAF-GLD-S", size: "S", colorName: "Saffron Gold", colorHex: "#D69A2D", stockQty: 9 },
        { sku: "SSC-SUT-SAF-GLD-M", size: "M", colorName: "Saffron Gold", colorHex: "#D69A2D", stockQty: 14 },
        { sku: "SSC-SUT-SAF-GLD-L", size: "L", colorName: "Saffron Gold", colorHex: "#D69A2D", stockQty: 10 },
        { sku: "SSC-SUT-SAF-BUR-M", size: "M", colorName: "Royal Burgundy", colorHex: "#641E32", stockQty: 8 },
        { sku: "SSC-SUT-SAF-RBY-M", size: "M", colorName: "Ruby Crimson", colorHex: "#8B1E3F", stockQty: 8 },
      ],
    },
    {
      slug: "royal-kundan-pearl-bridal-choker-set",
      title: "Royal Kundan & Pearl Heritage Choker Set",
      description:
        "22K gold-plated brass bridal Kundan choker necklace with matching pearl-drop jhumka earrings.",
      fabric: "22K Gold Plated Brass",
      careInstructions: "Keep away from perfume and moisture; store in velvet box.",
      categorySlug: "accessories",
      priceInr: 1599,
      mrpInr: 2299,
      isNew: true,
      isBestseller: true,
      isTrending: false,
      imageUrl: "/images/prod-jewellery-kundan.jpg",
      variants: [
        { sku: "SSC-ACC-KND-GLD-OS", size: "One Size", colorName: "Antique Gold", colorHex: "#D5AD72", stockQty: 30 },
        { sku: "SSC-ACC-KND-RBY-OS", size: "One Size", colorName: "Ruby Meenakari", colorHex: "#8B1E3F", stockQty: 18 },
        { sku: "SSC-ACC-KND-EMR-OS", size: "One Size", colorName: "Emerald Kundan", colorHex: "#1E5640", stockQty: 15 },
      ],
    },
  ];

  for (const item of productSeeds) {
    const product = await prisma.product.upsert({
      where: { slug: item.slug },
      update: {
        title: item.title,
        description: item.description,
        fabric: item.fabric,
        careInstructions: item.careInstructions,
        categoryId: categories[item.categorySlug],
        basePricePaise: rupeesToPaise(item.priceInr),
        mrpPaise: rupeesToPaise(item.mrpInr),
        isNew: item.isNew,
        isBestseller: item.isBestseller,
        isTrending: item.isTrending,
        isActive: true,
      },
      create: {
        slug: item.slug,
        title: item.title,
        description: item.description,
        fabric: item.fabric,
        careInstructions: item.careInstructions,
        categoryId: categories[item.categorySlug],
        basePricePaise: rupeesToPaise(item.priceInr),
        mrpPaise: rupeesToPaise(item.mrpInr),
        isNew: item.isNew,
        isBestseller: item.isBestseller,
        isTrending: item.isTrending,
        images: {
          create: {
            url: item.imageUrl,
            altText: item.title,
            sortOrder: 0,
            isPrimary: true,
          },
        },
      },
    });

    // Ensure primary image stays synced to latest .jpg path on re-seed
    const existingPrimary = await prisma.productImage.findFirst({
      where: { productId: product.id, isPrimary: true },
    });
    if (existingPrimary) {
      await prisma.productImage.update({
        where: { id: existingPrimary.id },
        data: { url: item.imageUrl, altText: item.title },
      });
    } else {
      await prisma.productImage.create({
        data: {
          productId: product.id,
          url: item.imageUrl,
          altText: item.title,
          sortOrder: 0,
          isPrimary: true,
        },
      });
    }

    for (const v of item.variants) {
      const variant = await prisma.productVariant.upsert({
        where: { sku: v.sku },
        update: {
          size: v.size,
          colorName: v.colorName,
          colorHex: v.colorHex,
        },
        create: {
          productId: product.id,
          sku: v.sku,
          size: v.size,
          colorName: v.colorName,
          colorHex: v.colorHex,
        },
      });

      await prisma.inventory.upsert({
        where: { variantId: variant.id },
        update: { stockQty: v.stockQty },
        create: {
          variantId: variant.id,
          stockQty: v.stockQty,
          lowStockThreshold: 5,
        },
      });
    }
  }

  // 3. Initial Welcome Coupon (SHYAM10)
  await prisma.coupon.upsert({
    where: { code: "SHYAM10" },
    update: { isActive: true },
    create: {
      code: "SHYAM10",
      description: "Welcome Offer: Extra 10% off on orders above ₹999",
      discountType: DiscountType.PERCENTAGE,
      discountValue: 10,
      minOrderPaise: rupeesToPaise(999),
      maxDiscountPaise: rupeesToPaise(1000),
      isActive: true,
    },
  });

  // 4. Initial Admin Account record
  await prisma.user.upsert({
    where: { email: "admin@shreeshyamcollection.in" },
    update: { role: UserRole.ADMIN },
    create: {
      name: "Shree Shyam Admin",
      email: "admin@shreeshyamcollection.in",
      role: UserRole.ADMIN,
    },
  });

  // 5. 360-Degree Storefront CMS Defaults (seeded only if absent so admin edits persist)
  await prisma.siteSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      brandName: "SHREE SHYAM",
      brandSubname: "COLLECTION",
      tagline: "Heritage Weaves. Eternal Grace.",
      footerBio:
        "Heritage Weaves. Eternal Grace. Destination for ladies ethnic fashion—featuring Banarasi silk sarees, Jaipur kurtis, suit sets, bridal lehengas, and ethnic co-ord sets.",
      primaryColor: "#641E32",
      accentColor: "#D5AD72",
      backgroundColor: "#FAF8F4",
      supportPhone: "+91 7678227838",
      supportEmail: "shreeshyamcollection576@gmail.com",
      storeAddress: "Ground Floor, 1404, Gali No. 8, Indra Nagar, Faridabad, Haryana 121006",
      instagramHandle: "@shreeshyamcollection",
      freeShippingPaise: rupeesToPaise(999),
      codEnabled: true,
      newsletterHeadline: "Unlock 10% Off Your First Order",
      newsletterSubcopy:
        "Join our boutique insider list for early access to limited Banarasi weaves, festive launches, and private bridal previews.",
      copyrightText: "© 2026 Shree Shyam Collection. All rights reserved.",
    },
  });

  if ((await prisma.announcement.count()) === 0) {
    await prisma.announcement.createMany({
      data: [
        { text: "FREE INSURED SHIPPING ON ORDERS ABOVE ₹999", sortOrder: 1, isActive: true },
        { text: "EASY 7-DAY RETURNS & SIZE EXCHANGES", sortOrder: 2, isActive: true },
        { text: "FESTIVE OFFER: EXTRA 10% OFF FIRST ORDER — CODE: SHYAM10", sortOrder: 3, isActive: true },
      ],
    });
  }

  if ((await prisma.navigationItem.count()) === 0) {
    const navSeeds = [
      { label: "NEW IN", slug: "new-in", href: "/#new-arrivals", isHighlighted: false, sortOrder: 1 },
      { label: "SAREES", slug: "sarees", href: "/#saree-collection", isHighlighted: false, sortOrder: 2 },
      { label: "KURTIS", slug: "kurtis", href: "/#kurti-collection", isHighlighted: false, sortOrder: 3 },
      { label: "SUIT SETS", slug: "suit-sets", href: "/#trending-collections", isHighlighted: false, sortOrder: 4 },
      { label: "LEHENGAS", slug: "lehengas", href: "/#festive-collection", isHighlighted: false, sortOrder: 5 },
      { label: "CO-ORD SETS", slug: "co-ord-sets", href: "/#trending-collections", isHighlighted: false, sortOrder: 6 },
      { label: "ACCESSORIES", slug: "accessories", href: "/#trending-collections", isHighlighted: false, sortOrder: 7 },
      { label: "FESTIVE SALE", slug: "festive-sale", href: "/#festive-collection", isHighlighted: true, sortOrder: 8 },
    ];
    for (const nav of navSeeds) {
      await prisma.navigationItem.upsert({
        where: { slug: nav.slug },
        update: {},
        create: nav,
      });
    }
  }

  if ((await prisma.banner.count()) === 0) {
    await prisma.banner.createMany({
      data: [
        {
          slot: BannerSlot.HERO_SLIDE,
          badge: "NEW FESTIVE COLLECTION 2026",
          title: "Timeless Beauty In Every Drape",
          subtitle:
            "Handpicked Banarasi silks, bridal lehengas, suit sets, and contemporary ladies ethnic wear crafted to celebrate grace and tradition.",
          ctaLabel: "SHOP NEW ARRIVALS",
          ctaHref: "#new-arrivals",
          secondaryLabel: "EXPLORE SAREES",
          secondaryHref: "#saree-collection",
          imageUrl: "/images/hero-royal-drape-2026.jpg",
          sortOrder: 1,
          isActive: true,
        },
        {
          slot: BannerSlot.HERO_SLIDE,
          badge: "FESTIVAL SEASON SPECIAL · UP TO 30% OFF",
          title: "Celebrate In Royal Burgundy & Gold",
          subtitle:
            "Discover zardozi lehengas, Jaipur suit sets, and pure silk weaves tailored for weddings, pujas, and grand festivities.",
          ctaLabel: "SHOP FESTIVE EDIT",
          ctaHref: "#festive-collection",
          secondaryLabel: "VIEW BESTSELLERS",
          secondaryHref: "#bestsellers",
          imageUrl: "/images/hero-festive-edit-2026.jpg",
          sortOrder: 2,
          isActive: true,
        },
        {
          slot: BannerSlot.HERO_SLIDE,
          badge: "KURTIS & CO-ORD SETS EDIT",
          title: "Effortless Poise, Every Single Day",
          subtitle:
            "Breathable Chanderi kurtis, handblock cottons, and modern ethnic co-ord sets designed for sunlit brunches and workdays.",
          ctaLabel: "SHOP KURTIS",
          ctaHref: "#kurti-collection",
          secondaryLabel: "CO-ORD SETS",
          secondaryHref: "#trending-collections",
          imageUrl: "/images/hero-handloom-2026.jpg",
          sortOrder: 3,
          isActive: true,
        },
        {
          slot: BannerSlot.FESTIVE_BANNER,
          badge: "FESTIVE COLLECTION · UP TO 30% OFF",
          title: "The Grand Bridal & Festive Trousseau",
          subtitle:
            "Opulent zardozi lehengas, heirloom Banarasi sarees, and statement Kundan jewellery designed to make every celebration unforgettable.",
          ctaLabel: "Shop Lehengas",
          ctaHref: "#trending-collections",
          secondaryLabel: "View Festive Offers",
          secondaryHref: "#trending-collections",
          imageUrl: "/images/festive-banner.jpg",
          sortOrder: 1,
          isActive: true,
        },
        {
          slot: BannerSlot.SAREE_SPOTLIGHT,
          badge: "SAREE COLLECTION",
          title: "Six Yards of Pure Heritage",
          subtitle:
            "From royal Banarasi Katan and Kanjeevaram temple borders to light Chanderi tissue weaves.",
          ctaLabel: "Explore All Sarees",
          ctaHref: "#trending-collections",
          imageUrl: "/images/split-heritage.jpg",
          sortOrder: 1,
          isActive: true,
        },
        {
          slot: BannerSlot.KURTI_SPOTLIGHT,
          badge: "KURTI & SUIT COLLECTION",
          title: "Everyday Grace, Jaipur Craft",
          subtitle:
            "Breathable Lucknowi Chikankari kurtis and gota patti Chanderi suit sets crafted for all-day comfort.",
          ctaLabel: "Shop Kurti Collection",
          ctaHref: "#trending-collections",
          imageUrl: "/images/split-everyday-clean.jpg",
          sortOrder: 1,
          isActive: true,
        },
        {
          slot: BannerSlot.INSTAGRAM_TILE,
          badge: "Sarees",
          title: "Royal Burgundy Banarasi Silk for Bridal Phere",
          imageUrl: "/images/prod-saree-burgundy.jpg",
          ctaHref: "#trending-collections",
          sortOrder: 1,
          isActive: true,
        },
        {
          slot: BannerSlot.INSTAGRAM_TILE,
          badge: "Lehengas",
          title: "Rose Champagne Mirror Lehenga in Motion",
          imageUrl: "/images/prod-lehenga-pastel.jpg",
          ctaHref: "#trending-collections",
          sortOrder: 2,
          isActive: true,
        },
        {
          slot: BannerSlot.INSTAGRAM_TILE,
          badge: "Suit Sets",
          title: "Jaipur Gota Patti Suit Set",
          imageUrl: "/images/prod-kurta-anarkali.jpg",
          ctaHref: "#trending-collections",
          sortOrder: 3,
          isActive: true,
        },
        {
          slot: BannerSlot.INSTAGRAM_TILE,
          badge: "Kurtis",
          title: "Handwoven Lucknowi Chikankari Kurti",
          imageUrl: "/images/prod-kurti-ivory.jpg",
          ctaHref: "#trending-collections",
          sortOrder: 4,
          isActive: true,
        },
        {
          slot: BannerSlot.INSTAGRAM_TILE,
          badge: "Co-ord Sets",
          title: "Festive Indo-Western Co-ord Silhouette",
          imageUrl: "/images/prod-coord-burgundy.jpg",
          ctaHref: "#trending-collections",
          sortOrder: 5,
          isActive: true,
        },
        {
          slot: BannerSlot.INSTAGRAM_TILE,
          badge: "Accessories",
          title: "Heirloom Kundan Bridal Choker",
          imageUrl: "/images/prod-jewellery-kundan.jpg",
          ctaHref: "#trending-collections",
          sortOrder: 6,
          isActive: true,
        },
      ],
    });
  }

  const sectionSeeds = [
    { key: "hero_carousel", title: "Hero Fashion Carousel", sortOrder: 1 },
    { key: "shop_by_category", title: "Shop by Category", sortOrder: 2 },
    { key: "new_arrivals", title: "New Arrivals", sortOrder: 3 },
    { key: "bestsellers", title: "Bestsellers", sortOrder: 4 },
    { key: "festive_banner", title: "Festive Collection Banner", sortOrder: 5 },
    { key: "saree_collection", title: "Saree Collection", sortOrder: 6 },
    { key: "kurti_collection", title: "Kurti Collection", sortOrder: 7 },
    { key: "trending_collections", title: "Trending Collections", sortOrder: 8 },
    { key: "customer_reviews", title: "Customer Reviews", sortOrder: 9 },
    { key: "instagram_gallery", title: "Instagram Gallery", sortOrder: 10 },
    { key: "newsletter", title: "Newsletter Subscription", sortOrder: 11 },
  ];
  for (const sec of sectionSeeds) {
    await prisma.homepageSection.upsert({
      where: { key: sec.key },
      update: {},
      create: sec,
    });
  }

  const footerSeeds = [
    {
      heading: "Shop Ladies Wear",
      sortOrder: 1,
      linksJson: [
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
      sortOrder: 2,
      linksJson: [
        { label: "Contact Us", href: "/contact" },
        { label: "Track Your Order", href: "/account" },
        { label: "Shipping & Delivery", href: "/#footer" },
        { label: "7-Day Easy Returns", href: "/#footer" },
        { label: "Size & Drape Guide", href: "/#footer" },
        { label: "Customer Reviews", href: "/#customer-reviews" },
      ],
    },
    {
      heading: "Shree Shyam House",
      sortOrder: 3,
      linksJson: [
        { label: "Our Heritage Story", href: "/#saree-collection" },
        { label: "Artisan Craftsmanship", href: "/#kurti-collection" },
        { label: "Instagram Lookbook", href: "/#instagram-gallery" },
        { label: "Privacy Policy", href: "/#footer" },
        { label: "Terms of Service", href: "/#footer" },
      ],
    },
  ];
  for (const col of footerSeeds) {
    await prisma.footerColumn.upsert({
      where: { heading: col.heading },
      update: {},
      create: col,
    });
  }

  console.log("Neon database seed completed (categories + 10 products + variants + stock + SHYAM10 + 360 CMS).");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
