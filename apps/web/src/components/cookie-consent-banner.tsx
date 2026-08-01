"use client";

import { useEffect, useState } from "react";

export type ConsentValue = "accepted" | "rejected";
const STORAGE_KEY = "cookie-consent";

// Read synchronously wherever consent needs to gate something (e.g. the
// AdSense loader) — localStorage is unavailable during SSR, so callers
// must only use this inside a "use client" component after mount.
export function getStoredConsent(): ConsentValue | null {
  if (typeof window === "undefined") return null;
  const value = window.localStorage.getItem(STORAGE_KEY);
  return value === "accepted" || value === "rejected" ? value : null;
}

interface Copy {
  message: string;
  accept: string;
  reject: string;
  privacyLink: string;
  privacyHref: string;
}

export function CookieConsentBanner({ copy }: { copy: Copy }) {
  const [consent, setConsent] = useState<ConsentValue | null>("accepted");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setConsent(getStoredConsent());
    setMounted(true);
  }, []);

  function choose(value: ConsentValue) {
    window.localStorage.setItem(STORAGE_KEY, value);
    setConsent(value);
    // AdSenseLoader listens for this to pick up consent without a full
    // page reload.
    window.dispatchEvent(new CustomEvent("cookie-consent-changed", { detail: value }));
  }

  if (!mounted || consent !== null) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-black/10 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-5 py-4">
        <p className="text-sm text-(--color-ink)/70">
          {copy.message}{" "}
          <a href={copy.privacyHref} className="underline hover:text-(--color-teal-900)">
            {copy.privacyLink}
          </a>
        </p>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => choose("rejected")}
            className="rounded-full border border-black/10 px-4 py-2 text-sm font-medium text-(--color-ink)/70 transition hover:bg-(--color-sand-50)"
          >
            {copy.reject}
          </button>
          <button
            type="button"
            onClick={() => choose("accepted")}
            className="rounded-full bg-(--color-terracotta-500) px-4 py-2 text-sm font-semibold text-white transition hover:bg-(--color-terracotta-600)"
          >
            {copy.accept}
          </button>
        </div>
      </div>
    </div>
  );
}
