import { prisma } from "@istanbul-guide/db";
import { isFactsOnlySource, processRawListing } from "../src/pipeline.js";

// One-off proof run: picks one genuinely fresh raw listing and runs it
// through the real AI pipeline (Cleaner -> Category -> Dedupe -> Writer ->
// Translation -> SEO -> Quality), exactly as apps/workers would in
// production, so the owner can see real AI-agent output side by side with
// the manual curation done earlier this session.
async function main(): Promise<void> {
  const rawListing = await prisma.rawListing.findFirst({
    where: { status: "PENDING" },
    orderBy: { fetchedAt: "desc" },
    include: { source: true },
  });

  if (!rawListing) {
    console.log("No PENDING raw listings found.");
    await prisma.$disconnect();
    return;
  }

  console.log(`Processing raw listing ${rawListing.id} from ${rawListing.source.slug}`);
  console.log("Raw payload:", JSON.stringify(rawListing.rawPayload, null, 2));

  const outcome = await processRawListing(rawListing, "https://istanbul-guide-delta.vercel.app", {
    allowAutoPublish: rawListing.source.autoPublishEnabled,
    factsOnly: isFactsOnlySource(rawListing.source),
  });

  console.log("\nPipeline outcome:", JSON.stringify(outcome, null, 2));

  if (outcome.status !== "DUPLICATE") {
    const event = await prisma.event.findUnique({
      where: { id: outcome.eventId },
      include: { translations: true, category: true, district: true, tags: { include: { tag: true } } },
    });
    console.log("\n=== Real AI-generated event ===");
    console.log(JSON.stringify(event, null, 2));
  }

  await prisma.$disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await prisma.$disconnect();
  process.exit(1);
});
