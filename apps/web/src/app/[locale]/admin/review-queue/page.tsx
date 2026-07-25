import { prisma } from "@istanbul-guide/db";
import { resolveReviewItem } from "./actions";

export const dynamic = "force-dynamic";

export default async function AdminReviewQueuePage() {
  const items = await prisma.reviewQueueItem.findMany({
    where: { status: "PENDING", entityType: { in: ["event", "place"] } },
    orderBy: { createdAt: "asc" },
  });

  const eventIds = items.filter((item) => item.entityType === "event").map((item) => item.entityId);
  const placeIds = items.filter((item) => item.entityType === "place").map((item) => item.entityId);

  const [events, places] = await Promise.all([
    prisma.event.findMany({
      where: { id: { in: eventIds } },
      include: {
        translations: { where: { locale: "en" } },
        category: { include: { translations: { where: { locale: "en" } } } },
        district: { include: { translations: { where: { locale: "en" } } } },
      },
    }),
    prisma.place.findMany({
      where: { id: { in: placeIds } },
      include: {
        translations: { where: { locale: "en" } },
        category: { include: { translations: { where: { locale: "en" } } } },
        district: { include: { translations: { where: { locale: "en" } } } },
      },
    }),
  ]);
  const eventById = new Map(events.map((event) => [event.id, event]));
  const placeById = new Map(places.map((place) => [place.id, place]));

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold text-(--color-teal-900)">Needs your review</h1>
      <p className="mt-1 text-sm text-(--color-ink)/50">
        Events and places the pipeline (or a manual curation pass) wasn&rsquo;t confident enough to
        auto-publish. Approve or reject each one.
      </p>

      {items.length === 0 ? (
        <p className="mt-8 text-sm text-(--color-ink)/50">Nothing waiting on review right now.</p>
      ) : (
        <div className="mt-6 space-y-3">
          {items.map((item) => {
            const entityType = item.entityType === "place" ? "place" : "event";
            const event = entityType === "event" ? eventById.get(item.entityId) : undefined;
            const place = entityType === "place" ? placeById.get(item.entityId) : undefined;
            const entity = event ?? place;
            const translation = entity?.translations[0];
            const publishAction = resolveReviewItem.bind(null, item.id, entityType, item.entityId, "PUBLISHED");
            const rejectAction = resolveReviewItem.bind(null, item.id, entityType, item.entityId, "REJECTED");
            return (
              <div key={item.id} className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <span className="font-display text-base font-semibold text-(--color-teal-900)">
                      {translation?.name ?? `(missing ${entityType} ${item.entityId})`}
                    </span>
                    <p className="mt-1 text-xs text-(--color-ink)/40">
                      {entity?.category.translations[0]?.name}
                      {entity?.district?.translations[0] ? ` · ${entity.district.translations[0].name}` : ""}
                      {event ? ` · ${new Date(event.startAt).toLocaleDateString("en-GB")}` : ""}
                      {typeof item.confidenceScore === "number"
                        ? ` · score ${item.confidenceScore.toFixed(2)}`
                        : ""}
                    </p>
                    <p className="mt-2 text-sm text-(--color-ink)/70">{item.reason}</p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <form action={publishAction}>
                      <button
                        type="submit"
                        className="rounded-full bg-(--color-terracotta-500) px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-(--color-terracotta-600)"
                      >
                        Publish
                      </button>
                    </form>
                    <form action={rejectAction}>
                      <button
                        type="submit"
                        className="rounded-full border border-black/10 px-4 py-1.5 text-xs font-medium text-(--color-ink)/70 transition hover:bg-(--color-sand-50)"
                      >
                        Reject
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
