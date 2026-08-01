"use client";

import { useActionState } from "react";
import { submitInquiry, type InquiryActionState } from "@/app/[locale]/(public)/get-featured/actions";

const INITIAL_STATE: InquiryActionState = { status: "idle" };

interface Copy {
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  entityType: string;
  entityTypeOptions: { value: string; label: string }[];
  message: string;
  submit: string;
  success: string;
  invalid: string;
  error: string;
}

const inputClass =
  "mt-1 w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-(--color-ink) focus:border-(--color-teal-500) focus:outline-none";
const labelClass = "text-xs font-semibold uppercase tracking-wide text-(--color-ink)/50";

export function InquiryForm({ copy }: { copy: Copy }) {
  const [state, formAction, isPending] = useActionState(submitInquiry, INITIAL_STATE);

  if (state.status === "success") {
    return (
      <p className="rounded-2xl border border-black/5 bg-white p-6 text-sm text-(--color-teal-700)">
        {copy.success}
      </p>
    );
  }

  return (
    <form action={formAction} className="space-y-6">
      {state.status === "invalid" && (
        <p className="rounded-lg bg-(--color-terracotta-100) px-4 py-2 text-sm text-(--color-terracotta-700)">
          {copy.invalid}
        </p>
      )}
      {state.status === "error" && (
        <p className="rounded-lg bg-(--color-terracotta-100) px-4 py-2 text-sm text-(--color-terracotta-700)">
          {copy.error}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label>
          <span className={labelClass}>{copy.businessName}</span>
          <input name="businessName" required className={inputClass} />
        </label>
        <label>
          <span className={labelClass}>{copy.contactName}</span>
          <input name="contactName" required className={inputClass} />
        </label>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label>
          <span className={labelClass}>{copy.email}</span>
          <input type="email" name="email" required className={inputClass} />
        </label>
        <label>
          <span className={labelClass}>{copy.phone}</span>
          <input type="tel" name="phone" className={inputClass} />
        </label>
      </div>

      <label className="block">
        <span className={labelClass}>{copy.entityType}</span>
        <select name="entityType" className={inputClass}>
          {copy.entityTypeOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className={labelClass}>{copy.message}</span>
        <textarea name="message" required rows={5} className={inputClass} />
      </label>

      <button
        type="submit"
        disabled={isPending}
        className="rounded-full bg-(--color-terracotta-500) px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-(--color-terracotta-600) disabled:opacity-60"
      >
        {copy.submit}
      </button>
    </form>
  );
}
