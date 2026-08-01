"use server";

import { prisma } from "@istanbul-guide/db";

export interface InquiryActionState {
  status: "idle" | "success" | "invalid" | "error";
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function submitInquiry(
  _prevState: InquiryActionState,
  formData: FormData,
): Promise<InquiryActionState> {
  const businessName = String(formData.get("businessName") ?? "").trim();
  const contactName = String(formData.get("contactName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim() || undefined;
  const entityType = String(formData.get("entityType") ?? "").trim() || undefined;
  const message = String(formData.get("message") ?? "").trim();

  if (!businessName || !contactName || !EMAIL_PATTERN.test(email) || !message) {
    return { status: "invalid" };
  }

  try {
    await prisma.inquiry.create({
      data: { businessName, contactName, email, phone, entityType, message },
    });
    return { status: "success" };
  } catch {
    return { status: "error" };
  }
}
