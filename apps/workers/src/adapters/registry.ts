import type { Source } from "@istanbul-guide/db";
import type { SourceAdapter } from "./types.js";
import { RssAdapter, rssSourceConfigSchema } from "./rss-adapter.js";
import { BugeceAdapter, bugeceSourceConfigSchema } from "./bugece-adapter.js";
import { BubiletAdapter, bubiletSourceConfigSchema } from "./bubilet-adapter.js";

// API and SCRAPE sources are bespoke per-site (unlike RSS, which shares one
// generic adapter class keyed by config) — keyed by Source.slug so adding
// a new source is "add a factory entry + write the adapter class", no
// changes needed to the scheduler or AI pipeline.
const SITE_ADAPTERS: Record<string, (scrapeConfig: unknown) => SourceAdapter> = {
  bugece: (scrapeConfig) => new BugeceAdapter(bugeceSourceConfigSchema.parse(scrapeConfig ?? {})),
  bubilet: (scrapeConfig) => new BubiletAdapter(bubiletSourceConfigSchema.parse(scrapeConfig ?? {})),
};

export function buildAdapter(source: Source): SourceAdapter {
  switch (source.type) {
    case "RSS":
      return new RssAdapter(rssSourceConfigSchema.parse(source.scrapeConfig));
    case "API":
    case "SCRAPE": {
      const factory = SITE_ADAPTERS[source.slug];
      if (!factory) {
        throw new Error(
          `No adapter implemented for source slug "${source.slug}" — add one to SITE_ADAPTERS in registry.ts`,
        );
      }
      return factory(source.scrapeConfig);
    }
    default:
      throw new Error(`Unknown source type "${source.type as string}" (source: ${source.slug})`);
  }
}
