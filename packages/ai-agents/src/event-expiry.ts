import { prisma } from "@istanbul-guide/db";
import { pastEventWhere } from "@istanbul-guide/shared";

// Flips published events that have already ended to EXPIRED. Their pages
// stay reachable (noindexed — see the event detail page) but they drop out
// of every listing. Idempotent; safe to run on every scheduler tick.
export async function expirePastEvents(now: Date = new Date()): Promise<number> {
  const { count } = await prisma.event.updateMany({
    where: { status: "PUBLISHED", ...pastEventWhere(now) },
    data: { status: "EXPIRED" },
  });
  return count;
}
