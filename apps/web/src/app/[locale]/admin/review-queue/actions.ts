"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@istanbul-guide/db";

// Review queue items aren't only Events — Places (restaurants/cafes/
// museums) can land here too (see e.g. manual-publish-museums.ts). Both
// share the same status/publishedAt shape, so a single generalized action
// covers both instead of one hardcoded to Event.
export async function resolveReviewItem(
  itemId: string,
  entityType: "event" | "place",
  entityId: string,
  decision: "PUBLISHED" | "REJECTED",
): Promise<void> {
  const statusUpdate = { status: decision, publishedAt: decision === "PUBLISHED" ? new Date() : undefined };

  await prisma.$transaction([
    entityType === "event"
      ? prisma.event.update({ where: { id: entityId }, data: statusUpdate })
      : prisma.place.update({ where: { id: entityId }, data: statusUpdate }),
    prisma.reviewQueueItem.update({
      where: { id: itemId },
      data: { status: "RESOLVED", resolvedAt: new Date() },
    }),
  ]);

  revalidatePath("/[locale]/admin/review-queue", "page");
  revalidatePath("/[locale]/admin", "page");
  revalidatePath("/[locale]/events", "page");
  revalidatePath("/[locale]/restaurants", "page");
  revalidatePath("/[locale]/cafes", "page");
  revalidatePath("/[locale]/museums", "page");
  revalidatePath("/[locale]/hidden-gems", "page");
}
