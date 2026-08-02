import { z } from "zod";
import { CATEGORY_SLUGS, DISTRICT_SLUGS, TAG_SLUGS } from "../taxonomy.js";
import { coercedNullableBoolean, coercedNullableEnum } from "./zod-helpers.js";

export const categorizationSchema = z.object({
  categorySlug: z.enum(CATEGORY_SLUGS as [string, ...string[]]),
  // coercedNullableEnum(): the model was returning the *string* "null"
  // rather than the literal JSON value here on real runs — plain
  // .nullable() only accepts the latter. See zod-helpers.ts.
  districtSlug: coercedNullableEnum(DISTRICT_SLUGS as [string, ...string[]]).describe(
    "Null if the district genuinely cannot be determined from the address/venue name — do not guess.",
  ),
  tagSlugs: z.array(z.enum(TAG_SLUGS as [string, ...string[]])),
  isIndoor: coercedNullableBoolean(),
});

export type Categorization = z.infer<typeof categorizationSchema>;
