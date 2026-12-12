import { Link } from "@/i18n/navigation";
import { EventCover } from "@/components/event-cover";

export interface EventTileData {
  id: string;
  slug?: string;
  name: string;
  categorySlug?: string;
  districtName?: string;
  startAt: Date;
}

function formatWhen(startAt: Date, locale: string): string {
  const date = startAt.toLocaleDateString(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "Europe/Istanbul",
  });
  const time = startAt.toLocaleTimeString(locale, {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Istanbul",
  });
  return `${date}, ${time}`;
}

// A compact card with the category cover on top; fixed width inside a
// horizontal strip, full width inside a grid.
export function EventTile({
  event,
  locale,
  strip = false,
}: {
  event: EventTileData;
  locale: string;
  strip?: boolean;
}) {
  const body = (
    <>
      <EventCover
        category={event.categorySlug}
        className="aspect-[5/3] w-full"
      />
      <div className="p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-(--color-accent-500)">
          {formatWhen(event.startAt, locale)}
        </p>
        <h3 className="font-display mt-1 line-clamp-2 text-base font-semibold leading-snug text-(--color-dark-900)">
          {event.name}
        </h3>
        {event.districtName && (
          <p className="mt-1 text-sm text-(--color-ink)/60">
            {event.districtName}
          </p>
        )}
      </div>
    </>
  );
  const className = `block overflow-hidden rounded-xl border-2 border-(--color-dark-900) bg-white transition hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_var(--color-dark-900)] ${
    strip ? "w-56 shrink-0 snap-start sm:w-60" : ""
  }`;
  return event.slug ? (
    <Link href={`/events/${event.slug}`} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

export { formatWhen };
