import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { prisma } from "@istanbul-guide/db";
import { upcomingEventWhere } from "@istanbul-guide/shared";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "@/components/empty-state";
import { detailAlternates, localeAlternates } from "@/lib/seo";

export const dynamic = "force-dynamic";

async function getEvent(locale: string, slug: string) {
  const translation = await prisma.eventTranslation.findUnique({
    where: { locale_slug: { locale, slug } },
    include: {
      event: {
        include: {
          category: { include: { translations: { where: { locale } } } },
          district: { include: { translations: { where: { locale } } } },
          tags: { include: { tag: { include: { translations: { where: { locale } } } } } },
        },
      },
    },
  });

  if (!translation) return null;
  // Draft/review/rejected items aren't meant to be publicly reachable —
  // only published (visible now) or expired (kept up, noindexed) are.
  if (translation.event.status !== "PUBLISHED" && translation.event.status !== "EXPIRED") {
    return null;
  }
  return translation;
}

// Programmatic SEO: a slug that isn't an individual event might be a
// category or district — /events/concerts and /events/kadikoy are real,
// crawlable archive pages generated from taxonomy that already exists,
// not new content. Tried in this order after the event lookup misses.
async function getCategoryArchive(locale: string, slug: string) {
  // Category is shared with Place ("restaurants"/"cafes" are categories
  // too) — require at least one event so those slugs fall through to the
  // district check instead of resolving as permanently-empty archives.
  const category = await prisma.category.findFirst({
    where: { slug, events: { some: {} } },
    include: { translations: { where: { locale } } },
  });
  if (!category) return null;

  const events = await prisma.event.findMany({
    where: { status: "PUBLISHED", categoryId: category.id, ...upcomingEventWhere() },
    orderBy: { startAt: "asc" },
    take: 48,
    include: {
      translations: { where: { locale } },
      district: { include: { translations: { where: { locale } } } },
    },
  });
  return { kind: "category" as const, taxonomy: category, events };
}

async function getDistrictArchive(locale: string, slug: string) {
  const district = await prisma.district.findUnique({
    where: { slug },
    include: { translations: { where: { locale } } },
  });
  if (!district) return null;

  const events = await prisma.event.findMany({
    where: { status: "PUBLISHED", districtId: district.id, ...upcomingEventWhere() },
    orderBy: { startAt: "asc" },
    take: 48,
    include: {
      translations: { where: { locale } },
      district: { include: { translations: { where: { locale } } } },
    },
  });
  return { kind: "district" as const, taxonomy: district, events };
}

async function getArchive(locale: string, slug: string) {
  return (await getCategoryArchive(locale, slug)) ?? (await getDistrictArchive(locale, slug));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const translation = await getEvent(locale, slug);
  if (translation) {
    return {
      title: translation.metaTitle ?? translation.name,
      description: translation.metaDescription ?? undefined,
      keywords: translation.keywords,
      alternates: await detailAlternates(locale, "/events", { eventId: translation.eventId }, translation.canonicalUrl),
      openGraph: {
        title: translation.ogTitle ?? translation.metaTitle ?? translation.name,
        description: translation.ogDescription ?? translation.metaDescription ?? undefined,
      },
      robots: translation.event.status === "EXPIRED" ? { index: false, follow: true } : undefined,
    };
  }

  const archive = await getArchive(locale, slug);
  if (!archive) return {};
  const name = archive.taxonomy.translations[0]?.name ?? slug;
  const title =
    archive.kind === "category"
      ? locale === "tr"
        ? `${name} Etkinlikleri`
        : `${name} in Istanbul`
      : locale === "tr"
        ? `${name}'de Etkinlikler`
        : `Events in ${name}, Istanbul`;
  return {
    title,
    alternates: localeAlternates(locale, () => `/events/${slug}`),
  };
}

function formatPrice(price: unknown, locale: string): string | null {
  if (!price || typeof price !== "object") return null;
  const p = price as { isFree?: boolean; amount?: number; currency?: string };
  if (p.isFree) return locale === "tr" ? "Ücretsiz" : "Free";
  if (typeof p.amount === "number") {
    return new Intl.NumberFormat(locale, { style: "currency", currency: p.currency ?? "TRY" }).format(
      p.amount,
    );
  }
  return null;
}

function ArchivePage({
  locale,
  slug,
  archive,
}: {
  locale: string;
  slug: string;
  archive: NonNullable<Awaited<ReturnType<typeof getArchive>>>;
}) {
  const name = archive.taxonomy.translations[0]?.name ?? slug;
  const title =
    archive.kind === "category"
      ? locale === "tr"
        ? `${name} Etkinlikleri`
        : `${name} in Istanbul`
      : locale === "tr"
        ? `${name}'de Etkinlikler`
        : `Events in ${name}`;

  return (
    <div className="mx-auto max-w-5xl px-5 py-14">
      <Link href="/events" className="text-sm font-medium text-(--color-teal-700) hover:underline">
        ← {locale === "tr" ? "Etkinlikler" : "Events"}
      </Link>
      <h1 className="font-display mt-4 text-3xl font-semibold text-(--color-teal-900)">{title}</h1>

      {archive.events.length === 0 ? (
        <EmptyState
          title={locale === "tr" ? "Henüz yayınlanan yok" : "Nothing published yet"}
          detail=""
        />
      ) : (
        <ul className="mt-8 grid gap-5 sm:grid-cols-2">
          {archive.events.map((event) => {
            const translation = event.translations[0];
            const card = (
              <>
                <h2 className="font-display text-lg font-semibold text-(--color-teal-900)">
                  {translation?.name ?? event.id}
                </h2>
                {translation?.description && (
                  <p className="mt-1.5 line-clamp-2 text-sm text-(--color-ink)/60">
                    {translation.description}
                  </p>
                )}
                <p className="mt-3 text-xs font-medium uppercase tracking-wide text-(--color-terracotta-500)">
                  {new Date(event.startAt).toLocaleDateString(locale, {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                  })}
                  {event.district?.translations[0] ? ` · ${event.district.translations[0].name}` : ""}
                </p>
              </>
            );
            return (
              <li
                key={event.id}
                className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm transition hover:shadow-md"
              >
                {translation?.slug ? <Link href={`/events/${translation.slug}`}>{card}</Link> : card}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const translation = await getEvent(locale, slug);

  if (!translation) {
    const archive = await getArchive(locale, slug);
    if (archive) return <ArchivePage locale={locale} slug={slug} archive={archive} />;
    notFound();
  }

  const { event } = translation;
  const t = await getTranslations("events");
  const price = formatPrice(event.price, locale);
  const isExpired = event.status === "EXPIRED";

  return (
    <div className="mx-auto max-w-3xl px-5 py-14">
      {translation.schemaJsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(translation.schemaJsonLd) }}
        />
      ) : null}

      <Link href="/events" className="text-sm font-medium text-(--color-teal-700) hover:underline">
        ← {t("title")}
      </Link>

      {isExpired && (
        <p className="mt-4 inline-block rounded-full bg-(--color-terracotta-100) px-3 py-1 text-xs font-medium text-(--color-terracotta-600)">
          {locale === "tr" ? "Bu etkinlik sona erdi" : "This event has already happened"}
        </p>
      )}

      <h1 className="font-display mt-4 text-3xl font-semibold text-(--color-teal-900) sm:text-4xl">
        {translation.name}
      </h1>

      <div className="mt-4 flex flex-wrap gap-2 text-xs font-medium uppercase tracking-wide text-(--color-terracotta-500)">
        <span>
          {new Date(event.startAt).toLocaleDateString(locale, {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric",
          })}
        </span>
        {event.district?.translations[0] && <span>· {event.district.translations[0].name}</span>}
        {price && <span>· {price}</span>}
      </div>

      <p className="mt-6 whitespace-pre-line text-base leading-relaxed text-(--color-ink)/80">
        {translation.description}
      </p>

      {(() => {
        const primaryUrl = event.ticketUrl ?? event.sourceUrl;
        if (!primaryUrl || isExpired) return null;
        const showArticleLink = event.ticketUrl && event.sourceUrl && event.sourceUrl !== event.ticketUrl;
        return (
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              href={primaryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-(--color-terracotta-500) px-6 py-3 text-sm font-semibold text-white transition hover:bg-(--color-terracotta-600)"
            >
              {event.ticketUrl
                ? locale === "tr"
                  ? "Bilet Al"
                  : "Get Tickets"
                : locale === "tr"
                  ? "Detayları Gör"
                  : "See Details"}
              <span aria-hidden>↗</span>
            </a>
            {showArticleLink && (
              <a
                href={event.sourceUrl!}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-medium text-(--color-teal-700) hover:underline"
              >
                {locale === "tr" ? "Haberi oku" : "Read the article"}
              </a>
            )}
          </div>
        );
      })()}
      {(event.ticketUrl ?? event.sourceUrl) && (
        <p className="mt-2 text-xs text-(--color-ink)/40">
          {locale === "tr"
            ? "Orijinal kaynağa yönlendirileceksiniz."
            : "You'll be taken to the original source."}
        </p>
      )}

      {event.tags.length > 0 && (
        <div className="mt-8 flex flex-wrap gap-2">
          {event.tags.map(({ tag }) => (
            <span
              key={tag.id}
              className="rounded-full bg-(--color-teal-50) px-3 py-1 text-xs font-medium text-(--color-teal-700)"
            >
              {tag.translations[0]?.name ?? tag.slug}
            </span>
          ))}
        </div>
      )}

      {event.category.translations[0] && (
        <p className="mt-8 text-sm text-(--color-ink)/50">
          {event.category.translations[0].name}
        </p>
      )}
    </div>
  );
}
