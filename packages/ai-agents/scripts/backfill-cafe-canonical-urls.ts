import { prisma } from "@istanbul-guide/db";

// Cafes used to live at /cafes/[slug]; that route was folded into
// /restaurants/[slug] (same admin screen, same public section as
// restaurants — see the layout.tsx nav change). The 3 cafes published
// before the merge still have canonicalUrl pointing at the old path.
const SITE_BASE_URL = process.env.SITE_BASE_URL ?? "https://istanbul-guide-delta.vercel.app";

async function main(): Promise<void> {
  const translations = await prisma.placeTranslation.findMany({
    where: { canonicalUrl: { contains: "/cafes/" }, place: { category: { slug: "cafes" } } },
  });

  for (const translation of translations) {
    const newUrl = `${SITE_BASE_URL}/${translation.locale}/restaurants/${translation.slug}`;
    await prisma.placeTranslation.update({
      where: { id: translation.id },
      data: { canonicalUrl: newUrl },
    });
    console.log(`updated: ${translation.name} (${translation.locale}) -> ${newUrl}`);
  }
  console.log(`done: ${translations.length} translations updated`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
