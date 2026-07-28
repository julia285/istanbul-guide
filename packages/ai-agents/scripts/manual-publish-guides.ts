import { prisma } from "@istanbul-guide/db";
import { slugify } from "@istanbul-guide/shared";

// Launches the "guides" section (Article.type GUIDE was already defined
// in the schema, just never used) with two real neighborhood guides —
// Beyoğlu and Kadıköy, the two districts with the most published real
// content (10 and 4 places respectively) to actually reference. Every
// place named below is an already-published, independently-sourced Place
// in this DB; the body text is original editorial framing around them
// plus well-established, widely-documented facts about each district's
// character (geography, historical identity) — not specific claims about
// individual venues beyond what's already stored for them.
//
// Lands as DRAFT, not PUBLISHED — same "ask before it's live" discipline
// as the review-queue batches, just via the plain DRAFT/PUBLISHED toggle
// since Article isn't wired into the review queue.

interface ManualGuide {
  placeNamesInOrder: string[];
  en: { title: string; body: string; metaTitle: string; metaDescription: string };
  tr: { title: string; body: string; metaTitle: string; metaDescription: string };
}

const GUIDES: ManualGuide[] = [
  {
    placeNamesInOrder: [
      "Kronotrop",
      "Federal Coffee Company",
      "Karaköy Lokantası",
      "Zübeyir Ocakbaşı",
      "Mikla",
      "Neolokal",
      "TURK Fatih Tutak",
      "Museum of Innocence",
      "Caricature and Humour Arts Museum",
      "Rahmi M. Koç Museum",
    ],
    en: {
      title: "A Neighborhood Guide to Beyoğlu",
      body: "Beyoğlu is Istanbul's tangle of steep hills between the Bosphorus and the Golden Horn — the 19th-century European quarter that grew up around İstiklal Street, still the closest thing the city has to a single walkable spine connecting nightlife, art, and food. Karaköy and Galata, at its southern edge, went from shipping-district grit to the city's most concentrated stretch of serious kitchens and specialty coffee within about a decade; Kronotrop and Federal Coffee Company are two of the roasters that made that shift real rather than just aesthetic. A few steps up the hill, Karaköy Lokantası and Zübeyir Ocakbaşı hold down the meyhane-and-ocakbaşı tradition that predates the coffee boom entirely. Further up, past Taksim, the tasting-menu end of the neighborhood — Mikla, Neolokal, TURK Fatih Tutak — looks out over the same rooftops from a very different price point. And tucked into Çukurcuma, one of Beyoğlu's quieter antique-shop streets, the Museum of Innocence turns a Nobel Prize-winning novel into an actual house full of objects — a short walk from the Caricature and Humour Arts Museum's century-and-a-half of Turkish cartoon history, and a short taxi from the Rahmi M. Koç Museum's Golden Horn-side hangar of ships, trains, and machines.",
      metaTitle: "A Neighborhood Guide to Beyoğlu, Istanbul",
      metaDescription: "What Beyoğlu is actually like: Karaköy's coffee scene, its meyhane tradition, tasting-menu restaurants, and three very different museums.",
    },
    tr: {
      title: "Beyoğlu Semt Rehberi",
      body: "Beyoğlu, Boğaz ile Haliç arasındaki dik yokuşlarıyla İstanbul'un dokusunu oluşturan mahalledir — hâlâ şehrin gece hayatını, sanatını ve yemek kültürünü tek bir yürünebilir omurgada birleştiren İstiklal Caddesi çevresinde büyüyen 19. yüzyıl Avrupa mahallesi. Güneyindeki Karaköy ve Galata, on yıl gibi kısa bir sürede liman işçiliğinin sertliğinden şehrin en yoğun ciddi mutfak ve özel kahve kümesine dönüştü; Kronotrop ve Federal Coffee Company bu dönüşümü sadece estetik değil gerçek kılan kavurmacılardan ikisi. Yokuşun birkaç adım yukarısında, Karaköy Lokantası ve Zübeyir Ocakbaşı, kahve patlamasından çok önce var olan meyhane ve ocakbaşı geleneğini sürdürüyor. Taksim'in ötesinde, mahallenin tadım menüsü ucu — Mikla, Neolokal, TURK Fatih Tutak — aynı çatılara çok farklı bir fiyat noktasından bakıyor. Beyoğlu'nun daha sakin antikacı sokaklarından Çukurcuma'da ise Masumiyet Müzesi, Nobel ödüllü bir romanı gerçek bir eve dönüştürüyor — Karikatür ve Mizah Sanatları Müzesi'nin bir buçuk asırlık Türk karikatür tarihine kısa bir yürüyüş, Rahmi M. Koç Müzesi'nin Haliç kıyısındaki gemi, tren ve makine dolu hangarına ise kısa bir taksi mesafesinde.",
      metaTitle: "Beyoğlu Semt Rehberi — İstanbul",
      metaDescription: "Beyoğlu gerçekte nasıl bir yer: Karaköy'ün kahve sahnesi, meyhane geleneği, tadım menülü restoranlar ve üç farklı müze.",
    },
  },
  {
    placeNamesInOrder: [
      "Walter's Coffee Roastery",
      "Çiya Sofrası",
      "Araf İstanbul",
      "Istanbul Toy Museum",
    ],
    en: {
      title: "A Neighborhood Guide to Kadıköy",
      body: "Kadıköy is the Asian side's answer to Beyoğlu's European-side energy — a ferry ride across the Bosphorus into a neighborhood that's kept its bohemian, slightly scruffy identity even as it's become one of the city's most talked-about food destinations. Çiya Sofrası put Kadıköy on the map for a certain kind of traveler: a restaurant built entirely around tracking down and cooking regional Anatolian dishes most of Turkey itself has forgotten. Araf İstanbul, its Michelin-recognized neighbor, works the same idea from a different angle — modern technique applied to the same regional pantry. Walter's Coffee Roastery, with its Breaking Bad-themed roasting room, is Kadıköy's most photographed cafe but also one of its most functional — an actual working roastery, not just a set piece. And in the quieter Göztepe end of the district, the Istanbul Toy Museum — a restored mansion packed with nearly 200 years of toys, founded by the poet Sunay Akın — has nothing to do with the food scene and everything to do with why people who live here rarely feel the need to cross back to the other side.",
      metaTitle: "A Neighborhood Guide to Kadıköy, Istanbul",
      metaDescription: "What Kadıköy is actually like: regional Anatolian cooking, a Breaking Bad-themed roastery, and a toy museum in a restored mansion.",
    },
    tr: {
      title: "Kadıköy Semt Rehberi",
      body: "Kadıköy, Beyoğlu'nun Avrupa yakası enerjisine Anadolu yakasından verilen cevap — Boğaz'ı vapurla geçip, şehrin en çok konuşulan yemek destinasyonlarından biri hâline gelirken bile bohem, biraz düzensiz kimliğini koruyan bir mahalle. Çiya Sofrası, Kadıköy'ü belirli bir gezgin türü için haritaya koydu: Türkiye'nin kendisinin bile çoğunlukla unuttuğu yöresel Anadolu yemeklerini bulup pişirmek üzerine kurulu bir restoran. Michelin tarafından tanınan komşusu Araf İstanbul ise aynı fikri farklı bir açıdan işliyor — aynı yöresel kilere modern teknik uyguluyor. Breaking Bad temalı kavurma odasıyla Walter's Coffee Roastery, Kadıköy'ün en çok fotoğraflanan kafesi ama aynı zamanda en işlevsel olanlarından biri — sadece bir dekor değil, gerçekten çalışan bir kavurma evi. Mahallenin daha sakin Göztepe ucunda ise, şair Sunay Akın tarafından kurulan, restore edilmiş bir köşkte neredeyse 200 yıllık oyuncakları barındıran İstanbul Oyuncak Müzesi, yemek sahnesiyle hiçbir ilgisi olmayan ama burada yaşayanların diğer yakaya geri dönme ihtiyacı hissetmemesinin tam olarak nedenini anlatan bir durak.",
      metaTitle: "Kadıköy Semt Rehberi — İstanbul",
      metaDescription: "Kadıköy gerçekte nasıl bir yer: yöresel Anadolu mutfağı, Breaking Bad temalı bir kavurma evi ve restore edilmiş bir köşkteki oyuncak müzesi.",
    },
  },
];

async function main(): Promise<void> {
  for (const guide of GUIDES) {
    const enSlug = slugify(guide.en.title);
    const trSlug = slugify(guide.tr.title);

    const existing = await prisma.articleTranslation.findFirst({ where: { locale: "en", title: guide.en.title } });
    if (existing) {
      console.log(`skip (already exists): ${guide.en.title}`);
      continue;
    }

    const places = await prisma.placeTranslation.findMany({
      where: { locale: "en", name: { in: guide.placeNamesInOrder } },
      select: { name: true, placeId: true },
    });
    const placeIdByName = new Map(places.map((p) => [p.name, p.placeId]));
    const orderedPlaceIds = guide.placeNamesInOrder
      .map((name) => placeIdByName.get(name))
      .filter((id): id is string => Boolean(id));

    if (orderedPlaceIds.length !== guide.placeNamesInOrder.length) {
      const missing = guide.placeNamesInOrder.filter((name) => !placeIdByName.has(name));
      console.warn(`warning: couldn't find place(s) for "${guide.en.title}": ${missing.join(", ")}`);
    }

    const article = await prisma.article.create({
      data: {
        type: "GUIDE",
        status: "DRAFT",
        confidenceScore: 0.95,
        translations: {
          create: [
            {
              locale: "en",
              title: guide.en.title,
              body: guide.en.body,
              slug: enSlug,
              metaTitle: guide.en.metaTitle,
              metaDescription: guide.en.metaDescription,
              ogTitle: guide.en.metaTitle,
              ogDescription: guide.en.metaDescription,
            },
            {
              locale: "tr",
              title: guide.tr.title,
              body: guide.tr.body,
              slug: trSlug,
              metaTitle: guide.tr.metaTitle,
              metaDescription: guide.tr.metaDescription,
              ogTitle: guide.tr.metaTitle,
              ogDescription: guide.tr.metaDescription,
            },
          ],
        },
        items: {
          create: orderedPlaceIds.map((placeId, index) => ({ placeId, position: index })),
        },
      },
    });

    console.log(`created DRAFT: ${article.id} — ${guide.en.title} (${orderedPlaceIds.length} places)`);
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
