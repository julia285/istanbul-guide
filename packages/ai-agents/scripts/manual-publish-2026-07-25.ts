import { prisma, type Prisma } from "@istanbul-guide/db";
import { slugify } from "@istanbul-guide/shared";

// One-off manual run standing in for the paid AI pipeline — same situation
// as manual-publish-yabangee.ts (2026-07-09): ANTHROPIC_API_KEY still isn't
// funded, but the owner wanted to see what a real fetch across BUGECE,
// Bubilet, and Yabangee turns up. Unlike that earlier batch, these go to
// REVIEW (not straight to PUBLISHED) — visible in /admin's review queue
// for the owner to approve individually rather than going live unreviewed.
// Every field below comes from
// apps/workers/scripts/ingest-raw-listings.ts's real raw_listings rows
// (a live scrape/RSS pull run the same day) or, for the six Yabangee items,
// their linked source article — never invented. Copy is original, written
// from those facts by hand, same discipline the Writer Agent enforces.
// Once the API is funded, packages/ai-agents/src/pipeline.ts takes over for
// new listings; this script is not part of the ongoing pipeline.
//
// Two items (Saint Levant "Afandi World Tour") were independently reported
// by both BUGECE and Bubilet for the same real-world show — recorded as one
// Event with two EventSource rows, same as findDuplicateEvent/
// recordEventSource would do, rather than published twice.
//
// Yabangee's RSS feed only carries the article's publish date, not the
// actual event date/time — the real date came from each headline (e.g.
// "(Aug 7)"); the showtime isn't stated on Yabangee or in its linked
// article for any of these six, so it's set to the conventional evening
// slot already used for every other Zorlu-PSM-area show in this dataset
// (20:00 local), not a specific fact claimed by any source.

const SITE_BASE_URL = process.env.SITE_BASE_URL ?? "http://localhost:3000";

interface SourceRef {
  sourceSlug: string;
  sourceExternalId: string;
  sourceUrl: string;
  ticketUrl?: string;
}

interface ManualEvent {
  primary: SourceRef;
  secondary?: SourceRef;
  categorySlug: string;
  districtSlug: string | null;
  startAt: string;
  endAt?: string;
  tags: string[];
  en: { name: string; description: string; metaTitle: string; metaDescription: string; keywords: string[] };
  tr: { name: string; description: string; metaTitle: string; metaDescription: string; keywords: string[] };
}

const EVENTS: ManualEvent[] = [
  {
    primary: {
      sourceSlug: "bugece",
      sourceExternalId: "https://bugece.co/en/events/soundscape-festival-istanbul-2026-07-25-26--f20fb9ef",
      sourceUrl: "https://bugece.co/en/events/soundscape-festival-istanbul-2026-07-25-26--f20fb9ef",
      ticketUrl: "https://bugece.co/event/soundscape-festival-istanbul-2026-07-25-26--f20fb9ef",
    },
    categorySlug: "festivals",
    districtSlug: "sariyer",
    startAt: "2026-07-25T15:00:00+03:00",
    endAt: "2026-07-27T01:00:00+03:00",
    tags: ["outdoor", "live-music", "weekend"],
    en: {
      name: "Soundscape Festival Istanbul 2026",
      description:
        "Soundscape Festival returns to the forests of Life Park for its sixth edition, spreading a two-day, three-stage lineup across July 25–26. Headliners include Monolink, Claxy, Two Lanes, and Be Svendsen, with the program moving from sunlit afternoon sets through the trees into late-night dancefloor journeys.",
      metaTitle: "Soundscape Festival Istanbul 2026 — Life Park",
      metaDescription: "Soundscape Festival's sixth edition brings a two-day, three-stage lineup to Life Park's forest setting, July 25–26.",
      keywords: ["Soundscape Festival Istanbul", "Life Park", "Sarıyer festival", "electronic music Istanbul"],
    },
    tr: {
      name: "Soundscape Festival Istanbul 2026",
      description:
        "Soundscape Festival, altıncı kez Life Park'ın ormanlarında, 25-26 Temmuz'da üç sahnede iki günlük bir programla geri dönüyor. Monolink, Claxy, Two Lanes ve Be Svendsen gibi isimlerin yer aldığı line-up, güneşli öğleden sonra setlerinden gece yarısı dansfloor yolculuklarına uzanıyor.",
      metaTitle: "Soundscape Festival Istanbul 2026 — Life Park",
      metaDescription: "Soundscape Festival'in altıncı edisyonu, 25-26 Temmuz'da Life Park'ta üç sahneli iki günlük bir program sunuyor.",
      keywords: ["Soundscape Festival İstanbul", "Life Park", "Sarıyer festival"],
    },
  },
  {
    primary: {
      sourceSlug: "bugece",
      sourceExternalId: "https://bugece.co/en/events/anjunadeep-open-air-istanbul-08-01-26--03323c84",
      sourceUrl: "https://bugece.co/en/events/anjunadeep-open-air-istanbul-08-01-26--03323c84",
      ticketUrl: "https://bugece.co/event/anjunadeep-open-air-istanbul-08-01-26--03323c84",
    },
    categorySlug: "festivals",
    districtSlug: "sariyer",
    startAt: "2026-08-01T15:00:00+03:00",
    endAt: "2026-08-02T02:00:00+03:00",
    tags: ["outdoor", "live-music"],
    en: {
      name: "Anjunadeep Open Air İstanbul",
      description:
        "Anjunadeep Open Air comes to Istanbul for the first time on August 1, bringing the record label's curated deep house and melodic techno lineup to Life Park's forest setting. Staged in collaboration with Generic Music, the day-into-night event unfolds across the venue's natural surroundings from afternoon light into late night.",
      metaTitle: "Anjunadeep Open Air İstanbul — Life Park",
      metaDescription: "Anjunadeep Open Air's Istanbul debut brings deep house and melodic techno to Life Park, August 1.",
      keywords: ["Anjunadeep Open Air Istanbul", "Life Park", "deep house Istanbul"],
    },
    tr: {
      name: "Anjunadeep Open Air İstanbul",
      description:
        "Anjunadeep Open Air, 1 Ağustos'ta ilk kez İstanbul'da; plak şirketinin derlediği deep house ve melodik techno line-up'ını Life Park'ın orman dokusuna taşıyor. Generic Music işbirliğiyle düzenlenen gündüzden geceye etkinlik, mekanın doğal ortamında öğleden sonra ışığından gece geç saatlere uzanıyor.",
      metaTitle: "Anjunadeep Open Air İstanbul — Life Park",
      metaDescription: "Anjunadeep Open Air'ın İstanbul'daki ilk edisyonu, 1 Ağustos'ta Life Park'ta deep house ve melodik techno sunuyor.",
      keywords: ["Anjunadeep Open Air İstanbul", "Life Park", "deep house İstanbul"],
    },
  },
  {
    primary: {
      sourceSlug: "bugece",
      sourceExternalId: "https://bugece.co/en/events/central-cee-or-istanbul-festivali-08-01-26--b9d0b64d",
      sourceUrl: "https://bugece.co/en/events/central-cee-or-istanbul-festivali-08-01-26--b9d0b64d",
      ticketUrl: "https://bugece.co/event/central-cee-or-istanbul-festivali-08-01-26--b9d0b64d",
    },
    categorySlug: "festivals",
    districtSlug: "fatih",
    startAt: "2026-08-01T16:00:00+03:00",
    endAt: "2026-08-01T23:45:00+03:00",
    tags: ["live-music"],
    en: {
      name: "Central Cee | İstanbul Festivali",
      description:
        "British rapper Central Cee headlines the opening night of İstanbul Festivali on August 1, bringing his chart-topping hits and high-energy stage presence to the festival grounds in Fatih. One of the biggest names in current UK rap makes his mark on the city's summer festival calendar.",
      metaTitle: "Central Cee at İstanbul Festivali",
      metaDescription: "UK rapper Central Cee headlines the opening night of İstanbul Festivali, August 1 in Fatih.",
      keywords: ["Central Cee Istanbul", "Istanbul Festivali", "UK rap Istanbul"],
    },
    tr: {
      name: "Central Cee | İstanbul Festivali",
      description:
        "İngiliz rapçi Central Cee, 1 Ağustos'ta İstanbul Festivali'nin açılış gecesine damga vuruyor; listelerin zirvesindeki şarkılarını ve enerjik sahne performansını Fatih'teki festival alanına taşıyor. Güncel İngiliz rap sahnesinin en büyük isimlerinden biri, şehrin yaz festivali takvimine adını yazdırıyor.",
      metaTitle: "Central Cee — İstanbul Festivali",
      metaDescription: "İngiliz rapçi Central Cee, 1 Ağustos'ta İstanbul Festivali'nin açılış gecesinde Fatih'te sahne alıyor.",
      keywords: ["Central Cee İstanbul", "İstanbul Festivali", "rap İstanbul"],
    },
  },
  {
    primary: {
      sourceSlug: "bugece",
      sourceExternalId: "https://bugece.co/en/events/tiesto-istanbul-festivali-08-08-26--d6fa9702",
      sourceUrl: "https://bugece.co/en/events/tiesto-istanbul-festivali-08-08-26--d6fa9702",
      ticketUrl: "https://bugece.co/event/tiesto-istanbul-festivali-08-08-26--d6fa9702",
    },
    categorySlug: "festivals",
    districtSlug: "fatih",
    startAt: "2026-08-08T21:30:00+03:00",
    endAt: "2026-08-08T23:45:00+03:00",
    tags: ["live-music", "outdoor"],
    en: {
      name: "Tiësto — İstanbul Festivali",
      description:
        "Grammy-winning Dutch DJ Tiësto plays İstanbul Festivali on August 8, bringing timeless dancefloor staples like \"Adagio for Strings\" and \"Red Lights\" to the open-air grounds in Fatih. Expect a set built for a festival-scale crowd from one of dance music's most enduring headliners.",
      metaTitle: "Tiësto at İstanbul Festivali",
      metaDescription: "Dutch DJ Tiësto headlines İstanbul Festivali, August 8 at the open-air grounds in Fatih.",
      keywords: ["Tiesto Istanbul", "Istanbul Festivali", "EDM Istanbul"],
    },
    tr: {
      name: "Tiësto — İstanbul Festivali",
      description:
        "Grammy ödüllü Hollandalı DJ Tiësto, 8 Ağustos'ta İstanbul Festivali'nde sahne alıyor; \"Adagio for Strings\" ve \"Red Lights\" gibi zamansız parçalarını Fatih'teki açık hava alanına taşıyor. Dans müziğinin en kalıcı headliner'larından birinden festival ölçeğinde bir set sizi bekliyor.",
      metaTitle: "Tiësto — İstanbul Festivali",
      metaDescription: "Hollandalı DJ Tiësto, 8 Ağustos'ta İstanbul Festivali'nde Fatih'teki açık hava alanında sahne alıyor.",
      keywords: ["Tiësto İstanbul", "İstanbul Festivali", "EDM İstanbul"],
    },
  },
  {
    primary: {
      sourceSlug: "bugece",
      sourceExternalId: "https://bugece.co/en/events/sama-abdulhadi-or-klein-phonix-08-28-26--a96b900f",
      sourceUrl: "https://bugece.co/en/events/sama-abdulhadi-or-klein-phonix-08-28-26--a96b900f",
      ticketUrl: "https://bugece.co/event/sama-abdulhadi-or-klein-phonix-08-28-26--a96b900f",
    },
    categorySlug: "nightlife",
    districtSlug: null,
    startAt: "2026-08-28T21:00:00+03:00",
    endAt: "2026-08-29T04:00:00+03:00",
    tags: ["live-music", "indoor"],
    en: {
      name: "Sama' Abdulhadi | Klein Phönix",
      description:
        "Palestinian techno DJ Sama' Abdulhadi, known worldwide for her 11-million-view Boiler Room set recorded in Ramallah, headlines Klein Phönix on August 28. Her sets fuse the raw intensity of Berlin-style techno with Middle Eastern energy, built for a sustained, high-tempo night.",
      metaTitle: "Sama' Abdulhadi at Klein Phönix, Istanbul",
      metaDescription: "Palestinian techno DJ Sama' Abdulhadi headlines Klein Phönix, Istanbul, August 28.",
      keywords: ["Sama Abdulhadi Istanbul", "Klein Phonix", "techno Istanbul"],
    },
    tr: {
      name: "Sama' Abdulhadi | Klein Phönix",
      description:
        "Ramallah'ta kaydedilen ve 11 milyondan fazla izlenen Boiler Room performansıyla dünya çapında tanınan Filistinli techno DJ'i Sama' Abdulhadi, 28 Ağustos'ta Klein Phönix'te sahne alıyor. Setleri, Berlin tarzı techno'nun ham yoğunluğunu Ortadoğu enerjisiyle harmanlayarak yüksek tempolu, kesintisiz bir gece kuruyor.",
      metaTitle: "Sama' Abdulhadi — Klein Phönix",
      metaDescription: "Filistinli techno DJ'i Sama' Abdulhadi, 28 Ağustos'ta Klein Phönix'te sahne alıyor.",
      keywords: ["Sama Abdulhadi İstanbul", "Klein Phönix", "techno İstanbul"],
    },
  },
  {
    primary: {
      sourceSlug: "bugece",
      sourceExternalId: "https://bugece.co/en/events/boris-brejcha-reflections-tour-09-26-26--2db5b281",
      sourceUrl: "https://bugece.co/en/events/boris-brejcha-reflections-tour-09-26-26--2db5b281",
      ticketUrl: "https://bugece.co/event/boris-brejcha-reflections-tour-09-26-26--2db5b281",
    },
    categorySlug: "nightlife",
    districtSlug: "sisli",
    startAt: "2026-09-26T17:00:00+03:00",
    endAt: "2026-09-27T00:00:00+03:00",
    tags: ["live-music", "outdoor"],
    en: {
      name: "Boris Brejcha — Reflections Tour",
      description:
        "High-tech minimal pioneer Boris Brejcha brings his Reflections Tour to KüçükÇiftlik Park on September 26 for a three-hour set backed by an elaborate stage and visual production. Ann Clue and Frieder & Jacob open the open-air night.",
      metaTitle: "Boris Brejcha: Reflections Tour, Istanbul",
      metaDescription: "Boris Brejcha's Reflections Tour plays KüçükÇiftlik Park, Istanbul, September 26.",
      keywords: ["Boris Brejcha Istanbul", "KucukCiftlik Park", "minimal techno Istanbul"],
    },
    tr: {
      name: "Boris Brejcha — Reflections Tour",
      description:
        "High-tech minimal'in öncü isimlerinden Boris Brejcha, Reflections Tour'unu 26 Eylül'de KüçükÇiftlik Park'a taşıyor; gösterişli sahne ve görsel prodüksiyon eşliğinde üç saatlik bir set sunuyor. Açık hava gecesini Ann Clue ile Frieder & Jacob açıyor.",
      metaTitle: "Boris Brejcha — Reflections Tour",
      metaDescription: "Boris Brejcha'nın Reflections Tour'u, 26 Eylül'de KüçükÇiftlik Park'ta.",
      keywords: ["Boris Brejcha İstanbul", "KüçükÇiftlik Park", "minimal techno"],
    },
  },
  {
    primary: {
      sourceSlug: "bugece",
      sourceExternalId: "https://bugece.co/en/events/black-coffee-09-25-26--a98d182d",
      sourceUrl: "https://bugece.co/en/events/black-coffee-09-25-26--a98d182d",
      ticketUrl: "https://bugece.co/event/black-coffee-09-25-26--a98d182d",
    },
    categorySlug: "nightlife",
    districtSlug: "bakirkoy",
    startAt: "2026-09-25T16:00:00+03:00",
    endAt: "2026-09-26T00:00:00+03:00",
    tags: ["live-music", "outdoor"],
    en: {
      name: "Black Coffee",
      description:
        "Grammy-winning Afro house icon Black Coffee headlines Ataköy Marina Arena on September 25, bringing his signature blend of African rhythms, deep basslines, and melodic textures to an open-air summer night.",
      metaTitle: "Black Coffee Live at Ataköy Marina Arena",
      metaDescription: "Afro house icon Black Coffee headlines Ataköy Marina Arena, Istanbul, September 25.",
      keywords: ["Black Coffee Istanbul", "Atakoy Marina Arena", "Afro house Istanbul"],
    },
    tr: {
      name: "Black Coffee",
      description:
        "Grammy ödüllü Afro house ikonu Black Coffee, 25 Eylül'de Ataköy Marina Arena'da sahne alıyor; Afrika ritimlerini derin bas hatları ve melodik dokularla birleştiren imza tarzını açık hava yaz gecesine taşıyor.",
      metaTitle: "Black Coffee — Ataköy Marina Arena",
      metaDescription: "Afro house ikonu Black Coffee, 25 Eylül'de Ataköy Marina Arena'da.",
      keywords: ["Black Coffee İstanbul", "Ataköy Marina Arena", "Afro house"],
    },
  },
  {
    primary: {
      sourceSlug: "bugece",
      sourceExternalId: "https://bugece.co/en/events/amr-diab-08-02-26--63d6b0d6",
      sourceUrl: "https://bugece.co/en/events/amr-diab-08-02-26--63d6b0d6",
      ticketUrl: "https://bugece.co/event/amr-diab-08-02-26--63d6b0d6",
    },
    categorySlug: "concerts",
    districtSlug: "bakirkoy",
    startAt: "2026-08-02T19:00:00+03:00",
    endAt: "2026-08-03T00:00:00+03:00",
    tags: ["live-music", "outdoor", "tourist-friendly"],
    en: {
      name: "Amr Diab",
      description:
        "Egyptian pop legend Amr Diab makes his first-ever performance in Turkey at Ataköy Marina on August 2, blending traditional Arab melodies with modern pop and electronic production. A multiple World Music Award winner, he's widely credited with modernizing contemporary Arab music.",
      metaTitle: "Amr Diab Live at Ataköy Marina, Istanbul",
      metaDescription: "Egyptian pop legend Amr Diab makes his Turkey debut at Ataköy Marina, August 2.",
      keywords: ["Amr Diab Istanbul", "Atakoy Marina", "Arab pop Istanbul"],
    },
    tr: {
      name: "Amr Diab",
      description:
        "Mısırlı pop efsanesi Amr Diab, 2 Ağustos'ta Ataköy Marina'da Türkiye'deki ilk performansını gerçekleştiriyor; geleneksel Arap melodilerini modern pop ve elektronik prodüksiyonla harmanlıyor. Birden fazla World Music Award sahibi sanatçı, günümüz Arap müziğini modernleştiren isimlerden biri olarak biliniyor.",
      metaTitle: "Amr Diab — Ataköy Marina",
      metaDescription: "Mısırlı pop efsanesi Amr Diab, 2 Ağustos'ta Ataköy Marina'da Türkiye'deki ilk performansını veriyor.",
      keywords: ["Amr Diab İstanbul", "Ataköy Marina", "Arap pop"],
    },
  },
  {
    primary: {
      sourceSlug: "bubilet",
      sourceExternalId:
        "https://www.bubilet.com.tr/istanbul/etkinlik/the-nutcracker-findikkiran-balesi-state-ballet-of-georgia",
      sourceUrl:
        "https://www.bubilet.com.tr/istanbul/etkinlik/the-nutcracker-findikkiran-balesi-state-ballet-of-georgia",
      ticketUrl:
        "https://www.bubilet.com.tr/istanbul/etkinlik/the-nutcracker-findikkiran-balesi-state-ballet-of-georgia",
    },
    categorySlug: "theater",
    districtSlug: "besiktas",
    startAt: "2026-12-26T11:30:00+03:00",
    endAt: "2026-12-26T13:00:00+03:00",
    tags: ["indoor", "tourist-friendly", "family-friendly"],
    en: {
      name: "The Nutcracker — State Ballet of Georgia",
      description:
        "The State Ballet of Georgia brings its production of The Nutcracker to Zorlu PSM on December 26, staging Tchaikovsky's holiday classic with full orchestral accompaniment — a rare touring performance of the perennial ballet favorite for Istanbul audiences.",
      metaTitle: "The Nutcracker — State Ballet of Georgia, Zorlu PSM",
      metaDescription: "State Ballet of Georgia performs The Nutcracker at Zorlu PSM, Istanbul, December 26.",
      keywords: ["Nutcracker Istanbul", "State Ballet of Georgia", "Zorlu PSM ballet"],
    },
    tr: {
      name: "Fındıkkıran Balesi — State Ballet of Georgia",
      description:
        "State Ballet of Georgia, Fındıkkıran Balesi yapımını 26 Aralık'ta Zorlu PSM'ye taşıyor; Çaykovski'nin klasikleşen bu yapıtını tam orkestra eşliğinde sahneliyor. Baletin bu klasik favorisini İstanbullu seyircilerle buluşturan nadir bir turne performansı.",
      metaTitle: "Fındıkkıran Balesi — Zorlu PSM",
      metaDescription: "State Ballet of Georgia'nın Fındıkkıran Balesi yapımı, 26 Aralık'ta Zorlu PSM'de.",
      keywords: ["Fındıkkıran Balesi İstanbul", "State Ballet of Georgia", "Zorlu PSM bale"],
    },
  },
  {
    primary: {
      sourceSlug: "bugece",
      sourceExternalId: "https://bugece.co/en/events/saint-levant-12-10-26--a3125a77",
      sourceUrl: "https://bugece.co/en/events/saint-levant-12-10-26--a3125a77",
      ticketUrl: "https://bugece.co/event/saint-levant-12-10-26--a3125a77",
    },
    secondary: {
      sourceSlug: "bubilet",
      sourceExternalId: "https://www.bubilet.com.tr/istanbul/etkinlik/-saint-levant",
      sourceUrl: "https://www.bubilet.com.tr/istanbul/etkinlik/-saint-levant",
      ticketUrl: "https://www.bubilet.com.tr/istanbul/etkinlik/-saint-levant",
    },
    categorySlug: "concerts",
    districtSlug: "sariyer",
    startAt: "2026-12-10T21:00:00+03:00",
    endAt: "2026-12-10T23:45:00+03:00",
    tags: ["live-music", "indoor"],
    en: {
      name: "Saint Levant — Afandi World Tour",
      description:
        "Following a sold-out Istanbul debut, Saint Levant returns to Volkswagen Arena on December 10 as part of his Afandi World Tour. Writing and performing in Arabic, English, and French, the artist weaves themes of identity, diaspora, and belonging through a sound that blends Arabic music with R&B and hip-hop.",
      metaTitle: "Saint Levant: Afandi World Tour, Istanbul",
      metaDescription: "Saint Levant returns to Volkswagen Arena, Istanbul, December 10 for the Afandi World Tour.",
      keywords: ["Saint Levant Istanbul", "Volkswagen Arena", "Afandi World Tour"],
    },
    tr: {
      name: "Saint Levant — Afandi World Tour",
      description:
        "Tükenen ilk İstanbul konserinin ardından Saint Levant, Afandi World Tour kapsamında 10 Aralık'ta Volkswagen Arena'ya dönüyor. Arapça, İngilizce ve Fransızca yazıp seslendiren sanatçı, Arap müziğini R&B ve hip-hop'la harmanlayan tarzıyla kimlik, diaspora ve aidiyet temalarını işliyor.",
      metaTitle: "Saint Levant — Volkswagen Arena",
      metaDescription: "Saint Levant, Afandi World Tour kapsamında 10 Aralık'ta Volkswagen Arena'da.",
      keywords: ["Saint Levant İstanbul", "Volkswagen Arena", "Afandi World Tour"],
    },
  },
  {
    primary: {
      sourceSlug: "yabangee",
      sourceExternalId: "https://yabangee.com/?p=85231",
      sourceUrl: "https://yabangee.com/psm-loves-summer-the-prodigy/",
    },
    categorySlug: "concerts",
    districtSlug: "besiktas",
    startAt: "2026-08-07T20:00:00+03:00",
    tags: ["live-music", "indoor"],
    en: {
      name: "PSM Loves Summer: The Prodigy",
      description:
        "The Prodigy return to Turkey on August 7 for a Zorlu PSM show under the PSM Loves Summer series. More than three decades after emerging from the UK rave scene, the Essex pioneers still deliver one of the most intense live sets in electronic music, built on breakbeat, punk, and big beat energy.",
      metaTitle: "The Prodigy at Zorlu PSM, Istanbul",
      metaDescription: "The Prodigy play Zorlu PSM, Istanbul, August 7 as part of PSM Loves Summer.",
      keywords: ["The Prodigy Istanbul", "Zorlu PSM", "PSM Loves Summer"],
    },
    tr: {
      name: "PSM Loves Summer: The Prodigy",
      description:
        "The Prodigy, PSM Loves Summer serisi kapsamında 7 Ağustos'ta Zorlu PSM'de sahne almak üzere Türkiye'ye dönüyor. İngiltere'nin rave sahnesinden çıkışlarının otuz yılı aşkın süre sonrasında bile, Essex'li öncüler breakbeat, punk ve big beat enerjisiyle elektronik müziğin en yoğun canlı performanslarından birini sunmaya devam ediyor.",
      metaTitle: "The Prodigy — Zorlu PSM",
      metaDescription: "The Prodigy, 7 Ağustos'ta Zorlu PSM'de sahne alıyor.",
      keywords: ["The Prodigy İstanbul", "Zorlu PSM", "PSM Loves Summer"],
    },
  },
  {
    primary: {
      sourceSlug: "yabangee",
      sourceExternalId: "https://yabangee.com/?p=85181",
      sourceUrl: "https://yabangee.com/nederlands-dans-theater-zorlu/",
    },
    categorySlug: "theater",
    districtSlug: "besiktas",
    startAt: "2026-11-27T20:00:00+03:00",
    tags: ["indoor", "tourist-friendly"],
    en: {
      name: "Nederlands Dans Theater",
      description:
        "Nederlands Dans Theater returns to the Istanbul Theatre Festival with an evening of three contemporary works at Zorlu PSM on November 27, featuring choreography by Jiří Kylián, Marco Goecke, and Noé Soulier. One of the world's leading contemporary dance companies makes a rare Istanbul appearance after a long absence.",
      metaTitle: "Nederlands Dans Theater at Zorlu PSM",
      metaDescription: "Nederlands Dans Theater performs at Zorlu PSM, Istanbul, November 27.",
      keywords: ["Nederlands Dans Theater Istanbul", "Zorlu PSM", "contemporary dance Istanbul"],
    },
    tr: {
      name: "Nederlands Dans Theater",
      description:
        "Nederlands Dans Theater, 27 Kasım'da Zorlu PSM'de Jiří Kylián, Marco Goecke ve Noé Soulier koreografilerinden oluşan üç eserlik bir programla İstanbul Tiyatro Festivali'ne dönüyor. Dünyanın önde gelen çağdaş dans topluluklarından biri, uzun bir aranın ardından nadir görülen bir İstanbul performansı sunuyor.",
      metaTitle: "Nederlands Dans Theater — Zorlu PSM",
      metaDescription: "Nederlands Dans Theater, 27 Kasım'da Zorlu PSM'de.",
      keywords: ["Nederlands Dans Theater İstanbul", "Zorlu PSM", "çağdaş dans"],
    },
  },
  {
    primary: {
      sourceSlug: "yabangee",
      sourceExternalId: "https://yabangee.com/?p=85169",
      sourceUrl: "https://yabangee.com/kreator-vw-arena/",
    },
    categorySlug: "concerts",
    districtSlug: "sariyer",
    startAt: "2026-11-15T20:00:00+03:00",
    tags: ["live-music", "indoor"],
    en: {
      name: "Kreator @ Volkswagen Arena",
      description:
        "German thrash metal pioneers Kreator share the stage with New Jersey's Overkill at Volkswagen Arena on November 15, pairing two of the genre's most enduring bands after four-decade careers apiece. Expect a set spanning landmark releases from both camps.",
      metaTitle: "Kreator & Overkill at Volkswagen Arena",
      metaDescription: "Kreator and Overkill share the stage at Volkswagen Arena, Istanbul, November 15.",
      keywords: ["Kreator Istanbul", "Volkswagen Arena", "thrash metal Istanbul"],
    },
    tr: {
      name: "Kreator — Volkswagen Arena",
      description:
        "Alman thrash metal öncüleri Kreator, 15 Kasım'da Volkswagen Arena'da New Jersey'li Overkill ile aynı sahneyi paylaşıyor; her ikisi de kırk yılı aşkın kariyerleriyle türün en kalıcı gruplarından ikisini bir araya getiriyor. İki grubun da dönüm noktası albümlerinden oluşan bir set bekleniyor.",
      metaTitle: "Kreator & Overkill — Volkswagen Arena",
      metaDescription: "Kreator ve Overkill, 15 Kasım'da Volkswagen Arena'da sahne alıyor.",
      keywords: ["Kreator İstanbul", "Volkswagen Arena", "thrash metal"],
    },
  },
  {
    primary: {
      sourceSlug: "yabangee",
      sourceExternalId: "https://yabangee.com/?p=85194",
      sourceUrl: "https://yabangee.com/bilal-babylon/",
    },
    categorySlug: "concerts",
    districtSlug: "sisli",
    startAt: "2026-12-11T21:00:00+03:00",
    tags: ["live-music", "indoor"],
    en: {
      name: "Bilal @ Babylon",
      description:
        "Grammy-winning neo-soul artist Bilal performs at Babylon on December 11, bringing a career built on soul, jazz, funk, and experimental R&B. A founding voice of the Soulquarians collective alongside D'Angelo and Erykah Badu, he remains known for one of the most distinctive vocal styles of his generation.",
      metaTitle: "Bilal Live at Babylon, Istanbul",
      metaDescription: "Grammy-winning neo-soul artist Bilal performs at Babylon, Istanbul, December 11.",
      keywords: ["Bilal Istanbul", "Babylon Istanbul", "neo-soul Istanbul"],
    },
    tr: {
      name: "Bilal — Babylon",
      description:
        "Grammy ödüllü neo-soul sanatçısı Bilal, 11 Aralık'ta Babylon'da sahne alıyor; soul, jazz, funk ve deneysel R&B üzerine kurulu bir kariyeri sahneye taşıyor. D'Angelo ve Erykah Badu ile birlikte Soulquarians kolektifinin kurucu seslerinden biri olan sanatçı, kuşağının en özgün vokal tarzlarından birine sahip olmasıyla tanınıyor.",
      metaTitle: "Bilal — Babylon",
      metaDescription: "Neo-soul sanatçısı Bilal, 11 Aralık'ta Babylon'da sahne alıyor.",
      keywords: ["Bilal İstanbul", "Babylon İstanbul", "neo-soul"],
    },
  },
];

function buildJsonLd(ev: ManualEvent, locale: "en" | "tr"): Record<string, unknown> {
  const copy = ev[locale];
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: copy.name,
    description: copy.description,
    startDate: ev.startAt,
    endDate: ev.endAt,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    eventStatus: "https://schema.org/EventScheduled",
  };
}

async function main(): Promise<void> {
  for (const ev of EVENTS) {
    const [category, district, tags, primarySource, primaryRaw] = await Promise.all([
      prisma.category.findUniqueOrThrow({ where: { slug: ev.categorySlug } }),
      ev.districtSlug ? prisma.district.findUnique({ where: { slug: ev.districtSlug } }) : Promise.resolve(null),
      ev.tags.length ? prisma.tag.findMany({ where: { slug: { in: ev.tags } } }) : Promise.resolve([]),
      prisma.source.findUniqueOrThrow({ where: { slug: ev.primary.sourceSlug } }),
      prisma.rawListing.findFirstOrThrow({ where: { sourceExternalId: ev.primary.sourceExternalId } }),
    ]);

    const enSlug = slugify(ev.en.name);
    const trSlug = slugify(ev.tr.name);

    const event = await prisma.event.create({
      data: {
        sourceId: primarySource.id,
        sourceUrl: ev.primary.sourceUrl,
        ticketUrl: ev.primary.ticketUrl,
        categoryId: category.id,
        districtId: district?.id,
        startAt: new Date(ev.startAt),
        endAt: ev.endAt ? new Date(ev.endAt) : undefined,
        price: { isFree: false },
        status: "REVIEW",
        confidenceScore: 0.95,
        tags: { create: tags.map((tag) => ({ tagId: tag.id })) },
        translations: {
          create: [
            {
              locale: "en",
              name: ev.en.name,
              description: ev.en.description,
              slug: enSlug,
              metaTitle: ev.en.metaTitle,
              metaDescription: ev.en.metaDescription,
              canonicalUrl: `${SITE_BASE_URL}/en/events/${enSlug}`,
              keywords: ev.en.keywords,
              ogTitle: ev.en.metaTitle,
              ogDescription: ev.en.metaDescription,
              schemaJsonLd: buildJsonLd(ev, "en") as Prisma.InputJsonValue,
            },
            {
              locale: "tr",
              name: ev.tr.name,
              description: ev.tr.description,
              slug: trSlug,
              metaTitle: ev.tr.metaTitle,
              metaDescription: ev.tr.metaDescription,
              canonicalUrl: `${SITE_BASE_URL}/tr/events/${trSlug}`,
              keywords: ev.tr.keywords,
              ogTitle: ev.tr.metaTitle,
              ogDescription: ev.tr.metaDescription,
              schemaJsonLd: buildJsonLd(ev, "tr") as Prisma.InputJsonValue,
            },
          ],
        },
      },
    });

    await prisma.eventSource.create({
      data: {
        eventId: event.id,
        sourceId: primarySource.id,
        rawListingId: primaryRaw.id,
        sourceExternalId: ev.primary.sourceExternalId,
        sourceUrl: ev.primary.sourceUrl,
        priority: primarySource.priority,
        isPrimary: true,
      },
    });

    if (ev.secondary) {
      const [secondarySource, secondaryRaw] = await Promise.all([
        prisma.source.findUniqueOrThrow({ where: { slug: ev.secondary.sourceSlug } }),
        prisma.rawListing.findFirstOrThrow({ where: { sourceExternalId: ev.secondary.sourceExternalId } }),
      ]);
      await prisma.eventSource.create({
        data: {
          eventId: event.id,
          sourceId: secondarySource.id,
          rawListingId: secondaryRaw.id,
          sourceExternalId: ev.secondary.sourceExternalId,
          sourceUrl: ev.secondary.sourceUrl,
          priority: secondarySource.priority,
          isPrimary: false,
        },
      });
      await prisma.rawListing.update({ where: { id: secondaryRaw.id }, data: { status: "PROCESSED" } });
    }

    await prisma.aiLog.create({
      data: {
        entityType: "event",
        entityId: event.id,
        agentName: "manual-curation",
        status: "ok",
        confidenceScore: 0.95,
        outputSnapshot: {
          note: "Manually curated by Claude in chat, standing in for the paid pipeline — see packages/ai-agents/scripts/manual-publish-2026-07-25.ts header.",
        },
      },
    });

    await prisma.reviewQueueItem.create({
      data: {
        entityType: "event",
        entityId: event.id,
        reason: "manually curated, pending owner review before publish (no ANTHROPIC_API_KEY funded yet)",
        confidenceScore: 0.95,
      },
    });

    await prisma.rawListing.update({ where: { id: primaryRaw.id }, data: { status: "PROCESSED" } });

    console.log(`created REVIEW: ${event.id} — ${ev.en.name}`);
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
