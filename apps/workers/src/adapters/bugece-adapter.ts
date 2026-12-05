import { z } from "zod";
import { normalizedRecordSchema, type NormalizedRecord } from "@istanbul-guide/shared";
import type { SourceAdapter, RawEventCandidate, HealthCheckResult } from "./types.js";

// BUGECE (bugece.co), read through its public API
// (https://bugece.co/api/openapi.json) instead of scraping event pages.
// The site's terms forbid copying its content and the API states no reuse
// license, so only bare facts are taken (name, time, venue, starting price)
// plus the link that sends the visitor to BUGECE to buy. Descriptions and
// images are deliberately never read.
export const bugeceSourceConfigSchema = z.object({
  city: z.string().min(1).default("istanbul"),
});

export type BugeceSourceConfig = z.infer<typeof bugeceSourceConfigSchema>;

const LIST_URL = "https://bugece.co/api/list";
const PAGE_SIZE = 100;
// A runaway guard: ~150 Istanbul events fit in two pages today.
const MAX_PAGES = 10;
const REQUEST_TIMEOUT_MS = 15_000;
const USER_AGENT = "IstanbulGuideBot/1.0 (event listing aggregator, links back to the source)";

const hitSchema = z.object({
  slug: z.string().min(1),
  name: z.string().min(1),
  start_time: z.string(),
  end_time: z.string().nullish(),
  venue: z.object({ name: z.string().nullish() }).nullish(),
  city: z.object({ name: z.string() }),
  _geo: z.object({ lat: z.number(), lng: z.number() }).nullish(),
  music_categories: z.array(z.object({ name: z.string() })).nullish(),
  show_price: z.boolean().nullish(),
  starting_from: z.number().nullish(),
  notice: z.object({ status: z.string().nullish() }).nullish(),
});

const listSchema = z.object({
  data: z.object({ totalHits: z.number(), hits: z.array(z.unknown()) }),
});

// "İstanbul".toLowerCase() yields a combining dot, so fold it explicitly.
function foldCity(name: string): string {
  return name.replace(/İ/g, "I").toLowerCase();
}

export class BugeceAdapter implements SourceAdapter {
  constructor(private readonly config: BugeceSourceConfig) {}

  getSourceName(): string {
    return "BUGECE";
  }

  private async fetchPage(page: number): Promise<z.infer<typeof listSchema>["data"]> {
    const url = new URL(LIST_URL);
    url.search = new URLSearchParams({
      indices: "events",
      city: this.config.city,
      page: String(page),
      pageSize: String(PAGE_SIZE),
    }).toString();
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${res.statusText} fetching ${url.href}`);
    }
    return listSchema.parse(await res.json()).data;
  }

  // The list response already carries every fact we use, so there is no
  // per-event request.
  async fetchEventList(): Promise<RawEventCandidate[]> {
    const candidates: RawEventCandidate[] = [];
    for (let page = 1; page <= MAX_PAGES; page++) {
      const { hits, totalHits } = await this.fetchPage(page);
      for (const hit of hits) {
        const slug = (hit as { slug?: unknown }).slug;
        if (typeof slug === "string") {
          candidates.push({ url: `https://bugece.co/event/${slug}`, json: hit });
        }
      }
      if (hits.length < PAGE_SIZE || candidates.length >= totalHits) break;
    }
    return candidates;
  }

  async discoverEventUrls(): Promise<string[]> {
    return (await this.fetchEventList()).map((candidate) => candidate.url);
  }

  async fetchEventDetails(candidate: RawEventCandidate): Promise<RawEventCandidate> {
    return candidate;
  }

  normalizeEvent(raw: RawEventCandidate): NormalizedRecord | null {
    const parsed = hitSchema.safeParse(raw.json);
    if (!parsed.success) return null;
    const hit = parsed.data;

    if (foldCity(hit.city.name) !== foldCity(this.config.city)) return null;
    // Postponed or cancelled events must not be listed as upcoming.
    if (hit.notice?.status && hit.notice.status !== "scheduled") return null;

    const venue = hit.venue?.name?.trim();
    const genres = hit.music_categories?.map((genre) => genre.name).join(", ");

    const record = normalizedRecordSchema.safeParse({
      // Same id shape the previous page-based adapter used, so rows already
      // ingested are recognised rather than duplicated.
      sourceExternalId: `https://bugece.co/en/events/${hit.slug}`,
      sourceUrl: raw.url,
      ticketUrl: raw.url,
      name: hit.name.trim(),
      startAt: hit.start_time,
      endAt: hit.end_time ?? undefined,
      addressText: venue ? `${venue}, ${hit.city.name}` : undefined,
      coordinates: hit._geo ?? undefined,
      categoryHint: genres || undefined,
      priceHint: hit.show_price && hit.starting_from ? `from ${hit.starting_from} TRY` : undefined,
    });
    return record.success ? record.data : null;
  }

  validateEvent(record: NormalizedRecord): boolean {
    return normalizedRecordSchema.safeParse(record).success;
  }

  async healthCheck(): Promise<HealthCheckResult> {
    try {
      const { totalHits } = await this.fetchPage(1);
      return { ok: totalHits > 0, detail: `${totalHits} events listed` };
    } catch (error) {
      return { ok: false, detail: error instanceof Error ? error.message : String(error) };
    }
  }

  async collect(): Promise<NormalizedRecord[]> {
    const candidates = await this.fetchEventList();
    return candidates.flatMap((candidate) => {
      const record = this.normalizeEvent(candidate);
      return record ? [record] : [];
    });
  }
}
