import { z } from "zod";

// Claude occasionally fills a structured tool call with the *string*
// "true"/"false" or "null" instead of the literal JSON value — seen in
// practice on this pipeline's first real runs (Haiku-tier calls in
// particular). Rather than reject a response that's semantically correct
// but literally malformed, coerce the common string forms before the real
// validator runs. Anything else passes through untouched and still fails
// validation as before — this isn't a laxer schema, just a tolerant one.
export function coercedBoolean() {
  return z.preprocess((value) => {
    if (typeof value === "string") {
      if (value.toLowerCase() === "true") return true;
      if (value.toLowerCase() === "false") return false;
    }
    return value;
  }, z.boolean());
}

// Separate from coercedBoolean().nullable(): a preprocessed string "null"
// needs the *inner* schema to accept null (outer .nullable() only
// short-circuits on the literal null value, which a string never is).
export function coercedNullableBoolean() {
  return z.preprocess((value) => {
    if (typeof value === "string") {
      if (value.toLowerCase() === "true") return true;
      if (value.toLowerCase() === "false") return false;
      if (value.toLowerCase() === "null") return null;
    }
    return value;
  }, z.boolean().nullable());
}

export function coercedNullableEnum<T extends [string, ...string[]]>(values: T) {
  return z.preprocess((value) => {
    if (typeof value === "string" && value.toLowerCase() === "null") return null;
    return value;
  }, z.enum(values).nullable());
}
