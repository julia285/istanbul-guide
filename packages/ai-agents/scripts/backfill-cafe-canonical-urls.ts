import { prisma } from "@istanbul-guide/db";

// Cafes briefly lived at /restaurants/[slug] (folded in as a filter within
// the restaurants section); that merge was undone — cafes are back to
// their own /cafes/[slug] route, grouped with restaurants only in the nav
// ("Food & Drink" dropdown), not in the URL structure. Point canonicalUrl
// back at /cafes/ for the cafe rows still carrying the /restaurants/ value.
const SITE_BASE_URL = process.env.SITE_BASE_URL ?? "https://istanbul-guide-delta.vercel.app";

async function main(): Promise<void> {
  const translations = await prisma.placeTranslation.findMany({
    where: { canonicalUrl: { contains: "/restaurants/" }, place: { category: { slug: "cafes" } } },
  });

  for (const translation of translations) {
    const newUrl = `${SITE_BASE_URL}/${translation.locale}/cafes/${translation.slug}`;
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
