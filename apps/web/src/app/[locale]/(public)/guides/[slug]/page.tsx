import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { prisma } from "@istanbul-guide/db";
import { Link } from "@/i18n/navigation";
import { PlaceMap } from "@/components/place-map";
import type { PlaceMapPin } from "@/components/place-map-inner";
import { detailAlternates, itemListJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

async function getGuide(locale: string, slug: string) {
  const translation = await prisma.articleTranslation.findUnique({
    where: { locale_slug: { locale, slug } },
    include: {
      article: {
        include: {
          items: {
            orderBy: { position: "asc" },
            include: {
              place: {
                include: {
                  category: true,
                  translations: { where: { locale } },
                  district: { include: { translations: { where: { locale } } } },
                },
              },
              event: {
                include: {
                  translations: { where: { locale } },
                  district: { include: { translations: { where: { locale } } } },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!translation) return null;
  if (translation.article.status !== "PUBLISHED" || translation.article.type !== "GUIDE") return null;
  return translation;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const translation = await getGuide(locale, slug);
  if (!translation) return {};

  return {
    title: translation.metaTitle ?? translation.title,
    description: translation.metaDescription ?? undefined,
    alternates: await detailAlternates(locale, "/guides", { articleId: translation.articleId }),
    openGraph: {
      title: translation.ogTitle ?? translation.metaTitle ?? translation.title,
      description: translation.ogDescription ?? translation.metaDescription ?? undefined,
    },
  };
}

export default async function GuideDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const translation = await getGuide(locale, slug);
  if (!translation) notFound();

  const { article } = translation;
  const t = await getTranslations("guides");

  // Route-map pins: only Place stops carry lat/lng today (Event doesn't),
  // so an Event-only guide simply renders without a map — the numbered
  // list below still works regardless.
  const pins: PlaceMapPin[] = article.items
    .map((item) => {
      const place = item.place;
      const placeTranslation = place?.translations[0];
      if (!place || !placeTranslation || place.lat == null || place.lng == null) return null;
      return {
        id: place.id,
        name: placeTranslation.name,
        lat: place.lat,
        lng: place.lng,
        href: `/${locale}/${place.category.slug}/${placeTranslation.slug}`,
        categoryLabel: place.district?.translations[0]?.name ?? "",
      };
    })
    .filter((pin): pin is PlaceMapPin => pin !== null);

  const jsonLd = itemListJsonLd(
    locale,
    translation.title,
    `/guides/${slug}`,
    article.items.flatMap((item) => {
      const placeTranslation = item.place?.translations[0];
      const eventTranslation = item.event?.translations[0];
      if (item.place && placeTranslation) {
        return [{ name: placeTranslation.name, path: `/${item.place.category.slug}/${placeTranslation.slug}` }];
      }
      if (eventTranslation) return [{ name: eventTranslation.name, path: `/events/${eventTranslation.slug}` }];
      return [];
    }),
  );

  return (
    <div className="mx-auto max-w-3xl px-5 py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <Link href="/guides" className="text-sm font-medium text-(--color-teal-700) hover:underline">
        ← {t("back")}
      </Link>

      <h1 className="font-display mt-4 text-3xl font-semibold text-(--color-teal-900) sm:text-4xl">
        {translation.title}
      </h1>

      <p className="mt-6 whitespace-pre-line text-base leading-relaxed text-(--color-ink)/80">
        {translation.body}
      </p>

      {pins.length > 1 && (
        <div className="mt-8 h-[50vh] overflow-hidden rounded-2xl border border-black/5 shadow-sm">
          <PlaceMap pins={pins} route />
        </div>
      )}

      <ol className="mt-10 flex flex-col gap-4">
        {article.items.map((item, index) => {
          // Guide items are Places (restaurants/cafes/museums, each with
          // its own category route) or Events — link built accordingly
          // rather than assuming a single content type like /collections
          // does, since a neighborhood guide naturally spans several.
          const placeTranslation = item.place?.translations[0];
          const eventTranslation = item.event?.translations[0];
          const name = placeTranslation?.name ?? eventTranslation?.name;
          const description = placeTranslation?.description ?? eventTranslation?.description;
          const meta = item.place
            ? (item.place.district?.translations[0]?.name ?? item.place.addressText)
            : item.event?.district?.translations[0]?.name;
          const href = item.place && placeTranslation
            ? `/${item.place.category.slug}/${placeTranslation.slug}`
            : item.event && eventTranslation
              ? `/events/${eventTranslation.slug}`
              : null;

          if (!name) return null;
          const card = (
            <>
              <div className="flex items-baseline gap-3">
                <span className="font-display text-xl font-semibold text-(--color-terracotta-500)">
                  {index + 1}
                </span>
                <h2 className="font-display text-lg font-semibold text-(--color-teal-900)">{name}</h2>
              </div>
              {description && (
                <p className="mt-1.5 line-clamp-2 text-sm text-(--color-ink)/60">{description}</p>
              )}
              {meta && (
                <p className="mt-2 text-xs font-medium uppercase tracking-wide text-(--color-ink)/40">{meta}</p>
              )}
            </>
          );
          return (
            <li
              key={item.id}
              className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm transition hover:shadow-md"
            >
              {href ? <Link href={href}>{card}</Link> : card}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
