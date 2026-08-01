"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import { getStoredConsent, type ConsentValue } from "./cookie-consent-banner";

// Publisher ID isn't set until a real AdSense account exists — this
// component is inert (renders nothing) until NEXT_PUBLIC_ADSENSE_CLIENT_ID
// is configured in the environment, so shipping it now is safe: no script
// loads, no ads appear, nothing to review for AdSense approval yet.
const ADSENSE_CLIENT_ID = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;

export function AdSenseLoader() {
  const [consent, setConsent] = useState<ConsentValue | null>(null);

  useEffect(() => {
    setConsent(getStoredConsent());
    function onChange(event: Event) {
      setConsent((event as CustomEvent<ConsentValue>).detail);
    }
    window.addEventListener("cookie-consent-changed", onChange);
    return () => window.removeEventListener("cookie-consent-changed", onChange);
  }, []);

  if (!ADSENSE_CLIENT_ID || consent !== "accepted") return null;

  return (
    <Script
      async
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT_ID}`}
      crossOrigin="anonymous"
      strategy="afterInteractive"
    />
  );
}
