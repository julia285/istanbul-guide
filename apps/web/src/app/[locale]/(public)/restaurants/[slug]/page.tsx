import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { prisma } from "@istanbul-guide/db";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "@/components/empty-state";
import { PlaceMap } from "@/components/place-map";
import type { PlaceMapPin } from "@/components/place-map-inner";

export const dynamic = "force-dynamic";

const SITE_BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://istanbul-guide-delta.vercel.app";
const CUISINE_TAG_SLUGS = ["turkish-cuisine", "italian-cuisine", "japanese-cuisine", "seafood"];

async function getPlace(locale: string, slug: string) {
  const translation = await prisma.placeTranslation.findUnique({
    where: { locale_slug: { locale, slug } },
    include: {
      place: {
        include: {
          category: { include: { translations: { where: { locale } } } },
          district: { include: { translations: { where: { locale } } } },
          tags: { include: { tag: { include: { translations: { where: { locale } } } } } },
        },
      },
    },
  });

  if (!translation) return null;
  if (translation.place.status !== "PUBLISHED" || translation.place.category.slug !== "restaurants") {
    return null;
  }
  return translation;
}

// Programmatic SEO: a slug that isn't an individual restaurant might be a
// district or cuisine tag — /restaurants/kadikoy and
// /restaurants/italian-cuisine are real, crawlable archive pages generated
// from taxonomy that already exists, not new content.
async function getDistrictArchive(locale: string, slug: string) {
  const district = await prisma.district.findUnique({
    where: { slug },
    include: { translations: { where: { locale } } },
  });
  if (!district) return null;

  const places = await prisma.place.findMany({
    where: { status: "PUBLISHED", category: { slug: "restaurants" }, districtId: district.id },
    orderBy: { publishedAt: "desc" },
    take: 48,
    include: {
      translations: { where: { locale } },
      district: { include: { translations: { where: { locale } } } },
    },
  });
  return { kind: "district" as const, taxonomy: district, places };
}

async function getCuisineArchive(locale: string, slug: string) {
  if (!CUISINE_TAG_SLUGS.includes(slug)) return null;
  const tag = await prisma.tag.findUnique({
    where: { slug },
    include: { translations: { where: { locale } } },
  });
  if (!tag) return null;

  const places = await prisma.place.findMany({
    where: {
      status: "PUBLISHED",
      category: { slug: "restaurants" },
      tags: { some: { tag: { slug } } },
    },
    orderBy: { publishedAt: "desc" },
    take: 48,
    include: {
      translations: { where: { locale } },
      district: { include: { translations: { where: { locale } } } },
    },
  });
  return { kind: "cuisine" as const, taxonomy: tag, places };
}

async function getArchive(locale: string, slug: string) {
  return (await getDistrictArchive(locale, slug)) ?? (await getCuisineArchive(locale, slug));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const translation = await getPlace(locale, slug);
  if (translation) {
    return {
      title: translation.metaTitle ?? translation.name,
      description: translation.metaDescription ?? undefined,
      keywords: translation.keywords,
      alternates: translation.canonicalUrl ? { canonical: translation.canonicalUrl } : undefined,
      openGraph: {
        title: translation.ogTitle ?? translation.metaTitle ?? translation.name,
        description: translation.ogDescription ?? translation.metaDescription ?? undefined,
      },
    };
  }

  const archive = await getArchive(locale, slug);
  if (!archive) return {};
  const name = archive.taxonomy.translations[0]?.name ?? slug;
  const title =
    archive.kind === "district"
      ? locale === "tr"
        ? `${name}'de Restoranlar`
        : `Restaurants in ${name}, Istanbul`
      : locale === "tr"
        ? `İstanbul'da ${name}`
        : `Best ${name} in Istanbul`;
  return {
    title,
    alternates: { canonical: `${SITE_BASE_URL}/${locale}/restaurants/${slug}` },
  };
}

function priceTierLabel(tier: string | null, t: (key: string) => string): string | null {
  if (tier === "MODERATE") return t("priceModerate");
  if (tier === "EXPENSIVE") return t("priceExpensive");
  return null;
}

const PRICE_RANGE_SYMBOLS: Record<string, string> = {
  BUDGET: "$",
  MODERATE: "$$",
  EXPENSIVE: "$$$",
};

// No SEO agent runs for restaurants (manually curated / admin-entered, not
// pipeline-generated), so translation.schemaJsonLd is never populated —
// build the Schema.org Restaurant object deterministically from fields we
// already have, rather than leaving restaurant pages with no structured
// data at all.
function buildRestaurantJsonLd(
  translation: NonNullable<Awaited<ReturnType<typeof getPlace>>>,
): Record<string, unknown> {
  const { place } = translation;
  const cuisineNames = place.tags
    .filter(({ tag }) => CUISINE_TAG_SLUGS.includes(tag.slug))
    .map(({ tag }) => tag.translations[0]?.name ?? tag.slug);
  const contact = place.contact as { website?: string } | null;

  return {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: translation.name,
    description: translation.description,
    url: translation.canonicalUrl ?? undefined,
    ...(contact?.website ? { sameAs: contact.website } : {}),
    ...(place.addressText
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress: place.addressText,
            addressLocality: place.district?.translations[0]?.name,
            addressCountry: "TR",
          },
        }
      : {}),
    ...(cuisineNames.length > 0 ? { servesCuisine: cuisineNames } : {}),
    ...(place.priceTier && PRICE_RANGE_SYMBOLS[place.priceTier]
      ? { priceRange: PRICE_RANGE_SYMBOLS[place.priceTier] }
      : {}),
  };
}

function ArchivePage({
  locale,
  slug,
  archive,
  isMapView,
}: {
  locale: string;
  slug: string;
  archive: NonNullable<Awaited<ReturnType<typeof getArchive>>>;
  isMapView: boolean;
}) {
  const name = archive.taxonomy.translations[0]?.name ?? slug;
  const title =
    archive.kind === "district"
      ? locale === "tr"
        ? `${name}'de Restoranlar`
        : `Restaurants in ${name}`
      : locale === "tr"
        ? `İstanbul'da ${name}`
        : `Best ${name} in Istanbul`;

  const pins: PlaceMapPin[] = archive.places
    .map((place) => {
      const translation = place.translations[0];
      if (!translation || place.lat == null || place.lng == null) return null;
      return {
        id: place.id,
        name: translation.name,
        lat: place.lat,
        lng: place.lng,
        href: `/${locale}/restaurants/${translation.slug}`,
        categoryLabel: place.district?.translations[0]?.name ?? "",
      };
    })
    .filter((pin): pin is PlaceMapPin => pin !== null);

  return (
    <div className="mx-auto max-w-5xl px-5 py-14">
      <Link href="/restaurants" className="text-sm font-medium text-(--color-teal-700) hover:underline">
        ← {locale === "tr" ? "Restoranlar" : "Restaurants"}
      </Link>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-semibold text-(--color-teal-900)">{title}</h1>
        <div className="flex shrink-0 rounded-full border border-black/10 bg-white p-1">
          <Link
            href={`/restaurants/${slug}`}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              !isMapView ? "bg-(--color-teal-900) text-white" : "text-(--color-ink)/60"
            }`}
          >
            {locale === "tr" ? "Liste" : "List"}
          </Link>
          <Link
            href={`/restaurants/${slug}?view=map`}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              isMapView ? "bg-(--color-teal-900) text-white" : "text-(--color-ink)/60"
            }`}
          >
            {locale === "tr" ? "Harita" : "Map"}
          </Link>
        </div>
      </div>

      {archive.places.length === 0 ? (
        <EmptyState
          title={locale === "tr" ? "Henüz yayınlanan yok" : "Nothing published yet"}
          detail=""
        />
      ) : isMapView ? (
        <div className="mt-8 h-[65vh] overflow-hidden rounded-2xl border border-black/5 shadow-sm">
          <PlaceMap pins={pins} />
        </div>
      ) : (
        <ul className="mt-8 grid gap-5 sm:grid-cols-2">
          {archive.places.map((place) => {
            const translation = place.translations[0];
            const card = (
              <>
                <h2 className="font-display text-lg font-semibold text-(--color-teal-900)">
                  {translation?.name ?? place.id}
                </h2>
                {translation?.description && (
                  <p className="mt-1.5 line-clamp-2 text-sm text-(--color-ink)/60">
                    {translation.description}
                  </p>
                )}
                {place.addressText && (
                  <p className="mt-3 text-sm text-(--color-ink)/50">{place.addressText}</p>
                )}
                {place.district?.translations[0] && (
                  <p className="mt-1 text-xs font-medium uppercase tracking-wide text-(--color-terracotta-500)">
                    {place.district.translations[0].name}
                  </p>
                )}
              </>
            );
            return (
              <li
                key={place.id}
                className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm transition hover:shadow-md"
              >
                {translation?.slug ? <Link href={`/restaurants/${translation.slug}`}>{card}</Link> : card}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default async function RestaurantDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ view?: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const translation = await getPlace(locale, slug);

  if (!translation) {
    const archive = await getArchive(locale, slug);
    if (archive) {
      const { view } = await searchParams;
      return <ArchivePage locale={locale} slug={slug} archive={archive} isMapView={view === "map"} />;
    }
    notFound();
  }

  const { place } = translation;
  const t = await getTranslations("restaurants");
  const cuisineTags = place.tags.filter(({ tag }) => CUISINE_TAG_SLUGS.includes(tag.slug));
  const otherTags = place.tags.filter(({ tag }) => !CUISINE_TAG_SLUGS.includes(tag.slug));
  const contact = place.contact as { website?: string } | null;
  const priceLabel = priceTierLabel(place.priceTier, t);

  const jsonLd = translation.schemaJsonLd ?? buildRestaurantJsonLd(translation);

  return (
    <div className="mx-auto max-w-3xl px-5 py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <Link href="/restaurants" className="text-sm font-medium text-(--color-teal-700) hover:underline">
        ← {t("back")}
      </Link>

      <h1 className="font-display mt-4 text-3xl font-semibold text-(--color-teal-900) sm:text-4xl">
        {translation.name}
      </h1>

      <div className="mt-4 flex flex-wrap gap-2 text-xs font-medium uppercase tracking-wide text-(--color-terracotta-500)">
        {cuisineTags.map(({ tag }) => (
          <span key={tag.id}>{tag.translations[0]?.name ?? tag.slug}</span>
        ))}
        {place.district?.translations[0] && <span>· {place.district.translations[0].name}</span>}
        {priceLabel && <span>· {priceLabel}</span>}
      </div>

      <p className="mt-6 whitespace-pre-line text-base leading-relaxed text-(--color-ink)/80">
        {translation.description}
      </p>

      {place.addressText && (
        <div className="mt-8">
          <p className="text-xs font-medium uppercase tracking-wide text-(--color-ink)/40">
            {t("address")}
          </p>
          <p className="mt-1 text-sm text-(--color-ink)/70">{place.addressText}</p>
        </div>
      )}

      {(contact?.website || place.sourceUrl) && (
        <div className="mt-8 flex flex-wrap items-center gap-4">
          {contact?.website && (
            <a
              href={contact.website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-(--color-terracotta-500) px-6 py-3 text-sm font-semibold text-white transition hover:bg-(--color-terracotta-600)"
            >
              {t("visitWebsite")}
              <span aria-hidden>↗</span>
            </a>
          )}
          {place.sourceUrl && place.sourceUrl !== contact?.website && (
            <a
              href={place.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-medium text-(--color-teal-700) hover:underline"
            >
              {t("readSource")}
            </a>
          )}
        </div>
      )}
      {(contact?.website || place.sourceUrl) && (
        <p className="mt-2 text-xs text-(--color-ink)/40">{t("sourceNote")}</p>
      )}

      {otherTags.length > 0 && (
        <div className="mt-8 flex flex-wrap gap-2">
          {otherTags.map(({ tag }) => (
            <span
              key={tag.id}
              className="rounded-full bg-(--color-teal-50) px-3 py-1 text-xs font-medium text-(--color-teal-700)"
            >
              {tag.translations[0]?.name ?? tag.slug}
            </span>
          ))}
        </div>
      )}

      {place.category.translations[0] && (
        <p className="mt-8 text-sm text-(--color-ink)/50">{place.category.translations[0].name}</p>
      )}
    </div>
  );
}
