import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { prisma } from "@istanbul-guide/db";
import { upcomingEventWhere } from "@istanbul-guide/shared";
import { EmptyState } from "@/components/empty-state";
import { Link } from "@/i18n/navigation";
import { EventCover } from "@/components/event-cover";
import {
  EventTile,
  formatWhen,
  type EventTileData,
} from "@/components/event-tile";
import { sectionMetadata } from "@/lib/seo";

// Published events change whenever the AI pipeline publishes/updates one;
// on-demand revalidation (revalidatePath, called by the Quality Agent at
// publish time) supersedes a time-based window here — see architecture
// doc section 10 (SEO Strategy).
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return sectionMetadata(locale, "events", "/events");
}

const ISTANBUL_OFFSET_MS = 3 * 60 * 60 * 1000; // Istanbul is UTC+3 year-round
const DAY_MS = 24 * 60 * 60 * 1000;

// Friday 00:00 to Monday 00:00 (Istanbul time); from today when it's
// already the weekend.
function weekendRange(now: Date): { start: Date; end: Date } {
  const local = new Date(now.getTime() + ISTANBUL_OFFSET_MS);
  const dayStart = Date.UTC(
    local.getUTCFullYear(),
    local.getUTCMonth(),
    local.getUTCDate(),
  );
  const dow = local.getUTCDay(); // 0 Sun … 6 Sat
  const daysSinceFriday = dow === 0 ? 2 : dow === 6 ? 1 : dow === 5 ? 0 : null;
  const fridayStart =
    daysSinceFriday === null
      ? dayStart + (5 - dow) * DAY_MS
      : dayStart - daysSinceFriday * DAY_MS;
  const start = daysSinceFriday === null ? fridayStart : dayStart;
  return {
    start: new Date(start - ISTANBUL_OFFSET_MS),
    end: new Date(fridayStart + 3 * DAY_MS - ISTANBUL_OFFSET_MS),
  };
}

export default async function EventsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string }>;
}) {
  const { locale } = await params;
  const { category: selectedCategory } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("events");

  const [events, categories] = await Promise.all([
    prisma.event.findMany({
      where: {
        status: "PUBLISHED",
        ...upcomingEventWhere(),
        ...(selectedCategory ? { category: { slug: selectedCategory } } : {}),
      },
      orderBy: { startAt: "asc" },
      take: 200,
      include: {
        translations: { where: { locale } },
        category: { include: { translations: { where: { locale } } } },
        district: { include: { translations: { where: { locale } } } },
      },
    }),
    prisma.category.findMany({
      // Category is shared with Place (restaurants/cafes categorize
      // through the same table) — scope to categories that actually have
      // a published event, so those Place-only categories never show up
      // as dead filter pills here. Same pattern as the district filters
      // on the restaurants/cafes pages.
      where: { events: { some: { status: "PUBLISHED" } } },
      include: { translations: { where: { locale } } },
      orderBy: { slug: "asc" },
    }),
  ]);

  const tiles: Array<EventTileData & { categoryName: string }> = events.map(
    (event) => ({
      id: event.id,
      slug: event.translations[0]?.slug,
      name: event.translations[0]?.name ?? event.id,
      categorySlug: event.category.slug,
      categoryName: event.category.translations[0]?.name ?? event.category.slug,
      districtName: event.district?.translations[0]?.name,
      startAt: event.startAt,
    }),
  );

  const now = new Date();
  // Ongoing listings (memberships, long exhibitions) match "upcoming" for
  // their whole run; the hero is the next thing that actually starts.
  const hero = tiles.find((tile) => tile.startAt >= now) ?? tiles[0];
  const weekend = weekendRange(now);
  const weekendTiles = tiles
    .filter(
      (tile) => tile.startAt >= weekend.start && tile.startAt < weekend.end,
    )
    .slice(0, 12);
  const sections = categories
    .map((category) => ({
      slug: category.slug,
      name: category.translations[0]?.name ?? category.slug,
      tiles: tiles
        .filter((tile) => tile.categorySlug === category.slug)
        .slice(0, 10),
    }))
    .filter((section) => section.tiles.length > 0);

  const pill = (active: boolean) =>
    `rounded-full border-2 border-(--color-dark-900) px-4 py-1.5 text-sm font-semibold transition ${
      active
        ? "bg-(--color-dark-900) text-white"
        : "bg-white text-(--color-dark-900) hover:bg-(--color-accent-100)"
    }`;

  return (
    <div className="mx-auto max-w-5xl px-5 py-14">
      <h1 className="font-display text-4xl font-semibold text-(--color-dark-900)">
        {t("title")}
      </h1>
      <p className="mt-2 text-(--color-ink)/60">{t("subtitle")}</p>

      <div className="mt-6 flex flex-wrap gap-2">
        <Link href="/events" className={pill(!selectedCategory)}>
          {t("allCategories")}
        </Link>
        {categories.map((category) => (
          <Link
            key={category.id}
            href={`/events/${category.slug}`}
            className={pill(selectedCategory === category.slug)}
          >
            {category.translations[0]?.name ?? category.slug}
          </Link>
        ))}
      </div>

      {tiles.length === 0 ? (
        <EmptyState title={t("empty")} detail={t("emptyDetail")} />
      ) : selectedCategory ? (
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {tiles.slice(0, 48).map((tile) => (
            <li key={tile.id}>
              <EventTile event={tile} locale={locale} />
            </li>
          ))}
        </ul>
      ) : (
        <>
          {hero && (
            <section className="mt-8">
              {(() => {
                const card = (
                  <div className="grid overflow-hidden rounded-2xl border-2 border-(--color-dark-900) bg-white sm:grid-cols-[1.4fr_1fr]">
                    <EventCover
                      category={hero.categorySlug}
                      className="min-h-44 sm:min-h-56"
                    />
                    <div className="flex flex-col justify-center p-6">
                      <p className="text-xs font-semibold uppercase tracking-wide text-(--color-accent-500)">
                        {t("upNext")} · {formatWhen(hero.startAt, locale)}
                      </p>
                      <h2 className="font-display mt-2 text-2xl font-semibold leading-tight text-(--color-dark-900)">
                        {hero.name}
                      </h2>
                      <p className="mt-2 text-sm text-(--color-ink)/60">
                        {[hero.categoryName, hero.districtName]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      <span className="mt-4 inline-block self-start rounded bg-(--color-dark-900) px-4 py-2 text-sm font-semibold text-white">
                        {t("tickets")} →
                      </span>
                    </div>
                  </div>
                );
                return hero.slug ? (
                  <Link href={`/events/${hero.slug}`}>{card}</Link>
                ) : (
                  card
                );
              })()}
            </section>
          )}

          {weekendTiles.length > 0 && (
            <Strip title={t("thisWeekend")}>
              {weekendTiles.map((tile) => (
                <EventTile key={tile.id} event={tile} locale={locale} strip />
              ))}
            </Strip>
          )}

          {sections.map((section) => (
            <Strip
              key={section.slug}
              title={section.name}
              href={`/events/${section.slug}`}
              seeAll={t("seeAll")}
            >
              {section.tiles.map((tile) => (
                <EventTile key={tile.id} event={tile} locale={locale} strip />
              ))}
            </Strip>
          ))}
        </>
      )}
    </div>
  );
}

function Strip({
  title,
  href,
  seeAll,
  children,
}: {
  title: string;
  href?: string;
  seeAll?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-10">
      <div className="flex items-end justify-between gap-4">
        <h2 className="font-display text-xl font-semibold text-(--color-dark-900)">
          {title}
        </h2>
        {href && seeAll && (
          <Link
            href={href}
            className="text-sm font-semibold text-(--color-accent-500) hover:text-(--color-accent-600)"
          >
            {seeAll} →
          </Link>
        )}
      </div>
      <div className="-mx-5 mt-4 flex snap-x gap-4 overflow-x-auto px-5 pb-3">
        {children}
      </div>
    </section>
  );
}
