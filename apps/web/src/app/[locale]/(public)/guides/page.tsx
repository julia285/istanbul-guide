import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { prisma } from "@istanbul-guide/db";
import { EmptyState } from "@/components/empty-state";
import { Link } from "@/i18n/navigation";
import { sectionMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMetadata(locale, "guides", "/guides");
}

export default async function GuidesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("guides");

  const guides = await prisma.article.findMany({
    where: { status: "PUBLISHED", type: "GUIDE" },
    orderBy: { publishedAt: "desc" },
    include: {
      translations: { where: { locale } },
      items: { select: { id: true } },
    },
  });

  return (
    <div className="mx-auto max-w-5xl px-5 py-14">
      <h1 className="font-display text-3xl font-semibold text-(--color-teal-900)">{t("title")}</h1>
      <p className="mt-2 text-(--color-ink)/60">{t("subtitle")}</p>

      {guides.length === 0 ? (
        <EmptyState title={t("empty")} detail={t("emptyDetail")} />
      ) : (
        <ul className="mt-8 grid gap-5 sm:grid-cols-2">
          {guides.map((article) => {
            const translation = article.translations[0];
            if (!translation) return null;
            return (
              <li
                key={article.id}
                className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm transition hover:shadow-md"
              >
                <Link href={`/guides/${translation.slug}`}>
                  <h2 className="font-display text-lg font-semibold text-(--color-teal-900)">
                    {translation.title}
                  </h2>
                  {translation.body && (
                    <p className="mt-1.5 line-clamp-3 text-sm text-(--color-ink)/60">{translation.body}</p>
                  )}
                  <p className="mt-3 text-xs font-medium uppercase tracking-wide text-(--color-terracotta-500)">
                    {article.items.length} {t("stops")}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
