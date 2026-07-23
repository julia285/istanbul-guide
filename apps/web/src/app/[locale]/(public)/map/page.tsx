import { getTranslations, setRequestLocale } from "next-intl/server";
import { prisma } from "@istanbul-guide/db";
import { PlaceMap } from "@/components/place-map";
import type { PlaceMapPin } from "@/components/place-map-inner";

export const dynamic = "force-dynamic";

export default async function MapPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("map");

  const places = await prisma.place.findMany({
    where: {
      status: "PUBLISHED",
      category: { slug: { in: ["restaurants", "cafes"] } },
      lat: { not: null },
      lng: { not: null },
    },
    include: {
      translations: { where: { locale } },
      category: { include: { translations: { where: { locale } } } },
    },
  });

  const pins: PlaceMapPin[] = places
    .map((place) => {
      const translation = place.translations[0];
      if (!translation || place.lat == null || place.lng == null) return null;
      const basePath = place.category.slug === "cafes" ? "cafes" : "restaurants";
      return {
        id: place.id,
        name: translation.name,
        lat: place.lat,
        lng: place.lng,
        href: `/${locale}/${basePath}/${translation.slug}`,
        categoryLabel: place.category.translations[0]?.name ?? place.category.slug,
      };
    })
    .filter((pin): pin is PlaceMapPin => pin !== null);

  return (
    <div className="mx-auto max-w-5xl px-5 py-14">
      <h1 className="font-display text-3xl font-semibold text-(--color-teal-900)">{t("title")}</h1>
      <p className="mt-2 text-(--color-ink)/60">{t("subtitle")}</p>

      <div className="mt-8 h-[70vh] overflow-hidden rounded-2xl border border-black/5 shadow-sm">
        <PlaceMap pins={pins} />
      </div>

      <p className="mt-3 text-xs text-(--color-ink)/40">
        {pins.length} {t("pinCount")}
      </p>
    </div>
  );
}
