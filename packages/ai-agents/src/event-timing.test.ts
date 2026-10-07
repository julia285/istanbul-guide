import { describe, it, expect } from "vitest";
import {
  DEFAULT_EVENT_DURATION_MS,
  isEventPast,
  pastEventWhere,
  upcomingEventWhere,
} from "@istanbul-guide/shared";

const NOW = new Date("2026-10-07T12:00:00+03:00");
const hours = (n: number) => n * 60 * 60 * 1000;
const at = (offsetMs: number) => new Date(NOW.getTime() + offsetMs);

describe("isEventPast", () => {
  it("treats an event with an endAt in the future as upcoming", () => {
    expect(isEventPast({ startAt: at(-hours(48)), endAt: at(hours(1)) }, NOW)).toBe(false);
  });

  it("treats an event whose endAt has passed as past", () => {
    expect(isEventPast({ startAt: at(-hours(5)), endAt: at(-1) }, NOW)).toBe(true);
  });

  it("keeps a start-only event listed while it's plausibly still running", () => {
    expect(isEventPast({ startAt: at(-hours(2)), endAt: null }, NOW)).toBe(false);
  });

  it("expires a start-only event once the default duration has elapsed", () => {
    expect(isEventPast({ startAt: at(-DEFAULT_EVENT_DURATION_MS - 1), endAt: null }, NOW)).toBe(true);
  });
});

describe("where fragments", () => {
  it("use the same cutoff as isEventPast for start-only events", () => {
    const cutoff = at(-DEFAULT_EVENT_DURATION_MS);
    expect(upcomingEventWhere(NOW).OR[1]).toEqual({ endAt: null, startAt: { gte: cutoff } });
    expect(pastEventWhere(NOW).OR[1]).toEqual({ endAt: null, startAt: { lt: cutoff } });
  });

  it("compare endAt against now", () => {
    expect(upcomingEventWhere(NOW).OR[0]).toEqual({ endAt: { gte: NOW } });
    expect(pastEventWhere(NOW).OR[0]).toEqual({ endAt: { lt: NOW } });
  });
});
