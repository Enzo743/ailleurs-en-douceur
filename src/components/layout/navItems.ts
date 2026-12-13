import type { SiteContentMap } from "@/lib/content";

export interface NavChildItem {
  label: string;
  href: string;
}

export interface NavItem {
  label: string;
  href: string;
  children?: NavChildItem[];
}

export function getNavItems(c: SiteContentMap): NavItem[] {
  return [
    { label: "Accueil", href: "/" },
    { label: "A propos", href: "/a-propos" },
    {
      label: "Mes offres en douceur",
      href: "/offres",
      children: [
        { label: c["offers/offer1-title"], href: "/offres/impulsion-douce" },
        { label: c["offers/offer2-title"], href: "/offres/echappee-douce" },
        { label: c["offers/offer3-title"], href: "/offres/lune-de-douceurs" },
      ],
    },
    { label: "Blog inspirations", href: "/blog" },
    { label: "Contact", href: "/contact" },
  ];
}
