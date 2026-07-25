import { prisma, type Prisma } from "@istanbul-guide/db";
import { hashNormalizedRecord } from "@istanbul-guide/shared/content-hash";
import { buildAdapter } from "../src/adapters/registry.js";

// Runs just the fetch+upsert half of run-source.ts (see apps/workers/src/scheduler/run-source.ts)
// against every active source, WITHOUT calling processRawListing — for when
// ANTHROPIC_API_KEY isn't funded yet but we still want real discovered
// listings sitting in raw_listings, ready for the AI pipeline (or manual
// curation, see packages/ai-agents/scripts/manual-publish-*.ts) once it is.
async function main(): Promise<void> {
  const sources = await prisma.source.findMany({ where: { active: true } });

  for (const source of sources) {
    console.log(`\n=== ${source.slug} ===`);
    let created = 0;
    let updated = 0;
    let unchanged = 0;

    try {
      const adapter = buildAdapter(source);
      const records = await adapter.collect();

      for (const record of records) {
        const contentHash = hashNormalizedRecord(record);
        const existing = await prisma.rawListing.findUnique({
          where: {
            sourceId_sourceExternalId: { sourceId: source.id, sourceExternalId: record.sourceExternalId },
          },
        });

        if (existing?.contentHash === contentHash) {
          unchanged++;
          continue;
        }

        await prisma.rawListing.upsert({
          where: {
            sourceId_sourceExternalId: { sourceId: source.id, sourceExternalId: record.sourceExternalId },
          },
          create: {
            sourceId: source.id,
            sourceExternalId: record.sourceExternalId,
            rawPayload: record as unknown as Prisma.InputJsonValue,
            contentHash,
            status: "PENDING",
          },
          update: {
            rawPayload: record as unknown as Prisma.InputJsonValue,
            contentHash,
            status: "PENDING",
            fetchedAt: new Date(),
            errorMessage: null,
          },
        });

        if (existing) updated++;
        else created++;
      }

      console.log(`discovered ${records.length} — created ${created}, updated ${updated}, unchanged ${unchanged}`);
    } catch (error) {
      console.error(`  FAILED: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  await prisma.$disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await prisma.$disconnect();
  process.exit(1);
});
