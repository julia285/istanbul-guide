import { prisma, type Prisma } from "@istanbul-guide/db";
import { slugify, geocodeAddress } from "@istanbul-guide/shared";

// Second museums batch — three mainstream (not hidden-gem) cultural
// landmarks added specifically because the first two neighborhood guides
// (see manual-publish-guides.ts) were criticized for being too
// food-and-cafe-heavy with no real culture/history stops. Facts verified
// via live web search immediately before writing this (Wikipedia,
// official museum sites, Pera Museum's own visit page) — same discipline
// as manual-publish-museums.ts. Lands as REVIEW, not PUBLISHED.

const SITE_BASE_URL = process.env.SITE_BASE_URL ?? "http://localhost:3000";

interface ManualMuseum {
  addressText: string;
  districtSlug: string;
  website?: string;
  sourceUrl: string;
  tags: string[];
  en: { name: string; description: string; metaTitle: string; metaDescription: string; keywords: string[] };
  tr: { name: string; description: string; metaTitle: string; metaDescription: string; keywords: string[] };
}

const MUSEUMS: ManualMuseum[] = [
  {
    addressText: "Meşrutiyet Cd. No:65, 34430 Beyoğlu",
    districtSlug: "beyoglu",
    website: "https://www.peramuseum.org",
    sourceUrl: "https://en.wikipedia.org/wiki/Pera_Museum",
    tags: ["indoor", "tourist-friendly"],
    en: {
      name: "Pera Museum",
      description:
        "A private museum on Meşrutiyet Avenue built around three core collections: Orientalist painting (including Osman Hamdi Bey's \"The Tortoise Trainer\"), Anatolian weights and measures, and Kütahya tiles and ceramics, alongside a program of major international temporary exhibitions.",
      metaTitle: "Pera Museum, Beyoğlu",
      metaDescription: "Pera Museum on Meşrutiyet Avenue holds Orientalist painting, Kütahya ceramics, and major touring exhibitions.",
      keywords: ["Pera Museum Istanbul", "Meşrutiyet Caddesi", "Osman Hamdi Bey"],
    },
    tr: {
      name: "Pera Müzesi",
      description:
        "Meşrutiyet Caddesi'nde yer alan özel müze, üç temel koleksiyon etrafında şekilleniyor: Oryantalist resim (Osman Hamdi Bey'in \"Kaplumbağa Terbiyecisi\" dahil), Anadolu Ölçü ve Tartıları, ve Kütahya Çini ve Seramikleri — bunlara ek olarak büyük uluslararası geçici sergiler de düzenleniyor.",
      metaTitle: "Pera Müzesi, Beyoğlu",
      metaDescription: "Meşrutiyet Caddesi'ndeki Pera Müzesi, Oryantalist resim, Kütahya seramikleri ve büyük gezici sergiler sunuyor.",
      keywords: ["Pera Müzesi", "Meşrutiyet Caddesi", "Osman Hamdi Bey"],
    },
  },
  {
    addressText: "Şahkulu Mah., Galip Dede Cd. No:15, 34420 Beyoğlu",
    districtSlug: "beyoglu",
    sourceUrl: "https://en.wikipedia.org/wiki/Galata_Mevlevi_Lodge_Museum",
    tags: ["indoor", "tourist-friendly"],
    en: {
      name: "Galata Mevlevi Museum",
      description:
        "A Sufi lodge founded in 1491 at the top of Galip Dede Street, one of the oldest Mevlevi lodges in Istanbul. Opened to the public as a museum in 1975, it displays calligraphy, Mehter instruments, and dervish artifacts, and periodically hosts Sema (whirling dervish) ceremonies in its original ceremonial hall.",
      metaTitle: "Galata Mevlevi Museum, Beyoğlu",
      metaDescription: "A 1491 Sufi lodge turned museum on Galip Dede Street, with Sema ceremonies held in its original hall.",
      keywords: ["Galata Mevlevi Museum", "Galip Dede Street", "whirling dervish Istanbul"],
    },
    tr: {
      name: "Galata Mevlevihanesi Müzesi",
      description:
        "1491'de Galip Dede Caddesi'nin başında kurulan, İstanbul'un en eski Mevlevihanelerinden biri olan tekke. 1975'te müze olarak ziyarete açılan mekan, hat sanatı, mehter çalgıları ve derviş eşyaları sergiliyor; özgün semahanesinde zaman zaman Sema törenleri de düzenleniyor.",
      metaTitle: "Galata Mevlevihanesi Müzesi, Beyoğlu",
      metaDescription: "Galip Dede Caddesi'nde 1491'de kurulan tekke, bugün müze; özgün semahanesinde Sema törenleri düzenleniyor.",
      keywords: ["Galata Mevlevihanesi", "Galip Dede Caddesi", "Sema töreni İstanbul"],
    },
  },
  {
    addressText: "Caferağa Mah., Yusuf Kamil Paşa Sk. No:5, 34710 Kadıköy",
    districtSlug: "kadikoy",
    website: "https://barismanco.kadikoy.bel.tr",
    sourceUrl: "https://en.wikipedia.org/wiki/Bar%C4%B1%C5%9F_Man%C3%A7o",
    tags: ["indoor", "tourist-friendly"],
    en: {
      name: "Barış Manço Museum",
      description:
        "The Kadıköy house where beloved Turkish rock musician and television host Barış Manço lived, preserved as it was and opened as a museum by Kadıköy Municipality after his death in 1999 — instruments, stage costumes, awards, and personal belongings left largely untouched.",
      metaTitle: "Barış Manço Museum, Kadıköy",
      metaDescription: "Musician Barış Manço's Kadıköy home, preserved as a museum by Kadıköy Municipality.",
      keywords: ["Baris Manco Museum", "Kadikoy museum", "Turkish rock musician house"],
    },
    tr: {
      name: "Barış Manço Evi",
      description:
        "Sevilen rock müzisyeni ve televizyoncu Barış Manço'nun yaşadığı Kadıköy'deki ev, 1999'daki vefatının ardından Kadıköy Belediyesi tarafından olduğu gibi korunarak müzeye dönüştürüldü — enstrümanlar, sahne kostümleri, ödüller ve kişisel eşyalar büyük ölçüde dokunulmadan sergileniyor.",
      metaTitle: "Barış Manço Evi, Kadıköy",
      metaDescription: "Barış Manço'nun Kadıköy'deki evi, Kadıköy Belediyesi tarafından müzeye dönüştürüldü.",
      keywords: ["Barış Manço Evi", "Kadıköy müze", "Barış Manço müzesi"],
    },
  },
];

function buildMuseumJsonLd(museum: ManualMuseum, locale: "en" | "tr"): Record<string, unknown> {
  const copy = museum[locale];
  return {
    "@context": "https://schema.org",
    "@type": "Museum",
    name: copy.name,
    description: copy.description,
    ...(museum.website ? { sameAs: museum.website } : {}),
    address: { "@type": "PostalAddress", streetAddress: museum.addressText, addressCountry: "TR" },
  };
}

async function main(): Promise<void> {
  const category = await prisma.category.findUniqueOrThrow({ where: { slug: "museums" } });

  for (const museum of MUSEUMS) {
    const [district, tags, coords] = await Promise.all([
      prisma.district.findUniqueOrThrow({ where: { slug: museum.districtSlug } }),
      museum.tags.length ? prisma.tag.findMany({ where: { slug: { in: museum.tags } } }) : Promise.resolve([]),
      geocodeAddress(museum.addressText),
    ]);

    const enSlug = slugify(museum.en.name);
    const trSlug = slugify(museum.tr.name);

    const place = await prisma.place.create({
      data: {
        sourceUrl: museum.sourceUrl,
        addressText: museum.addressText,
        categoryId: category.id,
        districtId: district.id,
        lat: coords?.lat,
        lng: coords?.lng,
        contact: museum.website ? { website: museum.website } : undefined,
        status: "REVIEW",
        confidenceScore: 0.95,
        tags: { create: tags.map((tag) => ({ tagId: tag.id })) },
        translations: {
          create: [
            {
              locale: "en",
              name: museum.en.name,
              description: museum.en.description,
              slug: enSlug,
              metaTitle: museum.en.metaTitle,
              metaDescription: museum.en.metaDescription,
              canonicalUrl: `${SITE_BASE_URL}/en/museums/${enSlug}`,
              keywords: museum.en.keywords,
              ogTitle: museum.en.metaTitle,
              ogDescription: museum.en.metaDescription,
              schemaJsonLd: buildMuseumJsonLd(museum, "en") as Prisma.InputJsonValue,
            },
            {
              locale: "tr",
              name: museum.tr.name,
              description: museum.tr.description,
              slug: trSlug,
              metaTitle: museum.tr.metaTitle,
              metaDescription: museum.tr.metaDescription,
              canonicalUrl: `${SITE_BASE_URL}/tr/museums/${trSlug}`,
              keywords: museum.tr.keywords,
              ogTitle: museum.tr.metaTitle,
              ogDescription: museum.tr.metaDescription,
              schemaJsonLd: buildMuseumJsonLd(museum, "tr") as Prisma.InputJsonValue,
            },
          ],
        },
      },
    });

    await prisma.reviewQueueItem.create({
      data: {
        entityType: "place",
        entityId: place.id,
        reason: "manually curated cultural-landmark museum batch, pending owner review before publish",
        confidenceScore: 0.95,
      },
    });

    console.log(`created REVIEW: ${place.id} — ${museum.en.name} (geocoded: ${coords ? "yes" : "no"})`);
  }
  console.log("done");
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
