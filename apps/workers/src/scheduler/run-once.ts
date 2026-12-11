import { prisma } from "@istanbul-guide/db";
import { runSource } from "./run-source.js";

// One-off run of a single source: `tsx src/scheduler/run-once.ts <slug> [limit]`.
// Does not touch the Source's schedule or health fields.
async function main(): Promise<void> {
  const [slug, limitArg] = process.argv.slice(2);
  if (!slug) throw new Error("usage: run-once.ts <source-slug> [limit]");
  const source = await prisma.source.findUniqueOrThrow({ where: { slug } });
  const limit = limitArg ? Number(limitArg) : undefined;
  console.log(await runSource(source, { limit }));
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
