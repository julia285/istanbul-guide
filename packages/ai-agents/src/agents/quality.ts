import type { CleanedFacts } from "../schemas/cleaned-facts.js";
import type { Categorization } from "../schemas/category.js";

export type QualityDecision = "PUBLISHED" | "REVIEW" | "REJECTED";

export interface QualityResult {
  score: number;
  decision: QualityDecision;
  reasons: string[];
}

// Deliberately rule-based rather than another LLM call: the inputs are
// already-validated structured data at this point, so a transparent,
// debuggable formula is more trustworthy than asking a model to "grade
// itself" — and it's free. Publish threshold raised to 0.90 per the
// multi-source moderation policy (auto-publish only above that bar, now
// that more sources means more chances for a bad match to slip through).
const PUBLISH_THRESHOLD = 0.9;
const REVIEW_THRESHOLD = 0.5;

export function scoreQuality(
  facts: CleanedFacts,
  categorization: Categorization,
  hasImage: boolean,
  factsOnly = false,
): QualityResult {
  // A facts-only source (read for bare facts, with no description or image
  // taken by design — see isFactsOnlySource) can never yield features or an
  // image, so those checks don't apply to it. Its district doesn't either:
  // such sources name the venue and address themselves, and for BUGECE
  // most venues can't be placed in one of our districts reliably (6 of the
  // first 10 landed in review for that alone). The score is taken over the
  // checks that do apply. For every other source all weights apply and sum
  // to 1, so its scores are unchanged.
  const checks: Array<[boolean, number, string, boolean]> = [
    [Boolean(facts.startAt), 0.3, "missing start date/time", true],
    [Boolean(categorization.districtSlug), 0.25, "district could not be determined", !factsOnly],
    [facts.features.length > 0, 0.15, "no notable features extracted", !factsOnly],
    [hasImage, 0.15, "no image available", !factsOnly],
    [categorization.tagSlugs.length > 0, 0.15, "no tags assigned", true],
  ];

  let passedWeight = 0;
  let applicableWeight = 0;
  const reasons: string[] = [];
  for (const [passed, weight, reasonIfFailed, applies] of checks) {
    if (!applies) continue;
    applicableWeight += weight;
    if (passed) {
      passedWeight += weight;
    } else {
      reasons.push(reasonIfFailed);
    }
  }
  const score = Math.round((passedWeight / applicableWeight) * 100) / 100;

  const decision: QualityDecision =
    score >= PUBLISH_THRESHOLD ? "PUBLISHED" : score >= REVIEW_THRESHOLD ? "REVIEW" : "REJECTED";

  return { score, decision, reasons };
}
