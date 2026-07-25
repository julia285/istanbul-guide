import { prisma, type Prisma } from "@istanbul-guide/db";
import { slugify, geocodeAddress } from "@istanbul-guide/shared";

// Launches the "museums" section (Category added via taxonomy.ts +
// seed-taxonomy.ts on 2026-07-25) with four real, independently verified
// small museums — chosen because they're genuinely valuable but not on the
// mainstream tourist circuit, following the user's ask to widen Hidden
// Gems beyond restaurants/cafes. Names, addresses, and facts below were
// confirmed via live web search (Wikipedia, TripAdvisor, the Museum of
// Innocence's own site) immediately before this script was written — not
// invented. Same review-queue discipline as manual-publish-2026-07-25.ts:
// status REVIEW, not PUBLISHED, pending owner approval.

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
    addressText: "Piri Paşa, Rahmi M. Koç Cd. No:3, 34445 Hasköy/Beyoğlu",
    districtSlug: "beyoglu",
    website: "https://www.rmk-museum.org.tr",
    sourceUrl: "https://en.wikipedia.org/wiki/Rahmi_M._Ko%C3%A7_Museum",
    tags: ["hidden-gem", "indoor", "family-friendly"],
    en: {
      name: "Rahmi M. Koç Museum",
      description:
        "Turkey's first museum dedicated to the history of transport, industry, and communications, set in a former Ottoman anchor foundry on the Golden Horn's northern shore. The collection runs from vintage cars and full-size ships to gramophones and aircraft, a genuinely offbeat alternative to the Sultanahmet museum circuit.",
      metaTitle: "Rahmi M. Koç Museum — Istanbul's Industrial History Museum",
      metaDescription: "Turkey's first museum of transport, industry, and communications, on the Golden Horn in Hasköy.",
      keywords: ["Rahmi Koc Museum Istanbul", "Haskoy museum", "industrial museum Istanbul"],
    },
    tr: {
      name: "Rahmi M. Koç Müzesi",
      description:
        "Türkiye'nin ulaşım, sanayi ve iletişim tarihine adanmış ilk müzesi, Haliç'in kuzey kıyısında eski bir Osmanlı çapa dökümhanesinde yer alıyor. Koleksiyon, klasik otomobillerden tam boy gemilere, gramofonlardan uçaklara uzanıyor; Sultanahmet müze rotasının dışında gerçekten alışılmadık bir alternatif.",
      metaTitle: "Rahmi M. Koç Müzesi — İstanbul'un Sanayi Tarihi Müzesi",
      metaDescription: "Türkiye'nin ulaşım, sanayi ve iletişim müzesi, Haliç kıyısında Hasköy'de.",
      keywords: ["Rahmi Koç Müzesi", "Hasköy müze", "sanayi müzesi İstanbul"],
    },
  },
  {
    addressText: "Firuzağa Mah., Çukurcuma Cd., Dalgıç Çıkmazı No:2, 34425 Beyoğlu",
    districtSlug: "beyoglu",
    website: "https://www.masumiyetmuzesi.org/en",
    sourceUrl: "https://en.wikipedia.org/wiki/The_Museum_of_Innocence_(museum)",
    tags: ["hidden-gem", "indoor"],
    en: {
      name: "Museum of Innocence",
      description:
        "Nobel laureate Orhan Pamuk's companion piece to his novel of the same name: a real house in Çukurcuma filled with 83 vitrines of everyday objects, one for each chapter, tracing a fictional 1970s–80s Istanbul love story through found artifacts rather than paintings or placards. A literary museum unlike anything else in the city.",
      metaTitle: "Museum of Innocence — Orhan Pamuk's Novel-Museum in Çukurcuma",
      metaDescription: "Orhan Pamuk's Museum of Innocence pairs his novel with 83 vitrines of real objects in a Çukurcuma house.",
      keywords: ["Museum of Innocence Istanbul", "Orhan Pamuk museum", "Cukurcuma museum"],
    },
    tr: {
      name: "Masumiyet Müzesi",
      description:
        "Nobel ödüllü yazar Orhan Pamuk'un aynı adlı romanının eşlik ettiği bu müze, Çukurcuma'da gerçek bir evde, her bölüm için bir tane olmak üzere 83 vitrinlik gündelik eşya koleksiyonuyla 1970-80'lerin hayali bir İstanbul aşk hikâyesini tablolar ya da etiketler yerine bulunmuş nesnelerle anlatıyor. Şehirde benzeri olmayan edebi bir müze.",
      metaTitle: "Masumiyet Müzesi — Çukurcuma'da Orhan Pamuk'un Roman-Müzesi",
      metaDescription: "Orhan Pamuk'un Masumiyet Müzesi, romanını Çukurcuma'daki bir evde 83 vitrinlik gerçek eşyayla birleştiriyor.",
      keywords: ["Masumiyet Müzesi", "Orhan Pamuk müzesi", "Çukurcuma müze"],
    },
  },
  {
    addressText: "Ömerpaşa Cd., Dr. Zeki Zeren Sk. No:17, Göztepe, 34730 Kadıköy",
    districtSlug: "kadikoy",
    sourceUrl: "https://en.wikipedia.org/wiki/Istanbul_Toy_Museum",
    tags: ["hidden-gem", "indoor", "family-friendly"],
    en: {
      name: "Istanbul Toy Museum",
      description:
        "Founded in 2005 by poet and novelist Sunay Akın in a restored Göztepe mansion, this museum holds around 4,000 toys and miniatures — some nearly 200 years old — from Turkey and abroad. A quiet, Kadıköy-side counterpoint to the city's blockbuster attractions.",
      metaTitle: "Istanbul Toy Museum, Göztepe — Kadıköy",
      metaDescription: "Founded by Sunay Akın in 2005, Istanbul Toy Museum holds ~4,000 toys in a restored Göztepe mansion.",
      keywords: ["Istanbul Toy Museum", "Goztepe museum", "Kadikoy museum"],
    },
    tr: {
      name: "İstanbul Oyuncak Müzesi",
      description:
        "Şair ve yazar Sunay Akın tarafından 2005 yılında restore edilmiş bir Göztepe köşkünde kurulan müze, kimileri neredeyse 200 yıllık olan Türkiye ve dünyadan yaklaşık 4.000 oyuncak ve minyatürü barındırıyor. Şehrin gösterişli mekanlarına Kadıköy yakasından sessiz bir alternatif.",
      metaTitle: "İstanbul Oyuncak Müzesi, Göztepe — Kadıköy",
      metaDescription: "Sunay Akın tarafından 2005'te kurulan İstanbul Oyuncak Müzesi, Göztepe'de ~4.000 oyuncak barındırıyor.",
      keywords: ["İstanbul Oyuncak Müzesi", "Göztepe müze", "Kadıköy müze"],
    },
  },
  {
    addressText: "Çatma Mescit Mah., Refik Saydam Cd., Tepebaşı, Beyoğlu",
    districtSlug: "beyoglu",
    sourceUrl: "https://www.weloveist.com/listing/caricature-cartoon-humour-arts-museum",
    tags: ["hidden-gem", "indoor"],
    en: {
      name: "Caricature and Humour Arts Museum",
      description:
        "Housed in a former Greek Orthodox school in Tepebaşı, this museum traces Turkish cartoon and satire history back to the 1870s through its permanent collection — the only institution in the city dedicated entirely to caricature. A niche pick even by hidden-gem standards.",
      metaTitle: "Caricature and Humour Arts Museum, Tepebaşı",
      metaDescription: "Istanbul's only museum dedicated to caricature, tracing Turkish cartoon history back to the 1870s.",
      keywords: ["Caricature Museum Istanbul", "Tepebasi museum", "Turkish cartoon history"],
    },
    tr: {
      name: "Karikatür ve Mizah Sanatları Müzesi",
      description:
        "Tepebaşı'nda eski bir Rum Ortodoks okulunda yer alan müze, kalıcı koleksiyonuyla Türk karikatür ve mizah tarihini 1870'lere kadar götürüyor — şehirde tamamen karikatüre adanmış tek kurum. Gizli mekan standartlarına göre bile niş bir seçim.",
      metaTitle: "Karikatür ve Mizah Sanatları Müzesi, Tepebaşı",
      metaDescription: "İstanbul'un tamamen karikatüre adanmış tek müzesi, Türk karikatür tarihini 1870'lere kadar götürüyor.",
      keywords: ["Karikatür Müzesi İstanbul", "Tepebaşı müze", "Türk karikatür tarihi"],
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
    address: {
      "@type": "PostalAddress",
      streetAddress: museum.addressText,
      addressCountry: "TR",
    },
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

    await prisma.aiLog.create({
      data: {
        entityType: "place",
        entityId: place.id,
        agentName: "manual-curation",
        status: "ok",
        confidenceScore: 0.95,
        outputSnapshot: {
          note: "Manually curated by Claude in chat, verified via live web search — see packages/ai-agents/scripts/manual-publish-museums.ts header.",
        },
      },
    });

    await prisma.reviewQueueItem.create({
      data: {
        entityType: "place",
        entityId: place.id,
        reason: "manually curated new museums section, pending owner review before publish",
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
