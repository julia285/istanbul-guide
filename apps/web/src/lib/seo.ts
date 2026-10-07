import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { prisma } from "@istanbul-guide/db";
import { DEFAULT_LOCALE, LOCALES } from "@istanbul-guide/shared";
import { SITE_BASE_URL } from "@/lib/site-url";

// hreflang alternates for a page that exists in every locale. `pathFor`
// returns the locale-less path ("/events", "/restaurants/kronotrop") —
// detail pages pass a function because slugs differ per locale; a locale
// with no translation returns null and is left out.
export function localeAlternates(
  locale: string,
  pathFor: (locale: string) => string | null,
): NonNullable<Metadata["alternates"]> {
  const languages: Record<string, string> = {};
  for (const candidate of LOCALES) {
    const path = pathFor(candidate);
    if (path !== null) languages[candidate] = `${SITE_BASE_URL}/${candidate}${path}`;
  }
  const defaultUrl = languages[DEFAULT_LOCALE];
  if (defaultUrl) languages["x-default"] = defaultUrl;

  const ownPath = pathFor(locale);
  return {
    canonical: ownPath !== null ? `${SITE_BASE_URL}/${locale}${ownPath}` : undefined,
    languages,
  };
}

// Metadata for a section landing page whose path is the same in every
// locale, titled from that section's existing "title"/"subtitle" messages.
export async function sectionMetadata(locale: string, namespace: string, path: string): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace });
  return {
    title: t("title"),
    description: t("subtitle"),
    alternates: localeAlternates(locale, () => path),
    openGraph: { title: t("title"), description: t("subtitle") },
  };
}

// Slug per locale for one entity — detail-page slugs are translated, so
// hreflang has to look up the sibling translation's slug.
export async function translatedSlugs(
  entity: { placeId: string } | { eventId: string } | { articleId: string },
): Promise<Record<string, string>> {
  const select = { locale: true, slug: true } as const;
  const rows =
    "placeId" in entity
      ? await prisma.placeTranslation.findMany({ where: { placeId: entity.placeId }, select })
      : "eventId" in entity
        ? await prisma.eventTranslation.findMany({ where: { eventId: entity.eventId }, select })
        : await prisma.articleTranslation.findMany({ where: { articleId: entity.articleId }, select });
  return Object.fromEntries(rows.map((row) => [row.locale, row.slug]));
}

// hreflang for a detail page under `section` (e.g. "/restaurants"), keeping
// the translation's stored canonicalUrl when it has one.
export async function detailAlternates(
  locale: string,
  section: string,
  entity: Parameters<typeof translatedSlugs>[0],
  storedCanonical?: string | null,
): Promise<NonNullable<Metadata["alternates"]>> {
  const slugs = await translatedSlugs(entity);
  const alternates = localeAlternates(locale, (l) => (slugs[l] ? `${section}/${slugs[l]}` : null));
  return storedCanonical ? { ...alternates, canonical: storedCanonical } : alternates;
}

// Schema.org ItemList for ordered roundups (collections, guides). `path` is
// locale-less; items without a page of their own are listed by name only.
export function itemListJsonLd(
  locale: string,
  name: string,
  path: string,
  items: { name: string; path: string | null }[],
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    url: `${SITE_BASE_URL}/${locale}${path}`,
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      ...(item.path ? { url: `${SITE_BASE_URL}/${locale}${item.path}` } : {}),
    })),
  };
}
