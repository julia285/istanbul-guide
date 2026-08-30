import { prisma } from "@istanbul-guide/db";
import { geocodeAddress } from "@istanbul-guide/shared";

// One-off fix: these landmarks' addressText was too generic ("Alemdar
// Mah., Fatih" etc.), so the shared geocoder's district-level fallback
// query landed all of them on the same "Fatih" centroid — useless for a
// route map where each stop needs to be distinct. Re-geocoding by the
// landmark's own well-known name instead.
const FIXES: Record<string, string> = {
  "Blue Mosque": "Sultan Ahmed Mosque, Istanbul, Turkey",
  "Hagia Sophia": "Hagia Sophia, Istanbul, Turkey",
  "Basilica Cistern": "Basilica Cistern, Istanbul, Turkey",
  "Gülhane Park": "Gulhane Park, Istanbul, Turkey",
  "Süleymaniye Mosque": "Suleymaniye Mosque, Istanbul, Turkey",
  "Spice Bazaar": "Spice Bazaar, Eminonu, Istanbul, Turkey",
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main(): Promise<void> {
  for (const [name, query] of Object.entries(FIXES)) {
    const translation = await prisma.placeTranslation.findFirst({ where: { locale: "en", name } });
    if (!translation) {
      console.log(`not found: ${name}`);
      continue;
    }
    const result = await geocodeAddress(query);
    if (result) {
      await prisma.place.update({ where: { id: translation.placeId }, data: { lat: result.lat, lng: result.lng } });
      console.log(`fixed: ${name} -> ${result.lat}, ${result.lng}`);
    } else {
      console.log(`no result: ${name}`);
    }
    await sleep(1100);
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
