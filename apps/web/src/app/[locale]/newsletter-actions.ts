"use server";

import { prisma } from "@istanbul-guide/db";

export interface NewsletterActionState {
  status: "idle" | "success" | "already-subscribed" | "invalid" | "error";
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function subscribeToNewsletter(
  _prevState: NewsletterActionState,
  formData: FormData,
): Promise<NewsletterActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const locale = String(formData.get("locale") ?? "en");

  if (!EMAIL_PATTERN.test(email)) {
    return { status: "invalid" };
  }

  try {
    const existing = await prisma.subscriber.findUnique({ where: { email } });
    if (existing) {
      // Re-subscribing after a prior unsubscribe should work — nothing to
      // send a confirmation for yet (no email service wired up), so this is
      // just clearing the flag rather than a no-op.
      if (existing.unsubscribedAt) {
        await prisma.subscriber.update({ where: { email }, data: { unsubscribedAt: null } });
        return { status: "success" };
      }
      return { status: "already-subscribed" };
    }

    await prisma.subscriber.create({ data: { email, locale } });
    return { status: "success" };
  } catch {
    return { status: "error" };
  }
}
