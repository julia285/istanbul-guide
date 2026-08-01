"use client";

import { useEffect, useRef, useState } from "react";
import { getStoredConsent, type ConsentValue } from "./cookie-consent-banner";

const ADSENSE_CLIENT_ID = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

// Drop this wherever a real ad placement is wanted (between list cards,
// on a detail page sidebar, etc.) — renders nothing until both a
// publisher ID and this specific slot ID exist, so it's safe to place in
// the layout ahead of actually having either.
export function AdSlot({ slotId, className }: { slotId?: string; className?: string }) {
  const insRef = useRef<HTMLModElement>(null);
  const [consent, setConsent] = useState<ConsentValue | null>(null);
  const pushed = useRef(false);

  useEffect(() => {
    setConsent(getStoredConsent());
    function onChange(event: Event) {
      setConsent((event as CustomEvent<ConsentValue>).detail);
    }
    window.addEventListener("cookie-consent-changed", onChange);
    return () => window.removeEventListener("cookie-consent-changed", onChange);
  }, []);

  useEffect(() => {
    if (!ADSENSE_CLIENT_ID || !slotId || consent !== "accepted" || pushed.current) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushed.current = true;
    } catch {
      // adsbygoogle.js not loaded yet (race with AdSenseLoader's script
      // tag) — harmless no-op, the slot just stays empty.
    }
  }, [consent, slotId]);

  if (!ADSENSE_CLIENT_ID || !slotId || consent !== "accepted") return null;

  return (
    <ins
      ref={insRef}
      className={`adsbygoogle block ${className ?? ""}`}
      style={{ display: "block" }}
      data-ad-client={ADSENSE_CLIENT_ID}
      data-ad-slot={slotId}
      data-ad-format="auto"
      data-full-width-responsive="true"
    />
  );
}
