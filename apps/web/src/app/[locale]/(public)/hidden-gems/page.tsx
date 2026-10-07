import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { prisma } from "@istanbul-guide/db";
import { EmptyState } from "@/components/empty-state";
import { Link } from "@/i18n/navigation";
import { sectionMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMetadata(locale, "hiddenGems", "/hidden-gems");
}

// Cross-category tag page: "hidden-gem" is a Tag applied to Places
// (restaurants, cafes, ...) rather than a Category, so this isn't a
// district/cuisine archive like /restaurants/[slug] — it pulls published
// Places by tag across every place category and links each card back to
// its real category route (/restaurants/slug or /cafes/slug).
export default async function HiddenGemsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("hiddenGems");

  const places = await prisma.place.findMany({
    where: { status: "PUBLISHED", tags: { some: { tag: { slug: "hidden-gem" } } } },
    orderBy: { publishedAt: "desc" },
    include: {
      translations: { where: { locale } },
      category: { include: { translations: { where: { locale } } } },
      district: { include: { translations: { where: { locale } } } },
    },
  });

  return (
    <div className="mx-auto max-w-5xl px-5 py-14">
      <h1 className="font-display text-3xl font-semibold text-(--color-teal-900)">{t("title")}</h1>
      <p className="mt-2 text-(--color-ink)/60">{t("subtitle")}</p>

      {places.length === 0 ? (
        <EmptyState title={t("empty")} detail={t("emptyDetail")} />
      ) : (
        <ul className="mt-8 grid gap-5 sm:grid-cols-2">
          {places.map((place) => {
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
                <p className="mt-1 text-xs font-medium uppercase tracking-wide text-(--color-terracotta-500)">
                  {place.category.translations[0]?.name ?? place.category.slug}
                  {place.district?.translations[0] ? ` · ${place.district.translations[0].name}` : ""}
                </p>
              </>
            );
            return (
              <li
                key={place.id}
                className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm transition hover:shadow-md"
              >
                {translation?.slug ? (
                  <Link href={`/${place.category.slug}/${translation.slug}`}>{card}</Link>
                ) : (
                  card
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
