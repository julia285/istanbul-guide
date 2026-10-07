// Read-only database health check: `pnpm db:check` from the repo root.
// Distinguishes "the database is unreachable/paused" (an ops problem the
// owner has to fix in the Supabase dashboard) from a code bug, and prints a
// snapshot of content counts. Never writes.
import { prisma } from "@istanbul-guide/db";

const PAUSED_HINTS = ["tenant/user", "not found", "ENOTFOUND", "Can't reach database server"];

async function main(): Promise<void> {
  const startedAt = Date.now();
  try {
    const [events, places, articles, sources, rawListings] = await Promise.all([
      prisma.event.groupBy({ by: ["status"], _count: true }),
      prisma.place.groupBy({ by: ["status"], _count: true }),
      prisma.article.groupBy({ by: ["type", "status"], _count: true }),
      prisma.source.findMany({
        select: { slug: true, active: true, healthStatus: true, lastSuccessAt: true },
        orderBy: { slug: "asc" },
      }),
      prisma.rawListing.groupBy({ by: ["status"], _count: true }),
    ]);

    console.log(`DB OK (${Date.now() - startedAt} ms)\n`);
    console.log("Events:", Object.fromEntries(events.map((r) => [r.status, r._count])));
    console.log("Places:", Object.fromEntries(places.map((r) => [r.status, r._count])));
    console.log(
      "Articles:",
      Object.fromEntries(articles.map((r) => [`${r.type}/${r.status}`, r._count])),
    );
    console.log("Raw listings:", Object.fromEntries(rawListings.map((r) => [r.status, r._count])));
    console.log("\nSources:");
    for (const source of sources) {
      const lastSuccess = source.lastSuccessAt?.toISOString().slice(0, 16) ?? "never";
      console.log(
        `  ${source.slug.padEnd(12)} active=${source.active} health=${source.healthStatus ?? "-"} lastSuccess=${lastSuccess}`,
      );
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("DB UNREACHABLE\n");
    console.error(message.split("\n").filter(Boolean).slice(-2).join("\n"));
    if (PAUSED_HINTS.some((hint) => message.includes(hint))) {
      console.error(
        "\nHint: this is what a paused Supabase free-tier project looks like.\n" +
          "Restore it at supabase.com → Dashboard → project → Restore project.",
      );
    }
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

await main();
