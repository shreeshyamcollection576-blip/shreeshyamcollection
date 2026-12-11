import { NAV_ITEMS } from "@/data/navigation";
import type { CmsNavigationItem } from "@/types/cms";
import type { NavItem } from "@/types/storefront";

export function mapCmsNavItems(items: CmsNavigationItem[]): NavItem[] {
  const defaultMegaBySlug = new Map(
    NAV_ITEMS.filter((n) => n.megaMenu).map((n) => [n.slug, n.megaMenu])
  );

  return items.map((item) => {
    const megaFromJson =
      item.megaMenuJson &&
      typeof item.megaMenuJson === "object" &&
      "columns" in item.megaMenuJson
        ? (item.megaMenuJson as NavItem["megaMenu"])
        : defaultMegaBySlug.get(item.slug);

    return {
      label: item.label,
      slug: item.slug,
      href: item.href,
      highlight: item.isHighlighted,
      ...(megaFromJson ? { megaMenu: megaFromJson } : {}),
    };
  });
}
