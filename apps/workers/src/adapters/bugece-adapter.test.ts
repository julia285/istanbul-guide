import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { describe, it, expect, vi, afterEach } from "vitest";
import { hashNormalizedRecord } from "@istanbul-guide/shared/content-hash";
import { BugeceAdapter, bugeceSourceConfigSchema } from "./bugece-adapter.js";

// A real /api/list response trimmed to the fields the adapter reads, plus
// three synthetic hits (other city, cancelled, nameless).
const FIXTURE = readFileSync(
  path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    "__fixtures__",
    "bugece-api",
    "list-istanbul.json",
  ),
  "utf8",
);

function mockFetch(body = FIXTURE, status = 200) {
  return vi
    .spyOn(globalThis, "fetch")
    .mockImplementation(async () => new Response(body, { status }));
}

const adapter = () => new BugeceAdapter(bugeceSourceConfigSchema.parse({}));

describe("BugeceAdapter", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("collects only scheduled, named events in the configured city", async () => {
    mockFetch();
    const records = await adapter().collect();
    expect(records).toHaveLength(3);
    expect(records[0]).toMatchObject({
      name: "Chris Avantgarde | Klein Phönix",
      startAt: "2026-12-05T18:00:00.000Z",
      addressText: "Klein Phönix, Istanbul",
      priceHint: "from 950 TRY",
      ticketUrl: "https://bugece.co/event/chris-avantgarde-or-klein-phonix-12-05-26--aa7099d6",
      sourceExternalId:
        "https://bugece.co/en/events/chris-avantgarde-or-klein-phonix-12-05-26--aa7099d6",
    });
  });

  it("never carries over the source's descriptions or images", async () => {
    const withContent = JSON.parse(FIXTURE);
    Object.assign(withContent.data.hits[0], {
      description: "Source copy",
      image: "https://cdn.bugece.co/x.jpg",
    });
    mockFetch(JSON.stringify(withContent));
    const [record] = await adapter().collect();
    expect(record.description).toBeUndefined();
    expect(record.images).toEqual([]);
  });

  it("follows pagination until totalHits is reached", async () => {
    const hit = JSON.parse(FIXTURE).data.hits[0];
    const page = (count: number, offset: number) =>
      JSON.stringify({
        data: {
          totalHits: 130,
          hits: Array.from({ length: count }, (_, i) => ({ ...hit, slug: `e-${offset + i}` })),
        },
      });
    const spy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(page(100, 0)))
      .mockResolvedValueOnce(new Response(page(30, 100)));
    expect(await adapter().collect()).toHaveLength(130);
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it("fails the run on an HTTP error and reports it in healthCheck", async () => {
    mockFetch("", 503);
    await expect(adapter().collect()).rejects.toThrow("HTTP 503");
    expect(await adapter().healthCheck()).toMatchObject({ ok: false });
  });

  it("fails loudly when the response shape changes", async () => {
    mockFetch(JSON.stringify({ items: [] }));
    await expect(adapter().collect()).rejects.toThrow();
  });

  it("is idempotent: the same response hashes the same", async () => {
    mockFetch();
    const first = (await adapter().collect()).map(hashNormalizedRecord);
    const second = (await adapter().collect()).map(hashNormalizedRecord);
    expect(second).toEqual(first);
  });
});
