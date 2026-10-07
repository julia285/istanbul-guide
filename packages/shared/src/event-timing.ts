// When an event counts as "over". Shared by the public listings (hide past
// events) and the scheduler's expiry sweep (PUBLISHED → EXPIRED), so the
// two can never disagree about which events are still upcoming.
//
// Most sources only give a start time. Without an endAt, an event is
// assumed to run for DEFAULT_EVENT_DURATION_MS — long enough that tonight's
// concert stays listed while it's happening, short enough that it's gone
// by the next morning.
export const DEFAULT_EVENT_DURATION_MS = 6 * 60 * 60 * 1000;

export interface EventTiming {
  startAt: Date;
  endAt: Date | null;
}

export function eventEndsAt(event: EventTiming): Date {
  return event.endAt ?? new Date(event.startAt.getTime() + DEFAULT_EVENT_DURATION_MS);
}

export function isEventPast(event: EventTiming, now: Date = new Date()): boolean {
  return eventEndsAt(event).getTime() < now.getTime();
}

// Prisma `where` fragments equivalent to !isEventPast / isEventPast. Plain
// objects so this package stays free of a Prisma dependency; they're
// structurally valid Prisma.EventWhereInput.
export function upcomingEventWhere(now: Date = new Date()) {
  return {
    OR: [
      { endAt: { gte: now } },
      { endAt: null, startAt: { gte: new Date(now.getTime() - DEFAULT_EVENT_DURATION_MS) } },
    ],
  };
}

export function pastEventWhere(now: Date = new Date()) {
  return {
    OR: [
      { endAt: { lt: now } },
      { endAt: null, startAt: { lt: new Date(now.getTime() - DEFAULT_EVENT_DURATION_MS) } },
    ],
  };
}
