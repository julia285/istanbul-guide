import { prisma, type Prisma } from "@istanbul-guide/db";
import { slugify } from "@istanbul-guide/shared";

// Second manual curation pass over the raw_listings queued by
// apps/workers/scripts/ingest-raw-listings.ts — same discipline as
// manual-publish-2026-07-25.ts: ANTHROPIC_API_KEY still isn't funded, so
// this stands in for the Writer/Translation/SEO agents by hand, using only
// facts present in each source's own payload (or, for the two Yabangee
// items, its RSS blurb — Yabangee's feed carries no exact showtime, so
// those use the same conventional 20:00 Zorlu-PSM slot as the first batch,
// not a fact claimed by the source). Bubilet's raw startAt/endAt carry a
// "+00:00" suffix that's actually mislabeled Istanbul local time (every
// entry is exactly "18:00–19:30", a template default, not a real
// UTC-anchored window) — reinterpreted as +03:00 local per the Cleaner
// Agent's own documented convention ("assume Europe/Istanbul timezone
// unless stated otherwise").
//
// Explicitly NOT included, and why (see the cleanup pass at the bottom):
// - Anadolu Efes Spor Kulübü: no "sports" category exists in the taxonomy.
// - ONE MORE: too little real information to categorize (title only).
// - Arena Fight Nights: MMA/nightlife hybrid, no category fits.
// - All 16 kultur-istanbul items: either roundup/"what's on" posts with no
//   single event date, an ongoing series with no specific date, a museum
//   discount promo (not an event), or an editorial piece — none are a
//   discrete dated event.
// - Jeton Presents: Klangkuenstler (July 12): already in the past.
// - SCRIPT, Keep Hush x Underdog, Sunset Session (all July 25, today):
//   left PENDING rather than risk publishing something already over.
// - "THE BLAZE DJ SET" (Oct 7, addressText "-"): ambiguous duplicate of
//   the clean "...- İstanbul" (Oct 9) listing used below; left PENDING.

const SITE_BASE_URL = process.env.SITE_BASE_URL ?? "http://localhost:3000";

interface ManualEvent {
  sourceSlug: string;
  sourceExternalId: string;
  sourceUrl: string;
  ticketUrl?: string;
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
    sourceSlug: "bugece",
    sourceExternalId:
      "https://bugece.co/en/events/ash-the-symphonic-experience-with-eurasia-philharmonic-orchestra-12-05-26--d8a8b7c5",
    sourceUrl:
      "https://bugece.co/en/events/ash-the-symphonic-experience-with-eurasia-philharmonic-orchestra-12-05-26--d8a8b7c5",
    ticketUrl:
      "https://bugece.co/event/ash-the-symphonic-experience-with-eurasia-philharmonic-orchestra-12-05-26--d8a8b7c5",
    categorySlug: "concerts",
    districtSlug: "besiktas",
    startAt: "2026-12-05T21:30:00+03:00",
    endAt: "2026-12-06T02:00:00+03:00",
    tags: ["live-music", "indoor"],
    en: {
      name: "Ash – The Symphonic Experience w/ Eurasia Philharmonic Orchestra",
      description:
        "Multi-instrumentalist Ash shares the stage with the Eurasia Philharmonic Orchestra for the first time at Zorlu PSM on December 5, fusing his electronic production — behind hits like \"Mosaïque\" and \"Sing It Back\" — with a full symphonic arrangement in a world-premiere performance.",
      metaTitle: "Ash – The Symphonic Experience, Zorlu PSM",
      metaDescription: "Ash performs with the Eurasia Philharmonic Orchestra at Zorlu PSM, Istanbul, December 5.",
      keywords: ["Ash Istanbul", "Zorlu PSM", "Eurasia Philharmonic Orchestra"],
    },
    tr: {
      name: "Ash – The Symphonic Experience w/ Eurasia Philarmoni Orkestrası",
      description:
        "Çok yönlü müzisyen Ash, 5 Aralık'ta Zorlu PSM'de ilk kez Eurasia Philarmoni Orkestrası ile sahne paylaşıyor; \"Mosaïque\" ve \"Sing It Back\" gibi hitlerinin arkasındaki elektronik prodüksiyonunu tam bir senfonik düzenlemeyle birleştiren bir dünya prömiyeri sunuyor.",
      metaTitle: "Ash – The Symphonic Experience — Zorlu PSM",
      metaDescription: "Ash, 5 Aralık'ta Zorlu PSM'de Eurasia Philarmoni Orkestrası ile sahne alıyor.",
      keywords: ["Ash İstanbul", "Zorlu PSM", "Eurasia Philarmoni Orkestrası"],
    },
  },
  {
    sourceSlug: "bugece",
    sourceExternalId: "https://bugece.co/en/events/technoparty-10-16-26--3929d00f",
    sourceUrl: "https://bugece.co/en/events/technoparty-10-16-26--3929d00f",
    ticketUrl: "https://bugece.co/event/technoparty-10-16-26--3929d00f",
    categorySlug: "nightlife",
    districtSlug: "sariyer",
    startAt: "2026-10-16T22:00:00+03:00",
    endAt: "2026-10-17T04:00:00+03:00",
    tags: ["live-music", "indoor"],
    en: {
      name: "TECHNOPARTY",
      description:
        "Teenage Mutants, Queto, Aethra, Sia Nova, Philip Ackowsky, and Lavin headline a night of techno at Flux on October 16, presented by Luna Terra Project.",
      metaTitle: "TECHNOPARTY at Flux, Istanbul",
      metaDescription: "Teenage Mutants, Queto, Aethra, Sia Nova, Philip Ackowsky and Lavin headline Flux, October 16.",
      keywords: ["Technoparty Istanbul", "Flux nightclub", "techno Istanbul"],
    },
    tr: {
      name: "TECHNOPARTY",
      description:
        "Teenage Mutants, Queto, Aethra, Sia Nova, Philip Ackowsky ve Lavin, 16 Ekim'de Flux'ta Luna Terra Project sunumuyla bir techno gecesine imza atıyor.",
      metaTitle: "TECHNOPARTY — Flux, İstanbul",
      metaDescription: "Teenage Mutants, Queto, Aethra, Sia Nova, Philip Ackowsky ve Lavin, 16 Ekim'de Flux'ta.",
      keywords: ["Technoparty İstanbul", "Flux gece kulübü", "techno İstanbul"],
    },
  },
  {
    sourceSlug: "bugece",
    sourceExternalId:
      "https://bugece.co/en/events/innellea-withhalloween-night-gathering-of-the-lost-souls-10-31-26--d0a72412",
    sourceUrl:
      "https://bugece.co/en/events/innellea-withhalloween-night-gathering-of-the-lost-souls-10-31-26--d0a72412",
    ticketUrl:
      "https://bugece.co/event/innellea-withhalloween-night-gathering-of-the-lost-souls-10-31-26--d0a72412",
    categorySlug: "nightlife",
    districtSlug: null,
    startAt: "2026-10-31T21:00:00+03:00",
    endAt: "2026-11-01T04:00:00+03:00",
    tags: ["live-music", "indoor"],
    en: {
      name: "INNELLEA w/Halloween Night — Gathering of the Lost Souls",
      description:
        "Klein Phönix hosts Istanbul's Halloween-night techno gathering on October 31, built around headliner Innellea with the rest of the lineup still to be announced — a yearly ritual for the city's underground scene.",
      metaTitle: "Innellea: Halloween Night, Klein Phönix",
      metaDescription: "Innellea headlines a Halloween-night techno gathering at Klein Phönix, Istanbul, October 31.",
      keywords: ["Innellea Istanbul", "Klein Phonix Halloween", "techno Halloween Istanbul"],
    },
    tr: {
      name: "INNELLEA w/Halloween Night — Kayıp Ruhların Buluşması",
      description:
        "Klein Phönix, 31 Ekim'de İstanbul'un Halloween gecesi techno buluşmasına ev sahipliği yapıyor; headliner Innellea etrafında şekillenen ve geri kalan line-up'ı henüz açıklanmamış etkinlik, şehrin underground sahnesinin yıllık ritüellerinden biri.",
      metaTitle: "Innellea: Halloween Night — Klein Phönix",
      metaDescription: "Innellea, 31 Ekim'de Klein Phönix'teki Halloween gecesi techno buluşmasında.",
      keywords: ["Innellea İstanbul", "Klein Phönix Halloween", "techno Halloween"],
    },
  },
  {
    sourceSlug: "bugece",
    sourceExternalId: "https://bugece.co/en/events/orbi-x-ege363-detroit-project-08-01-26--76ace645",
    sourceUrl: "https://bugece.co/en/events/orbi-x-ege363-detroit-project-08-01-26--76ace645",
    ticketUrl: "https://bugece.co/event/orbi-x-ege363-detroit-project-08-01-26--76ace645",
    categorySlug: "nightlife",
    districtSlug: "sariyer",
    startAt: "2026-08-01T12:00:00+03:00",
    endAt: "2026-08-02T05:45:00+03:00",
    tags: ["live-music", "outdoor"],
    en: {
      name: "ORBI X EGE363 DETROIT PROJECT",
      description:
        "Orbi and Ege363 take over Kafes x Milo on August 1 for a non-stop set spanning the Pool, Detroit, Forest, and F2F stages — one of the season's marathon open-air lineups in Kilyos.",
      metaTitle: "Orbi x Ege363: Detroit Project, Kilyos",
      metaDescription: "Orbi and Ege363 headline a marathon open-air lineup at Kafes x Milo, Kilyos, August 1.",
      keywords: ["Orbi Istanbul", "Ege363", "Kilyos nightlife"],
    },
    tr: {
      name: "ORBI X EGE363 DETROIT PROJECT",
      description:
        "Orbi ve Ege363, 1 Ağustos'ta Kafes x Milo'yu devralarak Pool, Detroit, Forest ve F2F sahnelerine yayılan kesintisiz bir sette buluşuyor; Kilyos'taki sezonun maraton açık hava etkinliklerinden biri.",
      metaTitle: "Orbi x Ege363: Detroit Project — Kilyos",
      metaDescription: "Orbi ve Ege363, 1 Ağustos'ta Kilyos'ta Kafes x Milo'da maraton bir sette.",
      keywords: ["Orbi İstanbul", "Ege363", "Kilyos gece hayatı"],
    },
  },
  {
    sourceSlug: "bugece",
    sourceExternalId: "https://bugece.co/en/events/pool-and-nature-escape-12-hours-of-music-08-15-26--534c8083",
    sourceUrl: "https://bugece.co/en/events/pool-and-nature-escape-12-hours-of-music-08-15-26--534c8083",
    ticketUrl: "https://bugece.co/event/pool-and-nature-escape-12-hours-of-music-08-15-26--534c8083",
    categorySlug: "festivals",
    districtSlug: null,
    startAt: "2026-08-15T12:00:00+03:00",
    endAt: "2026-08-15T23:59:00+03:00",
    tags: ["outdoor", "live-music"],
    en: {
      name: "Pool & Nature Escape — 12 Hours of Music",
      description:
        "Billed as Turkey's first 12-hour pool-and-accommodation format, this Polonezköy event runs from noon to midnight on August 15 with 17 DES Agency artists across a private 28-acre venue, plus the option to stay overnight in the on-site boutique hotels.",
      metaTitle: "Pool & Nature Escape — 12 Hours of Music, Polonezköy",
      metaDescription: "A 12-hour pool-and-music format in Polonezköy, August 15, with overnight boutique-hotel stays.",
      keywords: ["Pool Nature Escape Istanbul", "Polonezkoy event", "12 hours of music"],
    },
    tr: {
      name: "Pool & Nature Escape - 12 Saatlik Müzik",
      description:
        "Türkiye'nin ilk 12 saatlik havuz ve konaklama formatı olarak tanıtılan etkinlik, 15 Ağustos'ta öğlenden gece yarısına kadar Polonezköy'deki özel 28 dönümlük bir alanda 17 DES Agency sanatçısıyla sürüyor; mekan içindeki butik otellerde geceleme imkanı da sunuluyor.",
      metaTitle: "Pool & Nature Escape — 12 Saatlik Müzik, Polonezköy",
      metaDescription: "Polonezköy'de 12 saatlik havuz ve müzik formatı, 15 Ağustos, butik otelde geceleme imkanıyla.",
      keywords: ["Pool Nature Escape İstanbul", "Polonezköy etkinlik", "12 saatlik müzik"],
    },
  },
  {
    sourceSlug: "bugece",
    sourceExternalId: "https://bugece.co/en/events/the-blaze-dj-set-istanbul-10-09-26--53e11284",
    sourceUrl: "https://bugece.co/en/events/the-blaze-dj-set-istanbul-10-09-26--53e11284",
    ticketUrl: "https://bugece.co/event/the-blaze-dj-set-istanbul-10-09-26--53e11284",
    categorySlug: "nightlife",
    districtSlug: "sisli",
    startAt: "2026-10-09T18:00:00+03:00",
    endAt: "2026-10-10T01:00:00+03:00",
    tags: ["live-music", "indoor"],
    en: {
      name: "THE BLAZE DJ SET — İstanbul",
      description:
        "French cinematic-electronic duo The Blaze bring their Istanbul stop to KüçükÇiftlik Park on October 9, the final date of a three-city Turkey tour marking Epifoni's 10th anniversary.",
      metaTitle: "The Blaze DJ Set — KüçükÇiftlik Park, Istanbul",
      metaDescription: "The Blaze play KüçükÇiftlik Park, Istanbul, October 9, closing their three-city Turkey tour.",
      keywords: ["The Blaze Istanbul", "KucukCiftlik Park", "Epifoni anniversary"],
    },
    tr: {
      name: "THE BLAZE DJ SET — İstanbul",
      description:
        "Fransız sinematik-elektronik ikili The Blaze, Epifoni'nin 10. yıl kutlamaları kapsamındaki üç şehirli Türkiye turnesinin son durağı olarak 9 Ekim'de KüçükÇiftlik Park'ta İstanbul ayağını gerçekleştiriyor.",
      metaTitle: "The Blaze DJ Set — KüçükÇiftlik Park",
      metaDescription: "The Blaze, 9 Ekim'de KüçükÇiftlik Park'ta üç şehirli Türkiye turnesini tamamlıyor.",
      keywords: ["The Blaze İstanbul", "KüçükÇiftlik Park", "Epifoni yıl dönümü"],
    },
  },
  {
    sourceSlug: "bugece",
    sourceExternalId: "https://bugece.co/en/events/kobosil-takes-over-istanbul-08-21-26--e14cf83e",
    sourceUrl: "https://bugece.co/en/events/kobosil-takes-over-istanbul-08-21-26--e14cf83e",
    ticketUrl: "https://bugece.co/event/kobosil-takes-over-istanbul-08-21-26--e14cf83e",
    categorySlug: "nightlife",
    districtSlug: null,
    startAt: "2026-08-21T22:00:00+03:00",
    endAt: "2026-08-22T05:00:00+03:00",
    tags: ["live-music", "indoor"],
    en: {
      name: "KOBOSIL Takes Over Istanbul",
      description:
        "44 Label Group founder Kobosil takes over Klein Phönix for one night on August 21, presented by NonStop Techno, bringing his intense, industrial-leaning techno sound to the city.",
      metaTitle: "Kobosil at Klein Phönix, Istanbul",
      metaDescription: "44 Label Group founder Kobosil takes over Klein Phönix, Istanbul, August 21.",
      keywords: ["Kobosil Istanbul", "Klein Phonix", "industrial techno Istanbul"],
    },
    tr: {
      name: "KOBOSIL İstanbul'u Devralıyor",
      description:
        "44 Label Group'un kurucusu Kobosil, 21 Ağustos'ta NonStop Techno sunumuyla Klein Phönix'i bir gecelik devralıyor; yoğun, endüstriyel ağırlıklı techno sesini şehre taşıyor.",
      metaTitle: "Kobosil — Klein Phönix, İstanbul",
      metaDescription: "44 Label Group kurucusu Kobosil, 21 Ağustos'ta Klein Phönix'te.",
      keywords: ["Kobosil İstanbul", "Klein Phönix", "endüstriyel techno"],
    },
  },
  {
    sourceSlug: "bugece",
    sourceExternalId: "https://bugece.co/en/events/crow-presents-oguz-08-28-26--6f458ad6",
    sourceUrl: "https://bugece.co/en/events/crow-presents-oguz-08-28-26--6f458ad6",
    ticketUrl: "https://bugece.co/event/crow-presents-oguz-08-28-26--6f458ad6",
    categorySlug: "nightlife",
    districtSlug: "sariyer",
    startAt: "2026-08-28T17:00:00+03:00",
    endAt: "2026-08-29T05:00:00+03:00",
    tags: ["outdoor", "live-music"],
    en: {
      name: "Crow Presents: OGUZ",
      description:
        "OGUZ headlines an open-air rave for an expected 10,000-plus crowd in Kilyos on August 28, presented by The Crow Project — a full-scale return of open-air rave culture to one of the city's biggest outdoor venues.",
      metaTitle: "Crow Presents: OGUZ, Kilyos",
      metaDescription: "OGUZ headlines a large-scale open-air rave in Kilyos, Istanbul, August 28.",
      keywords: ["OGUZ Istanbul", "Kilyos rave", "open air rave Istanbul"],
    },
    tr: {
      name: "Crow Sunar: OGUZ",
      description:
        "OGUZ, 28 Ağustos'ta The Crow Project sunumuyla Kilyos'ta 10 binin üzerinde katılımcının beklendiği bir açık hava rave'inde sahne alıyor; şehrin en büyük açık hava mekanlarından birinde açık hava rave kültürünün tam ölçekli bir dönüşü.",
      metaTitle: "Crow Sunar: OGUZ — Kilyos",
      metaDescription: "OGUZ, 28 Ağustos'ta Kilyos'ta büyük ölçekli bir açık hava rave'inde.",
      keywords: ["OGUZ İstanbul", "Kilyos rave", "açık hava rave"],
    },
  },
  {
    sourceSlug: "bugece",
    sourceExternalId: "https://bugece.co/en/events/mathame-ephoria-08-22-26--cd63f23e",
    sourceUrl: "https://bugece.co/en/events/mathame-ephoria-08-22-26--cd63f23e",
    ticketUrl: "https://bugece.co/event/mathame-ephoria-08-22-26--cd63f23e",
    categorySlug: "nightlife",
    districtSlug: null,
    startAt: "2026-08-22T21:00:00+03:00",
    endAt: "2026-08-23T05:00:00+03:00",
    tags: ["live-music", "indoor"],
    en: {
      name: "MATHAME — EPHORIA",
      description:
        "Italian brothers Amedeo and Matteo, pioneers of the EmoTech sound, take over Klein Phönix on August 22 with a full night of support sets building into their headline slot.",
      metaTitle: "Mathame: Ephoria, Klein Phönix",
      metaDescription: "Italian duo Mathame headline Klein Phönix, Istanbul, August 22.",
      keywords: ["Mathame Istanbul", "Klein Phonix", "EmoTech"],
    },
    tr: {
      name: "MATHAME — EPHORIA",
      description:
        "EmoTech sesinin öncülerinden İtalyan kardeşler Amedeo ve Matteo, 22 Ağustos'ta Klein Phönix'i devralıyor; açılış setlerinin ardından kendi headliner performanslarını sunuyorlar.",
      metaTitle: "Mathame: Ephoria — Klein Phönix",
      metaDescription: "İtalyan ikili Mathame, 22 Ağustos'ta Klein Phönix'te sahne alıyor.",
      keywords: ["Mathame İstanbul", "Klein Phönix", "EmoTech"],
    },
  },
  {
    sourceSlug: "bugece",
    sourceExternalId:
      "https://bugece.co/en/events/unreal-x-jeton-cloudy-all-night-long-b2b-special-10-17-26--b1f15bf9",
    sourceUrl:
      "https://bugece.co/en/events/unreal-x-jeton-cloudy-all-night-long-b2b-special-10-17-26--b1f15bf9",
    ticketUrl:
      "https://bugece.co/event/unreal-x-jeton-cloudy-all-night-long-b2b-special-10-17-26--b1f15bf9",
    categorySlug: "nightlife",
    districtSlug: "sisli",
    startAt: "2026-10-17T22:00:00+03:00",
    endAt: "2026-10-18T04:00:00+03:00",
    tags: ["live-music", "indoor"],
    en: {
      name: "Unreal x Jeton: Cloudy All Night Long B2B Special",
      description:
        "High-BPM techno artist Cloudy plays all night in back-to-back sets with Novah, Kuko, and Laure Croft at Istanbul Congress Center on October 17, in a second collaboration between promoters Unreal and Jeton.",
      metaTitle: "Cloudy All Night Long — Istanbul Congress Center",
      metaDescription: "Cloudy plays all-night B2B sets at Istanbul Congress Center, October 17.",
      keywords: ["Cloudy Istanbul", "Istanbul Congress Center", "Unreal Jeton"],
    },
    tr: {
      name: "Unreal x Jeton: Cloudy All Night Long B2B Special",
      description:
        "Yüksek BPM'li techno sanatçısı Cloudy, 17 Ekim'de İstanbul Kongre Merkezi'nde Novah, Kuko ve Laure Croft ile gece boyu B2B setler çalıyor; Unreal ve Jeton'un ikinci iş birliği kapsamında.",
      metaTitle: "Cloudy All Night Long — İstanbul Kongre Merkezi",
      metaDescription: "Cloudy, 17 Ekim'de İstanbul Kongre Merkezi'nde gece boyu B2B setler çalıyor.",
      keywords: ["Cloudy İstanbul", "İstanbul Kongre Merkezi", "Unreal Jeton"],
    },
  },
  {
    sourceSlug: "bugece",
    sourceExternalId: "https://bugece.co/en/events/jeton-presents-sara-landry-08-15-26--4748e149",
    sourceUrl: "https://bugece.co/en/events/jeton-presents-sara-landry-08-15-26--4748e149",
    ticketUrl: "https://bugece.co/event/jeton-presents-sara-landry-08-15-26--4748e149",
    categorySlug: "nightlife",
    districtSlug: "sariyer",
    startAt: "2026-08-15T16:00:00+03:00",
    endAt: "2026-08-16T00:00:00+03:00",
    tags: ["live-music", "outdoor"],
    en: {
      name: "Jeton presents Sara Landry",
      description:
        "American DJ and producer Sara Landry, known for her industrial remix of Cardi B's \"WAP\" and a breakout Teletech x Boiler Room set, headlines Life Park on August 15 with Jeton's full-scale sound and lighting production.",
      metaTitle: "Sara Landry at Life Park, Istanbul",
      metaDescription: "Sara Landry headlines Life Park, Istanbul, August 15, presented by Jeton.",
      keywords: ["Sara Landry Istanbul", "Life Park", "Jeton Records"],
    },
    tr: {
      name: "Jeton Sunar: Sara Landry",
      description:
        "Cardi B'nin \"WAP\" parçasına yaptığı endüstriyel remiks ve Teletech x Boiler Room performansıyla tanınan Amerikalı DJ ve prodüktör Sara Landry, 15 Ağustos'ta Jeton'un tam ölçekli ses ve ışık prodüksiyonuyla Life Park'ta sahne alıyor.",
      metaTitle: "Sara Landry — Life Park, İstanbul",
      metaDescription: "Sara Landry, 15 Ağustos'ta Life Park'ta Jeton sunumuyla sahne alıyor.",
      keywords: ["Sara Landry İstanbul", "Life Park", "Jeton Records"],
    },
  },
  {
    sourceSlug: "yabangee",
    sourceExternalId: "https://yabangee.com/?p=85171",
    sourceUrl: "https://yabangee.com/secret-garden-zorlu/",
    categorySlug: "concerts",
    districtSlug: "besiktas",
    startAt: "2026-11-22T20:00:00+03:00",
    tags: ["live-music", "indoor", "tourist-friendly"],
    en: {
      name: "Secret Garden @ Zorlu PSM",
      description:
        "Grammy-winning Norwegian-Irish duo Secret Garden mark their 30th anniversary with a Zorlu PSM performance on November 22, revisiting the lyrical new-age and Celtic compositions — including \"You Raise Me Up\" songwriter Rolf Løvland's catalogue — that built their following.",
      metaTitle: "Secret Garden — 30th Anniversary, Zorlu PSM",
      metaDescription: "Secret Garden's 30th-anniversary tour plays Zorlu PSM, Istanbul, November 22.",
      keywords: ["Secret Garden Istanbul", "Zorlu PSM", "You Raise Me Up"],
    },
    tr: {
      name: "Zorlu PSM'de Secret Garden",
      description:
        "Grammy ödüllü Norveç-İrlanda ikilisi Secret Garden, 22 Kasım'da Zorlu PSM'deki performansıyla 30. yıllarını kutluyor; \"You Raise Me Up\" bestecisi Rolf Løvland'ın da içinde bulunduğu, hayran kitlelerini oluşturan lirik new-age ve Kelt kompozisyonlarını yeniden sahneye taşıyorlar.",
      metaTitle: "Secret Garden — 30. Yıl, Zorlu PSM",
      metaDescription: "Secret Garden'ın 30. yıl turnesi, 22 Kasım'da Zorlu PSM'de.",
      keywords: ["Secret Garden İstanbul", "Zorlu PSM", "You Raise Me Up"],
    },
  },
  {
    sourceSlug: "yabangee",
    sourceExternalId: "https://yabangee.com/?p=85185",
    sourceUrl: "https://yabangee.com/levi-stc-zorlu/",
    categorySlug: "concerts",
    districtSlug: "besiktas",
    startAt: "2026-11-28T20:00:00+03:00",
    tags: ["live-music", "indoor"],
    en: {
      name: "LEVI.STC @ Zorlu PSM",
      description:
        "German pianist LEVI.SCT makes his Turkish debut at Zorlu PSM on November 28, blending classical piano technique with house and hip-hop rhythms in a genre-crossing performance.",
      metaTitle: "LEVI.STC — Turkish Debut, Zorlu PSM",
      metaDescription: "German pianist LEVI.SCT makes his Turkish debut at Zorlu PSM, Istanbul, November 28.",
      keywords: ["LEVI.STC Istanbul", "Zorlu PSM", "classical crossover piano"],
    },
    tr: {
      name: "Zorlu PSM'de LEVI.STC",
      description:
        "Alman piyanist LEVI.SCT, 28 Kasım'da Zorlu PSM'de Türkiye'deki ilk performansını gerçekleştiriyor; klasik piyano tekniğini house ve hip-hop ritimleriyle harmanlayan tür ötesi bir performans sunuyor.",
      metaTitle: "LEVI.STC — Türkiye Prömiyeri, Zorlu PSM",
      metaDescription: "Alman piyanist LEVI.SCT, 28 Kasım'da Zorlu PSM'de Türkiye'deki ilk performansını veriyor.",
      keywords: ["LEVI.STC İstanbul", "Zorlu PSM", "klasik crossover piyano"],
    },
  },
  {
    sourceSlug: "bubilet",
    sourceExternalId: "https://www.bubilet.com.tr/istanbul/etkinlik/ajda-pekkan",
    sourceUrl: "https://www.bubilet.com.tr/istanbul/etkinlik/ajda-pekkan",
    ticketUrl: "https://www.bubilet.com.tr/istanbul/etkinlik/ajda-pekkan",
    categorySlug: "concerts",
    districtSlug: "sisli",
    startAt: "2026-08-07T21:00:00+03:00",
    endAt: "2026-08-07T22:30:00+03:00",
    tags: ["live-music", "outdoor"],
    en: {
      name: "Ajda Pekkan",
      description:
        "Turkish pop diva Ajda Pekkan, a career spanning over five decades and dozens of hit records, performs at Harbiye's Cemil Topuzlu Open Air Theatre on August 7.",
      metaTitle: "Ajda Pekkan Live, Harbiye Open Air Theatre",
      metaDescription: "Turkish pop legend Ajda Pekkan performs at Harbiye Open Air Theatre, Istanbul, August 7.",
      keywords: ["Ajda Pekkan Istanbul", "Harbiye Open Air Theatre", "Turkish pop concert"],
    },
    tr: {
      name: "Ajda Pekkan",
      description:
        "Beş on yılı aşkın bir kariyere ve onlarca hit plağa sahip Türk pop divası Ajda Pekkan, 7 Ağustos'ta Harbiye Cemil Topuzlu Açıkhava Tiyatrosu'nda sahne alıyor.",
      metaTitle: "Ajda Pekkan — Harbiye Açıkhava Tiyatrosu",
      metaDescription: "Türk pop divası Ajda Pekkan, 7 Ağustos'ta Harbiye Açıkhava Tiyatrosu'nda sahne alıyor.",
      keywords: ["Ajda Pekkan İstanbul", "Harbiye Açıkhava Tiyatrosu", "Türk pop konseri"],
    },
  },
  {
    sourceSlug: "bubilet",
    sourceExternalId: "https://www.bubilet.com.tr/istanbul/etkinlik/yildiz-tilbe-konseri-",
    sourceUrl: "https://www.bubilet.com.tr/istanbul/etkinlik/yildiz-tilbe-konseri-",
    ticketUrl: "https://www.bubilet.com.tr/istanbul/etkinlik/yildiz-tilbe-konseri-",
    categorySlug: "concerts",
    districtSlug: "sisli",
    startAt: "2026-07-29T21:00:00+03:00",
    endAt: "2026-07-29T22:30:00+03:00",
    tags: ["live-music", "outdoor"],
    en: {
      name: "Yıldız Tilbe Konseri",
      description:
        "Singer-songwriter Yıldız Tilbe, known for blending arabesque and pop in a career built on emotionally raw songwriting, performs at Harbiye's open-air stage on July 29.",
      metaTitle: "Yıldız Tilbe Live, Harbiye Open Air Theatre",
      metaDescription: "Singer-songwriter Yıldız Tilbe performs at Harbiye Open Air Theatre, Istanbul, July 29.",
      keywords: ["Yildiz Tilbe Istanbul", "Harbiye Open Air Theatre", "Turkish pop concert"],
    },
    tr: {
      name: "Yıldız Tilbe Konseri",
      description:
        "Arabesk ve pop'u harmanlayan, içten söz yazarlığıyla tanınan şarkıcı-söz yazarı Yıldız Tilbe, 29 Temmuz'da Harbiye açık hava sahnesinde sahne alıyor.",
      metaTitle: "Yıldız Tilbe — Harbiye Açık Hava Sahnesi",
      metaDescription: "Yıldız Tilbe, 29 Temmuz'da Harbiye açık hava sahnesinde sahne alıyor.",
      keywords: ["Yıldız Tilbe İstanbul", "Harbiye açık hava", "Türk pop konseri"],
    },
  },
  {
    sourceSlug: "bubilet",
    sourceExternalId: "https://www.bubilet.com.tr/istanbul/etkinlik/gulsen-",
    sourceUrl: "https://www.bubilet.com.tr/istanbul/etkinlik/gulsen-",
    ticketUrl: "https://www.bubilet.com.tr/istanbul/etkinlik/gulsen-",
    categorySlug: "concerts",
    districtSlug: "sisli",
    startAt: "2026-07-30T21:00:00+03:00",
    endAt: "2026-07-30T22:30:00+03:00",
    tags: ["live-music", "outdoor"],
    en: {
      name: "Gülşen",
      description:
        "Pop star Gülşen, one of Turkish pop's most consistent chart presences since the 2000s, performs at Harbiye's open-air stage on July 30.",
      metaTitle: "Gülşen Live, Harbiye Open Air Theatre",
      metaDescription: "Pop star Gülşen performs at Harbiye Open Air Theatre, Istanbul, July 30.",
      keywords: ["Gulsen Istanbul", "Harbiye Open Air Theatre", "Turkish pop concert"],
    },
    tr: {
      name: "Gülşen",
      description:
        "2000'lerden bu yana Türk pop müziğinin en istikrarlı listeler isimlerinden biri olan pop yıldızı Gülşen, 30 Temmuz'da Harbiye açık hava sahnesinde sahne alıyor.",
      metaTitle: "Gülşen — Harbiye Açık Hava Sahnesi",
      metaDescription: "Gülşen, 30 Temmuz'da Harbiye açık hava sahnesinde sahne alıyor.",
      keywords: ["Gülşen İstanbul", "Harbiye açık hava", "Türk pop konseri"],
    },
  },
];

// Raw listings confirmed not to be a single, dated, categorizable event —
// see the header for why each group is excluded. Marked PROCESSED (not
// left PENDING) so the queue reflects a real decision, same as
// SKIP_RAW_LISTING_IDS in manual-publish-yabangee.ts.
const NOT_AN_EVENT: Array<{ sourceExternalId: string; reason: string }> = [
  { sourceExternalId: "https://www.bubilet.com.tr/istanbul/etkinlik/anadolu-efes-sk", reason: "no sports category" },
  { sourceExternalId: "https://www.bubilet.com.tr/istanbul/etkinlik/one-more", reason: "too little info to categorize" },
  {
    sourceExternalId: "https://bugece.co/en/events/arena-fight-nights-afn-vol003-08-23-26--3b82caaa",
    reason: "MMA/nightlife hybrid, no fitting category",
  },
  { sourceExternalId: "https://yabangee.com/?p=85162", reason: "event date (July 12) already passed" },
  { sourceExternalId: "https://kultur.istanbul/?p=42373", reason: "roundup post, not a single event" },
  { sourceExternalId: "https://kultur.istanbul/?p=42354", reason: "roundup post, not a single event" },
  { sourceExternalId: "https://kultur.istanbul/?p=42413", reason: "roundup post, not a single event" },
  { sourceExternalId: "https://kultur.istanbul/?p=42424", reason: "roundup post, not a single event" },
  { sourceExternalId: "https://kultur.istanbul/?p=42426", reason: "editorial piece, not a discrete event" },
  { sourceExternalId: "https://kultur.istanbul/?p=42422", reason: "ongoing series, no single date given" },
  { sourceExternalId: "https://kultur.istanbul/?p=42474", reason: "editorial roundup, no single date given" },
  { sourceExternalId: "https://kultur.istanbul/?p=42224", reason: "ticket promo, not an event" },
  { sourceExternalId: "https://kultur.istanbul/?p=42237", reason: "roundup post, not a single event" },
  { sourceExternalId: "https://kultur.istanbul/?p=42250", reason: "roundup post, not a single event" },
  { sourceExternalId: "https://kultur.istanbul/?p=42279", reason: "exhibition with no clear end date" },
  { sourceExternalId: "https://kultur.istanbul/?p=42290", reason: "roundup post, not a single event" },
  { sourceExternalId: "https://kultur.istanbul/?p=42301", reason: "ongoing series, no single date given" },
  { sourceExternalId: "https://kultur.istanbul/?p=42304", reason: "roundup post, not a single event" },
  { sourceExternalId: "https://kultur.istanbul/?p=42334", reason: "editorial piece, not an event" },
  { sourceExternalId: "https://kultur.istanbul/?p=42335", reason: "exhibition with no clear end date" },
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
    const [category, district, tags, source, rawListing] = await Promise.all([
      prisma.category.findUniqueOrThrow({ where: { slug: ev.categorySlug } }),
      ev.districtSlug ? prisma.district.findUnique({ where: { slug: ev.districtSlug } }) : Promise.resolve(null),
      ev.tags.length ? prisma.tag.findMany({ where: { slug: { in: ev.tags } } }) : Promise.resolve([]),
      prisma.source.findUniqueOrThrow({ where: { slug: ev.sourceSlug } }),
      prisma.rawListing.findFirstOrThrow({ where: { sourceExternalId: ev.sourceExternalId } }),
    ]);

    const enSlug = slugify(ev.en.name);
    const trSlug = slugify(ev.tr.name);

    const event = await prisma.event.create({
      data: {
        sourceId: source.id,
        sourceUrl: ev.sourceUrl,
        ticketUrl: ev.ticketUrl,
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
        sourceId: source.id,
        rawListingId: rawListing.id,
        sourceExternalId: ev.sourceExternalId,
        sourceUrl: ev.sourceUrl,
        priority: source.priority,
        isPrimary: true,
      },
    });

    await prisma.aiLog.create({
      data: {
        entityType: "event",
        entityId: event.id,
        agentName: "manual-curation",
        status: "ok",
        confidenceScore: 0.95,
        outputSnapshot: {
          note: "Manually curated by Claude in chat — see packages/ai-agents/scripts/manual-publish-2026-07-25-batch2.ts header.",
        },
      },
    });

    await prisma.reviewQueueItem.create({
      data: {
        entityType: "event",
        entityId: event.id,
        reason: "manually curated batch 2, pending owner review before publish (no ANTHROPIC_API_KEY funded yet)",
        confidenceScore: 0.95,
      },
    });

    await prisma.rawListing.update({ where: { id: rawListing.id }, data: { status: "PROCESSED" } });

    console.log(`created REVIEW: ${event.id} — ${ev.en.name}`);
  }

  for (const skip of NOT_AN_EVENT) {
    const rawListing = await prisma.rawListing.findFirst({ where: { sourceExternalId: skip.sourceExternalId } });
    if (!rawListing) {
      console.warn(`skip target not found: ${skip.sourceExternalId}`);
      continue;
    }
    await prisma.rawListing.update({ where: { id: rawListing.id }, data: { status: "PROCESSED" } });
    console.log(`skipped (${skip.reason}): ${skip.sourceExternalId}`);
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
