import { prisma } from "@istanbul-guide/db";
import { isFactsOnlySource, processRawListing } from "../src/pipeline.js";

// Runs every PENDING raw listing through the real AI pipeline — the first
// full batch run against a funded ANTHROPIC_API_KEY. Mirrors what
// apps/workers' scheduler does per-source, just applied directly to
// whatever's already queued instead of re-fetching. One bad item can't
// abort the run (logged and counted, same as run-source.ts).

const SITE_BASE_URL = process.env.SITE_BASE_URL ?? "https://istanbul-guide-delta.vercel.app";

async function main(): Promise<void> {
  const rawListings = await prisma.rawListing.findMany({
    where: { status: "PENDING" },
    include: { source: true },
    orderBy: { fetchedAt: "asc" },
  });

  console.log(`Processing ${rawListings.length} pending raw listings...\n`);

  const counts: Record<string, number> = { PUBLISHED: 0, REVIEW: 0, REJECTED: 0, DUPLICATE: 0, ERROR: 0 };

  for (const rawListing of rawListings) {
    try {
      const outcome = await processRawListing(rawListing, SITE_BASE_URL, {
        allowAutoPublish: rawListing.source.autoPublishEnabled,
        factsOnly: isFactsOnlySource(rawListing.source),
      });
      counts[outcome.status] = (counts[outcome.status] ?? 0) + 1;
      console.log(`[${outcome.status}] ${rawListing.source.slug} — ${rawListing.sourceExternalId}`);
    } catch (error) {
      counts.ERROR++;
      const message = error instanceof Error ? error.message : String(error);
      console.log(`[ERROR] ${rawListing.source.slug} — ${rawListing.sourceExternalId}: ${message.slice(0, 200)}`);
      await prisma.rawListing.update({
        where: { id: rawListing.id },
        data: { status: "ERROR", errorMessage: message },
      });
    }
  }

  console.log("\n=== Summary ===");
  for (const [status, count] of Object.entries(counts)) {
    console.log(`${status}: ${count}`);
  }

  await prisma.$disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await prisma.$disconnect();
  process.exit(1);
});
