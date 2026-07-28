import { prisma } from "@istanbul-guide/db";
import { slugify } from "@istanbul-guide/shared";

// Launches the "guides" section (Article.type GUIDE was already defined
// in the schema, just never used) with two real neighborhood guides —
// Beyoğlu and Kadıköy, the two districts with the most published real
// content to actually reference.
//
// Revised after feedback that the first version was too food/cafe-heavy
// and didn't read like a real neighborhood guide. This version weaves in
// genuine cultural/historical landmarks: some as actual clickable stops
// (Pera Museum, Galata Mevlevi Museum, Barış Manço Museum — added in
// manual-publish-museums-batch2.ts specifically for this), others as
// narrative-only mentions (İstiklal Avenue, Galata Tower, Çiçek Pasajı,
// Nevizade Street, Pera Palace Hotel, Moda, Güneşlibahçe Sokak fish
// market) since they're streets/areas/hotels rather than something that
// fits the Place model's categories — still real, independently
// documented facts (see the Beyoğlu culture-route and museum-pass
// research this batch was built from), not invented detail.
//
// Every place named is an already-published, independently-sourced Place
// in this DB; the body text is original editorial framing around them.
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
      "Pera Museum",
      "Galata Mevlevi Museum",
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
      body: "Beyoğlu is Istanbul's tangle of steep hills between the Bosphorus and the Golden Horn — the 19th-century European quarter built around İstiklal Avenue, the pedestrian mile that still runs from Taksim Square down to Tünel and ties the neighborhood's nightlife, art, and food together on one walkable spine. The Genoese-built Galata Tower, standing since 1348, marks roughly the midpoint of that walk and remains the neighborhood's clearest orientation point. Just off İstiklal, the 19th-century glass-roofed arcade Çiçek Pasajı and the meyhane-lined Nevizade Street behind it are where Beyoğlu's tavern culture concentrates most densely — a tradition Karaköy Lokantası and Zübeyir Ocakbaşı carry on a few streets over, well before the neighborhood had any of its current reputation for third-wave coffee. That coffee scene is real, not just branding: Kronotrop and Federal Coffee Company are two of the Karaköy-based roasters who built it. For culture rather than food, the Pera Museum on Meşrutiyet Avenue holds Istanbul's best-known Orientalist painting collection, and a few minutes further up Galip Dede Street, the Galata Mevlevi Museum — a working Sufi lodge founded in 1491 — still hosts Sema ceremonies in its original hall. History runs even further into hospitality at the Pera Palace Hotel, built in 1895 for Orient Express passengers and once host to Agatha Christie. On the fine-dining end, past Taksim, Mikla, Neolokal, and TURK Fatih Tutak look out over the same rooftops from a very different price point. And tucked into Çukurcuma, one of Beyoğlu's quieter antique-shop streets, the Museum of Innocence turns a Nobel Prize-winning novel into an actual house full of objects — a short walk from the Caricature and Humour Arts Museum's century-and-a-half of Turkish cartoon history, and a short taxi from the Rahmi M. Koç Museum's Golden Horn-side hangar of ships, trains, and machines.",
      metaTitle: "A Neighborhood Guide to Beyoğlu, Istanbul",
      metaDescription: "Beyoğlu beyond the food scene: İstiklal Avenue, Galata Tower, a 1491 Sufi lodge, the Pera Palace, and where the neighborhood actually eats.",
    },
    tr: {
      title: "Beyoğlu Semt Rehberi",
      body: "Beyoğlu, Boğaz ile Haliç arasındaki dik yokuşlarıyla İstanbul'un dokusunu oluşturan mahalledir — hâlâ Taksim Meydanı'ndan Tünel'e kadar uzanan, mahallenin gece hayatını, sanatını ve yemek kültürünü tek bir yürünebilir omurgada birleştiren yaya caddesi İstiklal Caddesi çevresinde kurulmuş 19. yüzyıl Avrupa mahallesi. 1348'den beri ayakta duran Cenevizliler yapımı Galata Kulesi, bu yürüyüşün kabaca orta noktasını işaretliyor ve mahallenin en net yön bulma noktası olmayı sürdürüyor. İstiklal'in hemen kenarında, 19. yüzyıldan kalma cam çatılı Çiçek Pasajı ve arkasındaki meyhanelerle dolu Nevizade Sokağı, Beyoğlu'nun meyhane kültürünün en yoğunlaştığı yerler — bu geleneği birkaç sokak öteden Karaköy Lokantası ve Zübeyir Ocakbaşı, mahallenin bugünkü üçüncü nesil kahve ününden çok önce sürdürüyordu. Bu kahve sahnesi sadece bir marka hikayesi değil, gerçek: Kronotrop ve Federal Coffee Company, Karaköy merkezli, bu sahneyi kuran kavurmacılardan ikisi. Yemekten çok kültür için, Meşrutiyet Caddesi'ndeki Pera Müzesi İstanbul'un en bilinen Oryantalist resim koleksiyonunu barındırıyor, Galip Dede Caddesi'nde birkaç dakika ötede ise 1491'de kurulmuş çalışan bir Sufi tekkesi olan Galata Mevlevihanesi Müzesi hâlâ özgün semahanesinde Sema törenleri düzenliyor. Tarih, Orient Express yolcuları için 1895'te inşa edilen ve bir zamanlar Agatha Christie'ye ev sahipliği yapan Pera Palace Hotel'de konukseverliğe kadar uzanıyor. Fine-dining ucunda, Taksim'in ötesinde, Mikla, Neolokal ve TURK Fatih Tutak aynı çatılara çok farklı bir fiyat noktasından bakıyor. Beyoğlu'nun daha sakin antikacı sokaklarından Çukurcuma'da ise Masumiyet Müzesi, Nobel ödüllü bir romanı gerçek bir eve dönüştürüyor — Karikatür ve Mizah Sanatları Müzesi'nin bir buçuk asırlık Türk karikatür tarihine kısa bir yürüyüş, Rahmi M. Koç Müzesi'nin Haliç kıyısındaki gemi, tren ve makine dolu hangarına ise kısa bir taksi mesafesinde.",
      metaTitle: "Beyoğlu Semt Rehberi — İstanbul",
      metaDescription: "Yemek sahnesinin ötesinde Beyoğlu: İstiklal Caddesi, Galata Kulesi, 1491'den bir tekke, Pera Palace ve mahallenin gerçekten yediği yerler.",
    },
  },
  {
    placeNamesInOrder: [
      "Barış Manço Museum",
      "Çiya Sofrası",
      "Araf İstanbul",
      "Walter's Coffee Roastery",
      "Istanbul Toy Museum",
    ],
    en: {
      title: "A Neighborhood Guide to Kadıköy",
      body: "Kadıköy is the Asian side's answer to Beyoğlu's European-side energy — a short ferry ride across the Bosphorus into a neighborhood that's kept its bohemian, slightly scruffy identity even as it's become one of the city's most talked-about food destinations. The ferry landing itself sets the tone: Kadıköy is still very much a boat-commute neighborhood, and the fish market streets around Güneşlibahçe Sokak, just up from the pier, are where that maritime identity shows up most directly — mezze bars and fishmongers packed together for a few blocks. A few minutes south along the water, the seaside promenade of Moda is where the neighborhood slows down, with parks and tea gardens facing the Sea of Marmara. Just inland from the ferry terminal, rock musician and TV personality Barış Manço's house has been preserved exactly as he left it and opened as a museum by Kadıköy Municipality — instruments, stage costumes, and awards still in place. Food-wise, Çiya Sofrası put Kadıköy on the map for a certain kind of traveler: a restaurant built entirely around tracking down and cooking regional Anatolian dishes most of Turkey itself has forgotten. Araf İstanbul, its Michelin-recognized neighbor, works the same idea from a different angle — modern technique applied to the same regional pantry. Walter's Coffee Roastery, with its Breaking Bad-themed roasting room, is Kadıköy's most photographed cafe but also one of its most functional — an actual working roastery, not just a set piece. And in the quieter Göztepe end of the district, the Istanbul Toy Museum — a restored mansion packed with nearly 200 years of toys, founded by the poet Sunay Akın — rounds out a neighborhood that has very little interest in feeling like anywhere else in the city.",
      metaTitle: "A Neighborhood Guide to Kadıköy, Istanbul",
      metaDescription: "Kadıköy beyond the food scene: the ferry-town identity, Moda's seaside promenade, a musician's preserved house, and where to eat.",
    },
    tr: {
      title: "Kadıköy Semt Rehberi",
      body: "Kadıköy, Beyoğlu'nun Avrupa yakası enerjisine Anadolu yakasından verilen cevap — Boğaz'ı kısa bir vapur yolculuğuyla geçip, şehrin en çok konuşulan yemek destinasyonlarından biri hâline gelirken bile bohem, biraz düzensiz kimliğini koruyan bir mahalle. İskelenin kendisi tonu belirliyor: Kadıköy hâlâ büyük ölçüde vapurla ulaşılan bir mahalle, ve iskeleden birkaç adım yukarıdaki Güneşlibahçe Sokak çevresindeki balık pazarı sokakları, bu denizci kimliğinin en doğrudan göründüğü yer — birkaç blok boyunca sıkışık meyhaneler ve balıkçılar. Suyun kıyısında birkaç dakika güneyde, Moda'nın sahil şeridi mahallenin yavaşladığı, parkların ve çay bahçelerinin Marmara Denizi'ne baktığı bir bölge. Vapur iskelesinin hemen iç kesiminde, rock müzisyeni ve televizyoncu Barış Manço'nun evi bıraktığı haliyle korunarak Kadıköy Belediyesi tarafından müzeye dönüştürüldü — enstrümanlar, sahne kostümleri ve ödüller hâlâ yerli yerinde. Yemek tarafında, Çiya Sofrası Kadıköy'ü belirli bir gezgin türü için haritaya koydu: Türkiye'nin kendisinin bile çoğunlukla unuttuğu yöresel Anadolu yemeklerini bulup pişirmek üzerine kurulu bir restoran. Michelin tarafından tanınan komşusu Araf İstanbul ise aynı fikri farklı bir açıdan işliyor — aynı yöresel kilere modern teknik uyguluyor. Breaking Bad temalı kavurma odasıyla Walter's Coffee Roastery, Kadıköy'ün en çok fotoğraflanan kafesi ama aynı zamanda en işlevsel olanlarından biri — sadece bir dekor değil, gerçekten çalışan bir kavurma evi. Mahallenin daha sakin Göztepe ucunda ise, şair Sunay Akın tarafından kurulan, restore edilmiş bir köşkte neredeyse 200 yıllık oyuncakları barındıran İstanbul Oyuncak Müzesi, şehrin başka hiçbir yerine benzemek istemeyen bir mahalleyi tamamlıyor.",
      metaTitle: "Kadıköy Semt Rehberi — İstanbul",
      metaDescription: "Yemek sahnesinin ötesinde Kadıköy: vapur kültürü, Moda sahili, bir müzisyenin korunmuş evi ve nerede yenir.",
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
