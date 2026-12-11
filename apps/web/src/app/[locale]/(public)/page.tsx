import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { prisma } from "@istanbul-guide/db";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "@/components/empty-state";
import { localeAlternates } from "@/lib/seo";

// Published events change whenever the AI pipeline publishes/updates one;
// no time-based caching window makes sense for a "today" view.
export const dynamic = "force-dynamic";

const DAY_TABS = 7;

// Istanbul has been fixed at UTC+3 year-round since 2016 (no DST), so day
// boundaries can be computed without a timezone library — see the same
// assumption baked into the Cleaner Agent's system prompt.
function istanbulDayRange(offsetDays: number): {
  start: Date;
  end: Date;
  label: Date;
} {
  const now = new Date();
  const istanbulNow = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  const year = istanbulNow.getUTCFullYear();
  const month = istanbulNow.getUTCMonth();
  const day = istanbulNow.getUTCDate() + offsetDays;

  return {
    start: new Date(Date.UTC(year, month, day, -3, 0, 0)),
    end: new Date(Date.UTC(year, month, day + 1, -3, 0, 0)),
    label: new Date(Date.UTC(year, month, day, 12)),
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return { alternates: localeAlternates(locale, () => "") };
}

export default async function HomePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ day?: string }>;
}) {
  const { locale } = await params;
  const { day } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const tt = await getTranslations("today");
  const s = await getTranslations("sections");

  const comingSoon = [s("dayTrips")];

  const selectedOffset = Math.min(
    Math.max(Number.parseInt(day ?? "0", 10) || 0, 0),
    DAY_TABS - 1,
  );
  const { start, end } = istanbulDayRange(selectedOffset);

  // The rest of the homepage needs no data, so a database outage hides this
  // section instead of taking the whole page down.
  const todayEvents = await prisma.event
    .findMany({
      where: { status: "PUBLISHED", startAt: { gte: start, lt: end } },
      orderBy: { startAt: "asc" },
      take: 8,
      include: {
        translations: { where: { locale } },
        district: { include: { translations: { where: { locale } } } },
      },
    })
    .catch((error: unknown) => {
      console.error("[home] today's events unavailable:", error);
      return null;
    });

  return (
    <div>
      <section className="relative overflow-hidden bg-(--color-teal-900) text-(--color-sand-50)">
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "radial-gradient(circle at 15% 20%, var(--color-terracotta-500) 0%, transparent 40%), radial-gradient(circle at 85% 75%, var(--color-teal-600) 0%, transparent 45%)",
          }}
        />
        <div className="relative mx-auto max-w-5xl px-5 py-24 sm:py-32">
          <p className="font-medium tracking-wide text-(--color-terracotta-500) uppercase text-sm">
            {t("eyebrow")}
          </p>
          <h1 className="font-display mt-4 max-w-2xl text-4xl font-semibold leading-tight sm:text-5xl">
            {t("heroTitle")}
          </h1>
          <p className="mt-5 max-w-xl text-lg text-(--color-sand-100)/80">
            {t("heroSubtitle")}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/events"
              className="rounded-full bg-(--color-terracotta-500) px-6 py-3 text-sm font-semibold text-white transition hover:bg-(--color-terracotta-600)"
            >
              {t("exploreEvents")}
            </Link>
            <Link
              href="/restaurants"
              className="rounded-full border border-white/30 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              {t("exploreRestaurants")}
            </Link>
            <Link
              href="/cafes"
              className="rounded-full border border-white/30 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              {t("exploreCafes")}
            </Link>
          </div>
        </div>
      </section>

      {todayEvents && (
        <section className="mx-auto max-w-5xl px-5 py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-(--color-teal-900)">
                {tt("title")}
              </h2>
              <p className="mt-1 text-(--color-ink)/60">{tt("subtitle")}</p>
            </div>
            <Link
              href="/events"
              className="text-sm font-semibold text-(--color-terracotta-500) hover:text-(--color-terracotta-600)"
            >
              {tt("seeAll")} →
            </Link>
          </div>

          <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
            {Array.from({ length: DAY_TABS }, (_, offset) => {
              const { label } = istanbulDayRange(offset);
              const isActive = offset === selectedOffset;
              const dayLabel =
                offset === 0
                  ? tt("todayLabel")
                  : offset === 1
                    ? tt("tomorrowLabel")
                    : label.toLocaleDateString(locale, {
                        weekday: "short",
                        timeZone: "UTC",
                      });
              const dateLabel = label.toLocaleDateString(locale, {
                day: "numeric",
                month: "short",
                timeZone: "UTC",
              });

              return (
                <Link
                  key={offset}
                  href={`/?day=${offset}`}
                  className={`flex shrink-0 flex-col items-center rounded-xl px-4 py-2 text-center transition ${
                    isActive
                      ? "bg-(--color-teal-900) text-white"
                      : "bg-white text-(--color-ink)/70 hover:bg-(--color-teal-50)"
                  }`}
                >
                  <span className="text-xs font-medium uppercase tracking-wide">
                    {dayLabel}
                  </span>
                  <span
                    className={`text-sm ${isActive ? "text-white/70" : "text-(--color-ink)/40"}`}
                  >
                    {dateLabel}
                  </span>
                </Link>
              );
            })}
          </div>

          {todayEvents.length === 0 ? (
            <EmptyState title={tt("empty")} detail={tt("emptyDetail")} />
          ) : (
            <ul className="mt-6 grid gap-5 sm:grid-cols-2">
              {todayEvents.map((event) => {
                const translation = event.translations[0];
                const card = (
                  <>
                    <h3 className="font-display text-lg font-semibold text-(--color-teal-900)">
                      {translation?.name ?? event.id}
                    </h3>
                    {translation?.description && (
                      <p className="mt-1.5 line-clamp-2 text-sm text-(--color-ink)/60">
                        {translation.description}
                      </p>
                    )}
                    <p className="mt-3 text-xs font-medium uppercase tracking-wide text-(--color-terracotta-500)">
                      {new Date(event.startAt).toLocaleTimeString(locale, {
                        hour: "2-digit",
                        minute: "2-digit",
                        timeZone: "Europe/Istanbul",
                      })}
                      {event.district?.translations[0]
                        ? ` · ${event.district.translations[0].name}`
                        : ""}
                    </p>
                  </>
                );
                return (
                  <li
                    key={event.id}
                    className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm transition hover:shadow-md"
                  >
                    {translation?.slug ? (
                      <Link href={`/events/${translation.slug}`}>{card}</Link>
                    ) : (
                      card
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      <section className="mx-auto max-w-5xl px-5 py-16">
        <h2 className="font-display text-2xl font-semibold text-(--color-teal-900)">
          {t("sectionsTitle")}
        </h2>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Link
            href="/events/nightlife"
            className="rounded-xl border border-black/10 bg-white px-4 py-5 text-center shadow-sm transition hover:shadow-md"
          >
            <span className="text-sm font-medium text-(--color-teal-900)">
              {s("nightlife")}
            </span>
            <span className="mt-1 block text-xs text-(--color-terracotta-500)">
              {locale === "tr" ? "Etkinlikleri gör" : "See what's on"}
            </span>
          </Link>
          <Link
            href="/hidden-gems"
            className="rounded-xl border border-black/10 bg-white px-4 py-5 text-center shadow-sm transition hover:shadow-md"
          >
            <span className="text-sm font-medium text-(--color-teal-900)">
              {s("hiddenGems")}
            </span>
            <span className="mt-1 block text-xs text-(--color-terracotta-500)">
              {locale === "tr" ? "Mekanları gör" : "See the spots"}
            </span>
          </Link>
          <Link
            href="/museums"
            className="rounded-xl border border-black/10 bg-white px-4 py-5 text-center shadow-sm transition hover:shadow-md"
          >
            <span className="text-sm font-medium text-(--color-teal-900)">
              {s("museums")}
            </span>
            <span className="mt-1 block text-xs text-(--color-terracotta-500)">
              {locale === "tr" ? "Müzeleri gör" : "See the museums"}
            </span>
          </Link>
          <Link
            href="/guides"
            className="rounded-xl border border-black/10 bg-white px-4 py-5 text-center shadow-sm transition hover:shadow-md"
          >
            <span className="text-sm font-medium text-(--color-teal-900)">
              {s("neighborhoodGuides")}
            </span>
            <span className="mt-1 block text-xs text-(--color-terracotta-500)">
              {locale === "tr" ? "Rehberleri gör" : "See the guides"}
            </span>
          </Link>
          {comingSoon.map((label) => (
            <div
              key={label}
              className="rounded-xl border border-dashed border-black/10 bg-white/50 px-4 py-5 text-center"
            >
              <span className="text-sm font-medium text-(--color-ink)/50">
                {label}
              </span>
              <span className="mt-1 block text-xs text-(--color-ink)/30">
                {t("comingSoon")}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
