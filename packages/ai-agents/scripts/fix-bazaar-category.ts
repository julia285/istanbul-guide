import { prisma } from "@istanbul-guide/db";

// One-off fix: Grand Bazaar and Spice Bazaar were first created under the
// "markets" category, which has no public Place route (only ever used for
// Event categorization) — their links would 404. Moves them to
// "landmarks" and regenerates canonicalUrl to match.
const SITE_BASE_URL = process.env.SITE_BASE_URL ?? "https://istanbul-guide-delta.vercel.app";
const NAMES = ["Grand Bazaar", "Spice Bazaar"];

async function main(): Promise<void> {
  const landmarks = await prisma.category.findUniqueOrThrow({ where: { slug: "landmarks" } });

  for (const name of NAMES) {
    const translation = await prisma.placeTranslation.findFirst({
      where: { locale: "en", name },
      include: { place: { include: { translations: true } } },
    });
    if (!translation) {
      console.log(`not found: ${name}`);
      continue;
    }

    await prisma.place.update({ where: { id: translation.placeId }, data: { categoryId: landmarks.id } });

    for (const t of translation.place.translations) {
      await prisma.placeTranslation.update({
        where: { id: t.id },
        data: { canonicalUrl: `${SITE_BASE_URL}/${t.locale}/${landmarks.slug}/${t.slug}` },
      });
    }

    console.log(`fixed: ${name} -> category=${landmarks.slug}`);
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
