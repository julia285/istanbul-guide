import { prisma } from "@istanbul-guide/db";
import { geocodeAddress } from "@istanbul-guide/shared";

// One-off geocoding pass for the restaurants/cafes published before the map
// feature existed — real coordinates for already-verified real addresses,
// looked up via Nominatim (free, no API key). Nominatim's usage policy caps
// requests at 1/sec, so this deliberately runs sequentially with a delay
// between calls rather than in parallel.
const REQUEST_DELAY_MS = 1100;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main(): Promise<void> {
  const places = await prisma.place.findMany({
    where: { addressText: { not: null }, lat: null },
    select: { id: true, addressText: true, translations: { where: { locale: "en" }, select: { name: true } } },
  });

  let geocoded = 0;
  let failed = 0;

  for (const place of places) {
    const name = place.translations[0]?.name ?? place.id;
    const result = await geocodeAddress(place.addressText!);
    if (result) {
      await prisma.place.update({ where: { id: place.id }, data: { lat: result.lat, lng: result.lng } });
      console.log(`geocoded: ${name} -> ${result.lat}, ${result.lng}`);
      geocoded++;
    } else {
      console.warn(`no result: ${name} (${place.addressText})`);
      failed++;
    }
    await sleep(REQUEST_DELAY_MS);
  }

  console.log(`done: ${geocoded} geocoded, ${failed} failed, ${places.length} total`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
