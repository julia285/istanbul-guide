import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { prisma } from "@istanbul-guide/db";
import { EmptyState } from "@/components/empty-state";
import { Link } from "@/i18n/navigation";
import { PlaceMap } from "@/components/place-map";
import type { PlaceMapPin } from "@/components/place-map-inner";
import { sectionMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMetadata(locale, "landmarks", "/landmarks");
}

export default async function LandmarksPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ view?: string }>;
}) {
  const { locale } = await params;
  const { view } = await searchParams;
  const isMapView = view === "map";
  setRequestLocale(locale);
  const t = await getTranslations("landmarks");

  const [landmarks, districts] = await Promise.all([
    prisma.place.findMany({
      where: { status: "PUBLISHED", category: { slug: "landmarks" } },
      orderBy: { publishedAt: "desc" },
      take: 48,
      include: {
        translations: { where: { locale } },
        district: { include: { translations: { where: { locale } } } },
        tags: { include: { tag: { include: { translations: { where: { locale } } } } } },
      },
    }),
    prisma.district.findMany({
      where: { places: { some: { status: "PUBLISHED", category: { slug: "landmarks" } } } },
      include: { translations: { where: { locale } } },
      orderBy: { slug: "asc" },
    }),
  ]);

  const pins: PlaceMapPin[] = landmarks
    .map((place) => {
      const translation = place.translations[0];
      if (!translation || place.lat == null || place.lng == null) return null;
      return {
        id: place.id,
        name: translation.name,
        lat: place.lat,
        lng: place.lng,
        href: `/${locale}/landmarks/${translation.slug}`,
        categoryLabel: place.district?.translations[0]?.name ?? "",
      };
    })
    .filter((pin): pin is PlaceMapPin => pin !== null);

  return (
    <div className="mx-auto max-w-5xl px-5 py-14">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold text-(--color-teal-900)">{t("title")}</h1>
          <p className="mt-2 text-(--color-ink)/60">{t("subtitle")}</p>
        </div>
        <div className="flex shrink-0 rounded-full border border-black/10 bg-white p-1">
          <Link
            href="/landmarks"
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              !isMapView ? "bg-(--color-teal-900) text-white" : "text-(--color-ink)/60"
            }`}
          >
            {t("viewList")}
          </Link>
          <Link
            href="/landmarks?view=map"
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              isMapView ? "bg-(--color-teal-900) text-white" : "text-(--color-ink)/60"
            }`}
          >
            {t("viewMap")}
          </Link>
        </div>
      </div>

      {districts.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {districts.map((district) => (
            <Link
              key={district.id}
              href={`/landmarks/${district.slug}`}
              className="rounded-full bg-white px-4 py-1.5 text-sm font-medium text-(--color-ink)/60 transition hover:bg-(--color-teal-50)"
            >
              {district.translations[0]?.name ?? district.slug}
            </Link>
          ))}
        </div>
      )}

      {landmarks.length === 0 ? (
        <EmptyState title={t("empty")} detail={t("emptyDetail")} />
      ) : isMapView ? (
        <div className="mt-8 h-[65vh] overflow-hidden rounded-2xl border border-black/5 shadow-sm">
          <PlaceMap pins={pins} />
        </div>
      ) : (
        <ul className="mt-8 grid gap-5 sm:grid-cols-2">
          {landmarks.map((place) => {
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
                {translation?.slug ? <Link href={`/landmarks/${translation.slug}`}>{card}</Link> : card}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
