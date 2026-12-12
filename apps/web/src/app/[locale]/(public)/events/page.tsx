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
import {
  dayRange,
  parseDay,
  weekendRange,
  type DateRange,
} from "@/lib/istanbul-time";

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

type SearchParams = {
  q?: string;
  when?: string;
  date?: string;
  category?: string;
  district?: string;
  free?: string;
};

const WHEN_OPTIONS = ["today", "tomorrow", "weekend"] as const;

function resolveRange(params: SearchParams): DateRange | null {
  const picked = parseDay(params.date);
  if (picked) return picked;
  if (params.when === "today") return dayRange(0);
  if (params.when === "tomorrow") return dayRange(1);
  if (params.when === "weekend") return weekendRange();
  return null;
}

export default async function EventsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { locale } = await params;
  const filters = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("events");

  const query = filters.q?.trim().slice(0, 80) || undefined;
  const range = resolveRange(filters);
  const selectedCategory = filters.category || undefined;
  const selectedDistrict = filters.district || undefined;
  const freeOnly = filters.free === "1";
  const isFiltered = Boolean(
    query || range || selectedCategory || selectedDistrict || freeOnly,
  );

  const [events, categories, districts] = await Promise.all([
    prisma.event.findMany({
      where: {
        status: "PUBLISHED",
        AND: [
          upcomingEventWhere(),
          ...(range ? [{ startAt: { gte: range.start, lt: range.end } }] : []),
          ...(query
            ? [
                {
                  OR: [
                    {
                      translations: {
                        some: {
                          name: {
                            contains: query,
                            mode: "insensitive" as const,
                          },
                        },
                      },
                    },
                    {
                      translations: {
                        some: {
                          description: {
                            contains: query,
                            mode: "insensitive" as const,
                          },
                        },
                      },
                    },
                    {
                      place: {
                        is: {
                          translations: {
                            some: {
                              name: {
                                contains: query,
                                mode: "insensitive" as const,
                              },
                            },
                          },
                        },
                      },
                    },
                    {
                      organizerName: {
                        contains: query,
                        mode: "insensitive" as const,
                      },
                    },
                  ],
                },
              ]
            : []),
          ...(selectedCategory
            ? [{ category: { slug: selectedCategory } }]
            : []),
          ...(selectedDistrict
            ? [{ district: { slug: selectedDistrict } }]
            : []),
          ...(freeOnly ? [{ price: { path: ["isFree"], equals: true } }] : []),
        ],
      },
      orderBy: { startAt: "asc" },
      take: isFiltered ? 100 : 200,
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
      // as dead filter options here.
      where: { events: { some: { status: "PUBLISHED" } } },
      include: { translations: { where: { locale } } },
      orderBy: { slug: "asc" },
    }),
    prisma.district.findMany({
      where: { events: { some: { status: "PUBLISHED" } } },
      include: { translations: { where: { locale } } },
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

  // Quick date chips keep the other filters and toggle off when clicked again.
  const whenHref = (when: (typeof WHEN_OPTIONS)[number]) => ({
    pathname: "/events" as const,
    query: {
      ...(query ? { q: query } : {}),
      ...(selectedCategory ? { category: selectedCategory } : {}),
      ...(selectedDistrict ? { district: selectedDistrict } : {}),
      ...(freeOnly ? { free: "1" } : {}),
      ...(filters.when !== when || filters.date ? { when } : {}),
    },
  });

  const chip = (active: boolean) =>
    `rounded-full border-2 border-(--color-dark-900) px-4 py-1.5 text-sm font-semibold transition ${
      active
        ? "bg-(--color-dark-900) text-white"
        : "bg-white text-(--color-dark-900) hover:bg-(--color-accent-100)"
    }`;
  const field =
    "w-full rounded-lg border-2 border-(--color-dark-900) bg-white px-3 py-2 text-sm text-(--color-dark-900) focus:outline-2 focus:outline-offset-2 focus:outline-(--color-accent-500)";

  return (
    <div className="mx-auto max-w-5xl px-5 py-14">
      <h1 className="font-display text-4xl font-semibold text-(--color-dark-900)">
        {t("title")}
      </h1>
      <p className="mt-2 text-(--color-ink)/60">{t("subtitle")}</p>

      <form method="get" role="search" className="mt-6 space-y-4">
        <div className="flex gap-2">
          <label className="sr-only" htmlFor="q">
            {t("searchLabel")}
          </label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={query}
            placeholder={t("searchPlaceholder")}
            className={field}
          />
          <button
            type="submit"
            className="shrink-0 rounded-lg bg-(--color-accent-500) px-5 py-2 text-sm font-semibold text-white transition hover:bg-(--color-accent-600)"
          >
            {t("search")}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-(--color-dark-900)">
            {t("whenLabel")}
          </span>
          {WHEN_OPTIONS.map((when) => (
            <Link
              key={when}
              href={whenHref(when)}
              className={chip(filters.when === when && !filters.date)}
            >
              {t(when)}
            </Link>
          ))}
          <label className="sr-only" htmlFor="date">
            {t("pickDate")}
          </label>
          <input
            id="date"
            name="date"
            type="date"
            defaultValue={parseDay(filters.date) ? filters.date : undefined}
            className="rounded-full border-2 border-(--color-dark-900) bg-white px-3 py-1 text-sm text-(--color-dark-900)"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div>
            <label
              className="mb-1 block text-sm font-semibold text-(--color-dark-900)"
              htmlFor="category"
            >
              {t("categoryLabel")}
            </label>
            <select
              id="category"
              name="category"
              defaultValue={selectedCategory ?? ""}
              className={field}
            >
              <option value="">{t("anyCategory")}</option>
              {categories.map((category) => (
                <option key={category.id} value={category.slug}>
                  {category.translations[0]?.name ?? category.slug}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              className="mb-1 block text-sm font-semibold text-(--color-dark-900)"
              htmlFor="district"
            >
              {t("districtLabel")}
            </label>
            <select
              id="district"
              name="district"
              defaultValue={selectedDistrict ?? ""}
              className={field}
            >
              <option value="">{t("anyDistrict")}</option>
              {districts.map((district) => (
                <option key={district.id} value={district.slug}>
                  {district.translations[0]?.name ?? district.slug}
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 py-2 text-sm font-semibold text-(--color-dark-900)">
            <input
              type="checkbox"
              name="free"
              value="1"
              defaultChecked={freeOnly}
              className="size-4 accent-(--color-accent-500)"
            />
            {t("free")}
          </label>
        </div>

        {isFiltered && (
          <div className="flex items-center gap-4 text-sm">
            <p className="font-semibold text-(--color-dark-900)" role="status">
              {t("found", { count: tiles.length })}
            </p>
            <Link
              href="/events"
              className="font-semibold text-(--color-accent-500) hover:text-(--color-accent-600)"
            >
              {t("reset")} ×
            </Link>
          </div>
        )}
      </form>

      {tiles.length === 0 ? (
        isFiltered ? (
          <EmptyState title={t("noResults")} detail={t("noResultsDetail")} />
        ) : (
          <EmptyState title={t("empty")} detail={t("emptyDetail")} />
        )
      ) : isFiltered ? (
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {tiles.map((tile) => (
            <li key={tile.id}>
              <EventTile event={tile} locale={locale} />
            </li>
          ))}
        </ul>
      ) : (
        <>
          {hero && (
            <section className="mt-10">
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
              href={{ pathname: "/events", query: { category: section.slug } }}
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
  href?: React.ComponentProps<typeof Link>["href"];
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
