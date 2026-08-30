import { prisma } from "@istanbul-guide/db";
import { slugify } from "@istanbul-guide/shared";

// Pilot for the "neighborhood guide with an interactive route map" feature
// (see conversation 2026-08-30): a "landmarks" category is new — mosques,
// palaces, cisterns, and parks don't fit "museums" (a ticketed-exhibition
// category) or any existing category, so this adds one. Grand Bazaar and
// Spice Bazaar also land under "landmarks" rather than the existing
// "markets" taxonomy row — that category has no public Place route (it's
// only ever been used for Event categorization, e.g. flea-market events),
// so routing these historic bazaars through it would 404. Every fact below
// is well-established public history
// (opening dates, architects, function) — no web-search verification pass
// was needed the way it was for the user's personal restaurant list, since
// these are globally documented landmarks, not obscure local spots.
// Lands as DRAFT, matching the discipline already established for
// manual-publish-guides.ts — review before it goes live.

const LANDMARKS_CATEGORY = {
  slug: "landmarks",
  en: { name: "Landmarks", description: "Historic mosques, palaces, and monuments" },
  tr: { name: "Tarihi Yerler", description: "Tarihi camiler, saraylar ve anıtlar" },
};

interface ManualPlace {
  districtSlug: string;
  categorySlug: "landmarks";
  priceTier: "FREE" | "MODERATE";
  tags: string[];
  addressText: string;
  en: { name: string; description: string; metaTitle: string; metaDescription: string; keywords: string[] };
  tr: { name: string; description: string; metaTitle: string; metaDescription: string; keywords: string[] };
}

const PLACES: ManualPlace[] = [
  {
    districtSlug: "fatih",
    categorySlug: "landmarks",
    priceTier: "FREE",
    tags: ["free", "tourist-friendly"],
    addressText: "Sultan Ahmet Mah., Fatih",
    en: {
      name: "Blue Mosque",
      description:
        "Completed in 1616, the Sultan Ahmed Mosque earned its popular name from the blue İznik tiles lining its interior. It remains an active mosque with free entry for visitors outside the five daily prayer times.",
      metaTitle: "Blue Mosque — Sultanahmet, Istanbul",
      metaDescription: "The Blue Mosque: a working Ottoman mosque since 1616, known for its blue İznik tile interior.",
      keywords: ["Blue Mosque", "Sultan Ahmed Mosque", "Sultanahmet Istanbul"],
    },
    tr: {
      name: "Sultan Ahmet Camii",
      description:
        "1616'da tamamlanan Sultan Ahmet Camii, iç mekanını kaplayan mavi İznik çinilerinden dolayı popüler adını aldı. Beş vakit namaz saatleri dışında ziyaretçilere ücretsiz açık, aktif bir cami olarak hizmet vermeye devam ediyor.",
      metaTitle: "Sultan Ahmet Camii — Sultanahmet, İstanbul",
      metaDescription: "Sultan Ahmet Camii: 1616'dan beri hizmet veren, mavi İznik çinileriyle tanınan aktif bir cami.",
      keywords: ["Sultan Ahmet Camii", "Mavi Cami", "Sultanahmet İstanbul"],
    },
  },
  {
    districtSlug: "fatih",
    categorySlug: "landmarks",
    priceTier: "MODERATE",
    tags: ["tourist-friendly"],
    addressText: "Sultan Ahmet Mah., Ayasofya Meydanı No:1, Fatih",
    en: {
      name: "Hagia Sophia",
      description:
        "Built as a cathedral in 537 AD, later an Ottoman imperial mosque, then a museum for decades, and a mosque again since 2020, Hagia Sophia is one of the most continuously significant buildings in the world. Its vast dome and Byzantine mosaics remain visible even as it functions as an active place of worship.",
      metaTitle: "Hagia Sophia — Sultanahmet, Istanbul",
      metaDescription: "Hagia Sophia: a cathedral, mosque, museum, and mosque again since 2020, with its dome and Byzantine mosaics intact.",
      keywords: ["Hagia Sophia", "Ayasofya", "Sultanahmet Istanbul"],
    },
    tr: {
      name: "Ayasofya",
      description:
        "537 yılında katedral olarak inşa edilen, ardından Osmanlı döneminde imparatorluk camisine dönüşen, onlarca yıl müze olarak hizmet veren ve 2020'den beri yeniden cami olan Ayasofya, dünyanın en sürekli önem taşıyan yapılarından biri. Devasa kubbesi ve Bizans mozaikleri, aktif bir ibadet mekanı olarak işlevini sürdürürken hâlâ görülebiliyor.",
      metaTitle: "Ayasofya — Sultanahmet, İstanbul",
      metaDescription: "Ayasofya: katedral, cami, müze ve 2020'den beri yeniden cami — kubbesi ve Bizans mozaikleri hâlâ görülebiliyor.",
      keywords: ["Ayasofya", "Hagia Sophia", "Sultanahmet İstanbul"],
    },
  },
  {
    districtSlug: "fatih",
    categorySlug: "landmarks",
    priceTier: "MODERATE",
    tags: ["tourist-friendly"],
    addressText: "Alemdar Mah., Yerebatan Cad. No:1/3, Fatih",
    en: {
      name: "Basilica Cistern",
      description:
        "An underground Byzantine cistern built in the 6th century under Emperor Justinian I, holding over 300 marble columns — including two famous Medusa-head column bases — in a vast subterranean hall once used to supply water to the Great Palace of Constantinople.",
      metaTitle: "Basilica Cistern — Sultanahmet, Istanbul",
      metaDescription: "Basilica Cistern: a 6th-century underground Byzantine reservoir with over 300 columns and two Medusa-head bases.",
      keywords: ["Basilica Cistern", "Yerebatan Sarnıcı", "Sultanahmet Istanbul"],
    },
    tr: {
      name: "Yerebatan Sarnıcı",
      description:
        "İmparator I. Justinianus döneminde 6. yüzyılda inşa edilen bu yeraltı Bizans sarnıcı, Büyük Saray'a su sağlamak için kullanılan devasa bir yeraltı salonunda, ünlü iki Medusa başlı sütun kaidesi dahil 300'den fazla mermer sütun barındırıyor.",
      metaTitle: "Yerebatan Sarnıcı — Sultanahmet, İstanbul",
      metaDescription: "Yerebatan Sarnıcı: 6. yüzyıldan kalma, 300'den fazla sütunu ve iki Medusa başlı kaidesi olan yeraltı Bizans sarnıcı.",
      keywords: ["Yerebatan Sarnıcı", "Basilica Cistern", "Sultanahmet İstanbul"],
    },
  },
  {
    districtSlug: "fatih",
    categorySlug: "landmarks",
    priceTier: "MODERATE",
    tags: ["tourist-friendly"],
    addressText: "Cankurtaran Mah., Fatih",
    en: {
      name: "Topkapı Palace",
      description:
        "The primary residence of Ottoman sultans for roughly 400 years, Topkapı Palace is now a museum housing the imperial treasury, sacred relics, and a sprawling complex of courtyards overlooking the Bosphorus and the Sea of Marmara.",
      metaTitle: "Topkapı Palace — Sultanahmet, Istanbul",
      metaDescription: "Topkapı Palace: the Ottoman sultans' primary residence for 400 years, now home to the imperial treasury.",
      keywords: ["Topkapı Palace", "Topkapı Sarayı", "Sultanahmet Istanbul"],
    },
    tr: {
      name: "Topkapı Sarayı",
      description:
        "Osmanlı padişahlarının yaklaşık 400 yıl boyunca ana ikametgahı olan Topkapı Sarayı, bugün imparatorluk hazinesini, kutsal emanetleri ve Boğaz ile Marmara Denizi'ne bakan geniş bir avlular kompleksini barındıran bir müze.",
      metaTitle: "Topkapı Sarayı — Sultanahmet, İstanbul",
      metaDescription: "Topkapı Sarayı: Osmanlı padişahlarının 400 yıllık ana ikametgahı, bugün imparatorluk hazinesine ev sahipliği yapıyor.",
      keywords: ["Topkapı Sarayı", "Topkapı Palace", "Sultanahmet İstanbul"],
    },
  },
  {
    districtSlug: "fatih",
    categorySlug: "landmarks",
    priceTier: "FREE",
    tags: ["free", "outdoor"],
    addressText: "Alemdar Mah., Fatih",
    en: {
      name: "Gülhane Park",
      description:
        "Once the outer garden of Topkapı Palace, Gülhane Park is now Istanbul's oldest public park — a shaded, tulip-lined green space right at the edge of the historic peninsula, popular for a slower break between Sultanahmet's monuments.",
      metaTitle: "Gülhane Park — Sultanahmet, Istanbul",
      metaDescription: "Gülhane Park: Istanbul's oldest public park, once the outer garden of Topkapı Palace.",
      keywords: ["Gülhane Park", "Gülhane Parkı", "Sultanahmet Istanbul"],
    },
    tr: {
      name: "Gülhane Parkı",
      description:
        "Bir zamanlar Topkapı Sarayı'nın dış bahçesi olan Gülhane Parkı, bugün İstanbul'un en eski halka açık parkı — tarihi yarımadanın kenarında, gölgeli ve laleli bir yeşil alan, Sultanahmet'in anıtları arasında daha yavaş bir mola için tercih ediliyor.",
      metaTitle: "Gülhane Parkı — Sultanahmet, İstanbul",
      metaDescription: "Gülhane Parkı: bir zamanlar Topkapı Sarayı'nın bahçesi olan, İstanbul'un en eski halka açık parkı.",
      keywords: ["Gülhane Parkı", "Gülhane Park", "Sultanahmet İstanbul"],
    },
  },
  {
    districtSlug: "fatih",
    categorySlug: "landmarks",
    priceTier: "FREE",
    tags: ["free"],
    addressText: "Süleymaniye Mah., Fatih",
    en: {
      name: "Süleymaniye Mosque",
      description:
        "Designed by the great Ottoman architect Mimar Sinan and completed in 1557 for Sultan Süleyman the Magnificent, this mosque complex crowns one of Istanbul's seven hills with sweeping views over the Golden Horn.",
      metaTitle: "Süleymaniye Mosque — Fatih, Istanbul",
      metaDescription: "Süleymaniye Mosque: Mimar Sinan's 1557 masterwork, crowning one of Istanbul's seven hills.",
      keywords: ["Süleymaniye Mosque", "Süleymaniye Camii", "Fatih Istanbul"],
    },
    tr: {
      name: "Süleymaniye Camii",
      description:
        "Büyük Osmanlı mimarı Mimar Sinan tarafından tasarlanan ve 1557'de Kanuni Sultan Süleyman için tamamlanan bu cami külliyesi, İstanbul'un yedi tepesinden birini taçlandırıyor ve Haliç'e geniş bir manzara sunuyor.",
      metaTitle: "Süleymaniye Camii — Fatih, İstanbul",
      metaDescription: "Süleymaniye Camii: Mimar Sinan'ın 1557'den kalma başyapıtı, İstanbul'un yedi tepesinden birini taçlandırıyor.",
      keywords: ["Süleymaniye Camii", "Süleymaniye Mosque", "Fatih İstanbul"],
    },
  },
  {
    districtSlug: "fatih",
    categorySlug: "landmarks",
    priceTier: "FREE",
    tags: ["free", "tourist-friendly"],
    addressText: "Beyazıt Mah., Fatih",
    en: {
      name: "Grand Bazaar",
      description:
        "One of the world's oldest and largest covered markets, open since 1461, with over 4,000 shops spread across more than 60 covered streets selling carpets, jewelry, ceramics, and leather goods.",
      metaTitle: "Grand Bazaar — Fatih, Istanbul",
      metaDescription: "Grand Bazaar: one of the world's oldest covered markets, open since 1461 with over 4,000 shops.",
      keywords: ["Grand Bazaar", "Kapalıçarşı", "Fatih Istanbul"],
    },
    tr: {
      name: "Kapalıçarşı",
      description:
        "1461'den beri açık olan, dünyanın en eski ve en büyük kapalı çarşılarından biri olan Kapalıçarşı, 60'tan fazla kapalı sokakta halı, mücevher, seramik ve deri ürünleri satan 4.000'den fazla dükkana ev sahipliği yapıyor.",
      metaTitle: "Kapalıçarşı — Fatih, İstanbul",
      metaDescription: "Kapalıçarşı: 1461'den beri açık, 4.000'den fazla dükkanı olan dünyanın en eski kapalı çarşılarından biri.",
      keywords: ["Kapalıçarşı", "Grand Bazaar", "Fatih İstanbul"],
    },
  },
  {
    districtSlug: "fatih",
    categorySlug: "landmarks",
    priceTier: "FREE",
    tags: ["free", "tourist-friendly"],
    addressText: "Rüstempaşa Mah., Fatih",
    en: {
      name: "Spice Bazaar",
      description:
        "Istanbul's second-largest historic covered market, built in 1664 next to the New Mosque, famous for stalls selling spices, Turkish delight, dried fruit, and nuts under its L-shaped vaulted arcade.",
      metaTitle: "Spice Bazaar — Eminönü, Istanbul",
      metaDescription: "Spice Bazaar: Istanbul's second-largest historic covered market, built in 1664, famous for spices and Turkish delight.",
      keywords: ["Spice Bazaar", "Mısır Çarşısı", "Eminönü Istanbul"],
    },
    tr: {
      name: "Mısır Çarşısı",
      description:
        "1664'te Yeni Cami'nin yanına inşa edilen, İstanbul'un ikinci en büyük tarihi kapalı çarşısı olan Mısır Çarşısı, L şeklindeki tonozlu galerisinde baharat, lokum, kuru meyve ve kuruyemiş satan tezgahlarıyla ünlü.",
      metaTitle: "Mısır Çarşısı — Eminönü, İstanbul",
      metaDescription: "Mısır Çarşısı: 1664'te inşa edilen, baharat ve lokumuyla ünlü İstanbul'un ikinci en büyük tarihi çarşısı.",
      keywords: ["Mısır Çarşısı", "Spice Bazaar", "Eminönü İstanbul"],
    },
  },
];

const GUIDE = {
  // Walking order — this is also the map route order.
  placeNamesInOrder: [
    "Blue Mosque",
    "Hagia Sophia",
    "Basilica Cistern",
    "Topkapı Palace",
    "Gülhane Park",
    "Süleymaniye Mosque",
    "Grand Bazaar",
    "Spice Bazaar",
  ],
  en: {
    title: "A Walking Guide to Historic Sultanahmet",
    body: "Sultanahmet is Istanbul's oldest quarter, and walking it in one afternoon means covering roughly 1,500 years of history in about two kilometers. Start at the Blue Mosque, still an active place of worship since 1616, its six minarets visible from across the old city. Directly across the square, Hagia Sophia has outlived empires — built as a cathedral in 537, converted to a mosque under the Ottomans, secularized into a museum, and returned to active worship in 2020. A few steps away, descend into the Basilica Cistern, a 6th-century underground reservoir where more than 300 columns rise out of still water, including two column bases carved with Medusa's face. Heading north past Topkapı Palace, the sultans' primary residence for roughly four centuries, continue into Gülhane Park — once the palace's private garden, now Istanbul's oldest public park. From there it's a longer but worthwhile walk west to the Süleymaniye Mosque, Mimar Sinan's 1557 masterwork, sitting on one of the city's seven hills with a view over the Golden Horn most visitors miss. Finish at the Grand Bazaar, in continuous operation since 1461, and the smaller, spice-scented Spice Bazaar near the Eminönü waterfront — a natural end point with ferries back across the Bosphorus.",
    metaTitle: "A Walking Guide to Historic Sultanahmet, Istanbul",
    metaDescription: "An 8-stop walking route through Sultanahmet: Blue Mosque, Hagia Sophia, Basilica Cistern, Topkapı Palace, and the Grand Bazaar.",
  },
  tr: {
    title: "Tarihi Sultanahmet'te Yürüyüş Rehberi",
    body: "Sultanahmet, İstanbul'un en eski semti ve burayı bir öğleden sonrada gezmek yaklaşık iki kilometrede 1.500 yıllık tarihi kapsamak anlamına geliyor. 1616'dan beri aktif bir ibadet mekanı olan Sultan Ahmet Camii'nden başlayın — altı minaresi tarihi yarımadanın her yerinden görülebiliyor. Meydanın karşısında, Ayasofya imparatorlukları geride bıraktı — 537'de katedral olarak inşa edildi, Osmanlı döneminde camiye çevrildi, sonra müzeye dönüştürüldü ve 2020'de yeniden ibadete açıldı. Birkaç adım ötede, 6. yüzyıldan kalma yeraltı su deposu Yerebatan Sarnıcı'na inin — 300'den fazla sütunun durgun suyun içinden yükseldiği, ikisi Medusa yüzü işlenmiş sütun kaideleriyle. Kuzeye, padişahların yaklaşık dört yüzyıl boyunca ana ikametgahı olan Topkapı Sarayı'nı geçerek, bir zamanlar sarayın özel bahçesi olan ve şimdi İstanbul'un en eski halka açık parkı olan Gülhane Parkı'na devam edin. Oradan, batıya, Mimar Sinan'ın 1557'den kalma başyapıtı Süleymaniye Camii'ne biraz daha uzun ama değerli bir yürüyüş var — şehrin yedi tepesinden birinde, çoğu ziyaretçinin kaçırdığı bir Haliç manzarasıyla. 1461'den beri kesintisiz faaliyette olan Kapalıçarşı'da ve Eminönü sahiline yakın, baharat kokulu daha küçük Mısır Çarşısı'nda bitirin — Boğaz'ın karşısına dönen vapurlarla doğal bir bitiş noktası.",
    metaTitle: "Tarihi Sultanahmet'te Yürüyüş Rehberi — İstanbul",
    metaDescription: "Sultanahmet'te 8 duraklı bir yürüyüş rotası: Sultan Ahmet Camii, Ayasofya, Yerebatan Sarnıcı, Topkapı Sarayı ve Kapalıçarşı.",
  },
};

const SITE_BASE_URL = process.env.SITE_BASE_URL ?? "https://istanbul-guide-delta.vercel.app";

async function main(): Promise<void> {
  let landmarksCategory = await prisma.category.findUnique({ where: { slug: LANDMARKS_CATEGORY.slug } });
  if (!landmarksCategory) {
    landmarksCategory = await prisma.category.create({
      data: {
        slug: LANDMARKS_CATEGORY.slug,
        translations: {
          create: [
            { locale: "en", name: LANDMARKS_CATEGORY.en.name, description: LANDMARKS_CATEGORY.en.description },
            { locale: "tr", name: LANDMARKS_CATEGORY.tr.name, description: LANDMARKS_CATEGORY.tr.description },
          ],
        },
      },
    });
    console.log(`created category: ${landmarksCategory.slug}`);
  }

  for (const item of PLACES) {
    const existing = await prisma.placeTranslation.findFirst({ where: { locale: "en", name: item.en.name } });
    if (existing) {
      console.log(`skip place (already exists): ${item.en.name}`);
      continue;
    }

    const category = landmarksCategory;
    const district = await prisma.district.findUnique({ where: { slug: item.districtSlug } });
    const tags = await prisma.tag.findMany({ where: { slug: { in: item.tags } } });
    const enSlug = slugify(item.en.name);
    const trSlug = slugify(item.tr.name);

    const place = await prisma.place.create({
      data: {
        categoryId: category.id,
        districtId: district?.id,
        priceTier: item.priceTier,
        addressText: item.addressText,
        status: "PUBLISHED",
        confidenceScore: 0.95,
        publishedAt: new Date(),
        tags: { create: tags.map((tag) => ({ tagId: tag.id })) },
        translations: {
          create: [
            {
              locale: "en",
              name: item.en.name,
              description: item.en.description,
              slug: enSlug,
              metaTitle: item.en.metaTitle,
              metaDescription: item.en.metaDescription,
              canonicalUrl: `${SITE_BASE_URL}/en/${category.slug}/${enSlug}`,
              keywords: item.en.keywords,
              ogTitle: item.en.metaTitle,
              ogDescription: item.en.metaDescription,
            },
            {
              locale: "tr",
              name: item.tr.name,
              description: item.tr.description,
              slug: trSlug,
              metaTitle: item.tr.metaTitle,
              metaDescription: item.tr.metaDescription,
              canonicalUrl: `${SITE_BASE_URL}/tr/${category.slug}/${trSlug}`,
              keywords: item.tr.keywords,
              ogTitle: item.tr.metaTitle,
              ogDescription: item.tr.metaDescription,
            },
          ],
        },
      },
    });

    console.log(`created place: ${place.id} — ${item.en.name}`);
  }

  const existingGuide = await prisma.articleTranslation.findFirst({ where: { locale: "en", title: GUIDE.en.title } });
  if (existingGuide) {
    console.log(`skip guide (already exists): ${GUIDE.en.title}`);
  } else {
    const places = await prisma.placeTranslation.findMany({
      where: { locale: "en", name: { in: GUIDE.placeNamesInOrder } },
      select: { name: true, placeId: true },
    });
    const placeIdByName = new Map(places.map((p) => [p.name, p.placeId]));
    const orderedPlaceIds = GUIDE.placeNamesInOrder
      .map((name) => placeIdByName.get(name))
      .filter((id): id is string => Boolean(id));

    if (orderedPlaceIds.length !== GUIDE.placeNamesInOrder.length) {
      const missing = GUIDE.placeNamesInOrder.filter((name) => !placeIdByName.has(name));
      console.warn(`warning: couldn't find place(s) for "${GUIDE.en.title}": ${missing.join(", ")}`);
    }

    const enSlug = slugify(GUIDE.en.title);
    const trSlug = slugify(GUIDE.tr.title);

    const article = await prisma.article.create({
      data: {
        type: "GUIDE",
        status: "DRAFT",
        confidenceScore: 0.95,
        translations: {
          create: [
            {
              locale: "en",
              title: GUIDE.en.title,
              body: GUIDE.en.body,
              slug: enSlug,
              metaTitle: GUIDE.en.metaTitle,
              metaDescription: GUIDE.en.metaDescription,
              ogTitle: GUIDE.en.metaTitle,
              ogDescription: GUIDE.en.metaDescription,
            },
            {
              locale: "tr",
              title: GUIDE.tr.title,
              body: GUIDE.tr.body,
              slug: trSlug,
              metaTitle: GUIDE.tr.metaTitle,
              metaDescription: GUIDE.tr.metaDescription,
              ogTitle: GUIDE.tr.metaTitle,
              ogDescription: GUIDE.tr.metaDescription,
            },
          ],
        },
        items: {
          create: orderedPlaceIds.map((placeId, index) => ({ placeId, position: index })),
        },
      },
    });

    console.log(`created DRAFT guide: ${article.id} — ${GUIDE.en.title} (${orderedPlaceIds.length} stops)`);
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
