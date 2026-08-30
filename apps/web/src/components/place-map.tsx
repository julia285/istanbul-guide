"use client";

import dynamic from "next/dynamic";
import type { PlaceMapPin } from "./place-map-inner";

// Leaflet touches `window`/`document` at import time, which breaks server
// rendering — ssr: false is only valid from a Client Component in the App
// Router, hence this thin wrapper around the actual map implementation.
const PlaceMapInner = dynamic(() => import("./place-map-inner"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center text-sm text-(--color-ink)/40">
      Loading map…
    </div>
  ),
});

export function PlaceMap({ pins, route }: { pins: PlaceMapPin[]; route?: boolean }) {
  return <PlaceMapInner pins={pins} route={route} />;
}
