"use client";

import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Loaded from the CDN rather than bundled — Leaflet's default marker icons
// resolve their image paths relative to the CSS file's location, which
// breaks under Next.js's bundler. Simplest fix that doesn't fight the
// bundler: point straight at the same version's files on unpkg.
const DEFAULT_ICON = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

export interface PlaceMapPin {
  id: string;
  name: string;
  lat: number;
  lng: number;
  href: string;
  categoryLabel: string;
}

const ISTANBUL_CENTER: [number, number] = [41.0082, 28.9784];

// Numbered pins for route mode — makes the walking order legible on the
// map itself, matching the numbered stop list rendered alongside it.
function numberedIcon(position: number): L.DivIcon {
  return L.divIcon({
    className: "",
    html: `<div style="background:#c1502e;color:#fff;width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:600 13px sans-serif;box-shadow:0 1px 4px rgba(0,0,0,0.4);border:2px solid #fff;">${position}</div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -13],
  });
}

function FitBounds({ pins }: { pins: PlaceMapPin[] }) {
  const map = useMap();
  useEffect(() => {
    if (pins.length === 0) return;
    const bounds = L.latLngBounds(pins.map((pin) => [pin.lat, pin.lng] as [number, number]));
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
  }, [pins, map]);
  return null;
}

export default function PlaceMapInner({ pins, route }: { pins: PlaceMapPin[]; route?: boolean }) {
  return (
    <MapContainer center={ISTANBUL_CENTER} zoom={12} scrollWheelZoom className="h-full w-full">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        subdomains="abcd"
        maxZoom={19}
      />
      <FitBounds pins={pins} />
      {route && pins.length > 1 && (
        <Polyline
          positions={pins.map((pin) => [pin.lat, pin.lng] as [number, number])}
          pathOptions={{ color: "#c1502e", weight: 3, dashArray: "6 8" }}
        />
      )}
      {pins.map((pin, index) => (
        <Marker
          key={pin.id}
          position={[pin.lat, pin.lng]}
          icon={route ? numberedIcon(index + 1) : DEFAULT_ICON}
        >
          <Popup>
            <a href={pin.href} className="font-semibold text-(--color-teal-900)">
              {pin.name}
            </a>
            <div className="text-xs text-(--color-ink)/50">{pin.categoryLabel}</div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
