// Istanbul has been fixed at UTC+3 year-round since 2016 (no DST), so day
// boundaries can be computed without a timezone library.
const OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface DateRange {
  start: Date;
  end: Date;
}

// UTC ms of the start of the Istanbul calendar day containing `now`.
function istanbulDayStartUtcMs(now: Date): number {
  const local = new Date(now.getTime() + OFFSET_MS);
  return (
    Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) -
    OFFSET_MS
  );
}

export function dayRange(
  offsetDays: number,
  now: Date = new Date(),
): DateRange {
  const start = istanbulDayStartUtcMs(now) + offsetDays * DAY_MS;
  return { start: new Date(start), end: new Date(start + DAY_MS) };
}

// Friday 00:00 to Monday 00:00; from today when it's already the weekend.
export function weekendRange(now: Date = new Date()): DateRange {
  const today = istanbulDayStartUtcMs(now);
  const dow = new Date(now.getTime() + OFFSET_MS).getUTCDay(); // 0 Sun … 6 Sat
  const daysSinceFriday = dow === 5 ? 0 : dow === 6 ? 1 : dow === 0 ? 2 : null;
  const friday =
    daysSinceFriday === null
      ? today + (5 - dow) * DAY_MS
      : today - daysSinceFriday * DAY_MS;
  return {
    start: new Date(daysSinceFriday === null ? friday : today),
    end: new Date(friday + 3 * DAY_MS),
  };
}

// "YYYY-MM-DD" (an Istanbul calendar day) → that day's range, or null.
export function parseDay(value: string | undefined): DateRange | null {
  const match = value?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const start =
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) -
    OFFSET_MS;
  if (Number.isNaN(start)) return null;
  return { start: new Date(start), end: new Date(start + DAY_MS) };
}
