"use client";

import { useActionState } from "react";
import { subscribeToNewsletter, type NewsletterActionState } from "@/app/[locale]/newsletter-actions";

const INITIAL_STATE: NewsletterActionState = { status: "idle" };

interface Copy {
  placeholder: string;
  button: string;
  success: string;
  alreadySubscribed: string;
  invalid: string;
  error: string;
}

export function NewsletterSignupForm({ locale, copy }: { locale: string; copy: Copy }) {
  const [state, formAction, isPending] = useActionState(subscribeToNewsletter, INITIAL_STATE);

  return (
    <div>
      <form action={formAction} className="flex flex-wrap gap-2">
        <input type="hidden" name="locale" value={locale} />
        <input
          type="email"
          name="email"
          required
          placeholder={copy.placeholder}
          className="min-w-0 flex-1 rounded-full border border-black/10 bg-white px-4 py-2 text-sm text-(--color-ink) focus:border-(--color-teal-500) focus:outline-none"
        />
        <button
          type="submit"
          disabled={isPending}
          className="shrink-0 rounded-full bg-(--color-terracotta-500) px-5 py-2 text-sm font-semibold text-white transition hover:bg-(--color-terracotta-600) disabled:opacity-60"
        >
          {copy.button}
        </button>
      </form>
      {state.status === "success" && (
        <p className="mt-2 text-sm text-(--color-teal-700)">{copy.success}</p>
      )}
      {state.status === "already-subscribed" && (
        <p className="mt-2 text-sm text-(--color-ink)/50">{copy.alreadySubscribed}</p>
      )}
      {state.status === "invalid" && (
        <p className="mt-2 text-sm text-(--color-terracotta-600)">{copy.invalid}</p>
      )}
      {state.status === "error" && (
        <p className="mt-2 text-sm text-(--color-terracotta-600)">{copy.error}</p>
      )}
    </div>
  );
}
