"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

// Shown instead of Next's bare 500 page when a public route throws — in
// practice almost always the database being unreachable (e.g. a paused
// Supabase project), since every listing page queries it on render.
export default function PublicError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("errorPage");

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-5xl px-5 py-16">
      <div className="rounded-2xl border border-dashed border-black/10 bg-white/50 px-6 py-16 text-center">
        <p className="font-display text-lg font-semibold text-(--color-teal-900)">{t("title")}</p>
        <p className="mt-1 text-sm text-(--color-ink)/50">{t("detail")}</p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="rounded-full bg-(--color-teal-900) px-5 py-2 text-sm font-medium text-white"
          >
            {t("retry")}
          </button>
          <Link
            href="/"
            className="rounded-full border border-black/10 px-5 py-2 text-sm font-medium text-(--color-teal-900)"
          >
            {t("home")}
          </Link>
        </div>
      </div>
    </div>
  );
}
