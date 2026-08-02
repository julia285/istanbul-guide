import { z } from "zod";
import { coercedBoolean } from "./zod-helpers.js";

// What the Cleaner Agent extracts from a messy source record. Everything
// downstream (Writer, Category, SEO) works from THESE facts, not the raw
// source text — see agents/writer.ts for why that matters.
export const cleanedFactsSchema = z.object({
  name: z.string().min(1),
  venueName: z.string().optional(),
  addressText: z.string().optional(),
  // { offset: true } — the Cleaner Agent's own system prompt tells it to
  // assume Europe/Istanbul (+03:00) rather than convert to UTC, so the
  // default offset-less .datetime() (Zod only accepts a "Z" suffix) was
  // rejecting every real response. Discovered on this pipeline's first-ever
  // live run once a funded API key existed to actually call it.
  startAt: z.string().datetime({ offset: true }).optional(),
  endAt: z.string().datetime({ offset: true }).optional(),
  // Seen returning the literal string "<UNKNOWN>" (not just "true"/"false")
  // when the source text never states a price at all — e.g. a cultural
  // event announcement with no ticketing info. isFree is a required field
  // downstream (pipeline.ts builds the Event.price object from it), so an
  // unrecognized value defaults to false: better to show no "Free" badge on
  // an event that might charge than to falsely advertise free entry.
  isFree: z.preprocess((value) => {
    if (typeof value === "string") {
      const normalized = value.toLowerCase();
      if (normalized === "true") return true;
      if (normalized === "false") return false;
      return false;
    }
    return value;
  }, z.boolean()),
  priceAmount: z.number().optional(),
  priceCurrency: z.string().optional(),
  isIndoor: coercedBoolean().optional(),
  features: z.array(z.string()).describe(
    "Short factual bullet points extracted from the source (e.g. 'live DJ set', 'rooftop venue', 'doors at 9pm') — used by the Writer Agent as raw material, never quoted verbatim.",
  ),
});

export type CleanedFacts = z.infer<typeof cleanedFactsSchema>;
