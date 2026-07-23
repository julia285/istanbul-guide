// Free geocoding via OpenStreetMap's Nominatim — no API key, no billing,
// which fits this project's bootstrapped/cost-sensitive constraint (see
// architecture doc). Usage policy requires a real identifying User-Agent
// and caps requests at 1/sec; a caller doing more than one geocodeAddress
// call (the backfill script) must space *those* calls out itself — the
// internal fallback retries below already respect the limit on their own.
const NOMINATIM_USER_AGENT = "IstanbulGuide/1.0 (+https://istanbul-guide-delta.vercel.app)";
const RETRY_DELAY_MS = 1100;

export interface GeocodeResult {
  lat: number;
  lng: number;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Turkish addresses like "Kemankeş Cd. No:57, Karaköy/Beyoğlu" often don't
// match Nominatim's parser as a single freeform query — the "No:X" building
// number and slash-separated neighborhood/district notation trip it up.
// Stripping the building number, then falling back to just the last
// comma-separated segment (usually the district), noticeably improves the
// hit rate without inventing any location that wasn't in the original text.
function simplifiedQueries(addressText: string): string[] {
  const withoutBuildingNumber = addressText.replace(/\bNo:\s?\d+\/?[A-Za-z]?\b/gi, "").replace(/,\s*,/g, ",");
  const segments = addressText.split(",").map((s) => s.trim());
  const lastSegment = segments[segments.length - 1];

  const candidates = [addressText, withoutBuildingNumber, lastSegment];
  return [...new Set(candidates.map((c) => c.trim()).filter(Boolean))];
}

async function lookupOnce(query: string): Promise<GeocodeResult | null> {
  const fullQuery = /istanbul/i.test(query) ? query : `${query}, Istanbul, Turkey`;
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=tr&q=${encodeURIComponent(fullQuery)}`;

  try {
    const response = await fetch(url, { headers: { "User-Agent": NOMINATIM_USER_AGENT } });
    if (!response.ok) return null;

    const results = (await response.json()) as Array<{ lat?: string; lon?: string }>;
    const first = results[0];
    if (!first?.lat || !first?.lon) return null;

    const lat = Number(first.lat);
    const lng = Number(first.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

    return { lat, lng };
  } catch {
    return null;
  }
}

export async function geocodeAddress(addressText: string): Promise<GeocodeResult | null> {
  const trimmed = addressText.trim();
  if (!trimmed) return null;

  const queries = simplifiedQueries(trimmed);
  for (let i = 0; i < queries.length; i++) {
    if (i > 0) await sleep(RETRY_DELAY_MS);
    const result = await lookupOnce(queries[i]);
    if (result) return result;
  }
  return null;
}
