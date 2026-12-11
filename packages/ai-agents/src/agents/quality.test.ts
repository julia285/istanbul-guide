import { describe, it, expect } from "vitest";
import { scoreQuality } from "./quality.js";
import type { CleanedFacts } from "../schemas/cleaned-facts.js";
import type { Categorization } from "../schemas/category.js";

const facts = (features: string[]) =>
  ({ name: "Event", startAt: "2026-12-12T18:00:00.000Z", isFree: false, features }) as CleanedFacts;

const categorization = (districtSlug: string | null, tagSlugs: string[]) =>
  ({ categorySlug: "concerts", districtSlug, tagSlugs, isIndoor: null }) as Categorization;

describe("scoreQuality", () => {
  it("leaves scores of ordinary sources unchanged", () => {
    expect(scoreQuality(facts(["live set"]), categorization("besiktas", ["live-music"]), true)).toEqual({
      score: 1,
      decision: "PUBLISHED",
      reasons: [],
    });
    // No image: 0.85, under the 0.9 publish bar.
    expect(
      scoreQuality(facts(["live set"]), categorization("besiktas", ["live-music"]), false).decision,
    ).toBe("REVIEW");
  });

  it("publishes a complete facts-only listing despite no image or features", () => {
    const result = scoreQuality(facts([]), categorization("besiktas", ["live-music"]), false, true);
    expect(result).toEqual({ score: 1, decision: "PUBLISHED", reasons: [] });
  });

  it("does not hold back a facts-only listing for lack of a district", () => {
    const noDistrict = scoreQuality(facts([]), categorization(null, ["live-music"]), false, true);
    expect(noDistrict).toEqual({ score: 1, decision: "PUBLISHED", reasons: [] });
    // Ordinary sources still need one.
    expect(scoreQuality(facts(["x"]), categorization(null, ["live-music"]), true).decision).toBe("REVIEW");
  });

  it("still sends a facts-only listing to review when core facts are missing", () => {
    const noTags = scoreQuality(facts([]), categorization("besiktas", []), false, true);
    expect(noTags.decision).toBe("REVIEW");
    expect(noTags.reasons).toEqual(["no tags assigned"]);
  });
});
