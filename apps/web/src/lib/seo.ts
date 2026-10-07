import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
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
