import { prisma, type Prisma } from "@istanbul-guide/db";
import { slugify } from "@istanbul-guide/shared";

// Third and (for now) final manual curation pass over the raw_listings
// queue — same discipline as batch 1/2: ANTHROPIC_API_KEY still isn't
// funded, so this stands in by hand for the Writer/Translation/SEO agents,
// using only facts present in each source's own payload plus general
// public knowledge of well-known artists (never inventing a specific
// claim about the show itself beyond venue/date/price from the source).
//
// Bubilet's raw startAt/endAt are genuine UTC timestamps (verified: 18:00
// UTC → 21:00 Istanbul local is a normal evening showtime, unlike 18:00
// local which would be unusually early for a pop concert) — converted
// properly to +03:00 here, not just relabeled.
//
// Today is 2026-07-27 (see system date) — several remaining raw listings
// dated 2026-07-25 have already passed; see the skip list below for why
// each of the 10 excluded items didn't make this batch.

const SITE_BASE_URL = process.env.SITE_BASE_URL ?? "http://localhost:3000";

interface ManualEvent {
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
    sourceExternalId: "https://www.bubilet.com.tr/istanbul/etkinlik/goksel-konseri",
    sourceUrl: "https://www.bubilet.com.tr/istanbul/etkinlik/goksel-konseri",
    ticketUrl: "https://www.bubilet.com.tr/istanbul/etkinlik/goksel-konseri",
    categorySlug: "concerts",
    districtSlug: "sisli",
    startAt: "2026-08-11T21:00:00+03:00",
    endAt: "2026-08-11T22:30:00+03:00",
    tags: ["live-music", "outdoor"],
    en: {
      name: "Göksel — Rüyaların İşi Tour",
      description:
        "Turkish pop vocalist Göksel brings her \"Rüyaların İşi\" (The Business of Dreams) tour to Harbiye's open-air stage on August 11, known for a powerful vocal style built across two decades of chart-topping singles.",
      metaTitle: "Göksel Live, Harbiye Open Air Theatre",
      metaDescription: "Turkish pop vocalist Göksel performs at Harbiye Open Air Theatre, Istanbul, August 11.",
      keywords: ["Goksel Istanbul", "Harbiye Open Air Theatre", "Turkish pop concert"],
    },
    tr: {
      name: "Göksel — Rüyaların İşi Turnesi",
      description:
        "Güçlü vokaliyle tanınan pop şarkıcısı Göksel, \"Rüyaların İşi\" turnesini 11 Ağustos'ta Harbiye açık hava sahnesine taşıyor; iki on yılı aşkın süredir listelerin zirvesindeki şarkılarıyla tanınıyor.",
      metaTitle: "Göksel — Harbiye Açık Hava Sahnesi",
      metaDescription: "Göksel, 11 Ağustos'ta Harbiye açık hava sahnesinde sahne alıyor.",
      keywords: ["Göksel İstanbul", "Harbiye açık hava", "Türk pop konseri"],
    },
  },
  {
    sourceExternalId: "https://www.bubilet.com.tr/istanbul/etkinlik/lp-konseri-",
    sourceUrl: "https://www.bubilet.com.tr/istanbul/etkinlik/lp-konseri-",
    ticketUrl: "https://www.bubilet.com.tr/istanbul/etkinlik/lp-konseri-",
    categorySlug: "concerts",
    districtSlug: "sisli",
    startAt: "2026-08-14T22:00:00+03:00",
    endAt: "2026-08-14T23:30:00+03:00",
    tags: ["live-music", "outdoor"],
    en: {
      name: "LP Konseri",
      description:
        "American singer-songwriter LP, known internationally for the ukulele-driven hit \"Lost on You,\" performs at KüçükÇiftlik Park on August 14.",
      metaTitle: "LP Live at KüçükÇiftlik Park, Istanbul",
      metaDescription: "American singer-songwriter LP performs at KüçükÇiftlik Park, Istanbul, August 14.",
      keywords: ["LP Istanbul", "KucukCiftlik Park", "Lost on You"],
    },
    tr: {
      name: "LP Konseri",
      description:
        "Ukulele eşliğindeki \"Lost on You\" hitiyle uluslararası çapta tanınan Amerikalı şarkıcı-söz yazarı LP, 14 Ağustos'ta KüçükÇiftlik Park'ta sahne alıyor.",
      metaTitle: "LP — KüçükÇiftlik Park, İstanbul",
      metaDescription: "LP, 14 Ağustos'ta KüçükÇiftlik Park'ta sahne alıyor.",
      keywords: ["LP İstanbul", "KüçükÇiftlik Park", "Lost on You"],
    },
  },
  {
    sourceExternalId: "https://www.bubilet.com.tr/istanbul/etkinlik/ata-demirer-gazinosu",
    sourceUrl: "https://www.bubilet.com.tr/istanbul/etkinlik/ata-demirer-gazinosu",
    ticketUrl: "https://www.bubilet.com.tr/istanbul/etkinlik/ata-demirer-gazinosu",
    categorySlug: "comedy",
    districtSlug: "sisli",
    startAt: "2026-08-04T21:00:00+03:00",
    endAt: "2026-08-04T22:30:00+03:00",
    tags: ["live-music", "outdoor"],
    en: {
      name: "Ata Demirer Gazinosu",
      description:
        "Actor and comedian Ata Demirer brings his \"Gazinosu\" show — a blend of stand-up, live music, and cabaret-style variety in the classic Turkish gazino tradition — to Harbiye's open-air stage on August 4.",
      metaTitle: "Ata Demirer Gazinosu, Harbiye Open Air Theatre",
      metaDescription: "Ata Demirer's comedy-and-music variety show plays Harbiye Open Air Theatre, August 4.",
      keywords: ["Ata Demirer Istanbul", "Harbiye Open Air Theatre", "Turkish gazino show"],
    },
    tr: {
      name: "Ata Demirer Gazinosu",
      description:
        "Oyuncu ve komedyen Ata Demirer, klasik Türk gazino geleneğinde stand-up, canlı müzik ve varyete unsurlarını harmanlayan \"Gazinosu\" gösterisini 4 Ağustos'ta Harbiye açık hava sahnesine taşıyor.",
      metaTitle: "Ata Demirer Gazinosu — Harbiye Açık Hava",
      metaDescription: "Ata Demirer'in Gazinosu gösterisi, 4 Ağustos'ta Harbiye açık hava sahnesinde.",
      keywords: ["Ata Demirer İstanbul", "Harbiye açık hava", "gazino gösterisi"],
    },
  },
  {
    sourceExternalId: "https://www.bubilet.com.tr/istanbul/etkinlik/hakan-altun-konseri-",
    sourceUrl: "https://www.bubilet.com.tr/istanbul/etkinlik/hakan-altun-konseri-",
    ticketUrl: "https://www.bubilet.com.tr/istanbul/etkinlik/hakan-altun-konseri-",
    categorySlug: "concerts",
    districtSlug: "sisli",
    startAt: "2026-10-31T21:00:00+03:00",
    endAt: "2026-10-31T22:30:00+03:00",
    tags: ["live-music", "outdoor"],
    en: {
      name: "Hakan Altun",
      description:
        "Pop singer Hakan Altun, a fixture of Turkish pop since the 1990s known for romantic ballads, performs at Harbiye's open-air stage on October 31.",
      metaTitle: "Hakan Altun Live, Harbiye Open Air Theatre",
      metaDescription: "Pop singer Hakan Altun performs at Harbiye Open Air Theatre, Istanbul, October 31.",
      keywords: ["Hakan Altun Istanbul", "Harbiye Open Air Theatre", "Turkish pop concert"],
    },
    tr: {
      name: "Hakan Altun",
      description:
        "1990'lardan bu yana Türk pop müziğinin romantik baladlarıyla tanınan isimlerinden pop şarkıcısı Hakan Altun, 31 Ekim'de Harbiye açık hava sahnesinde sahne alıyor.",
      metaTitle: "Hakan Altun — Harbiye Açık Hava Sahnesi",
      metaDescription: "Hakan Altun, 31 Ekim'de Harbiye açık hava sahnesinde sahne alıyor.",
      keywords: ["Hakan Altun İstanbul", "Harbiye açık hava", "Türk pop konseri"],
    },
  },
  {
    sourceExternalId:
      "https://www.bubilet.com.tr/istanbul/etkinlik/candan-ercetin-dogu-bati-senfonisi-rengahenk-konser",
    sourceUrl:
      "https://www.bubilet.com.tr/istanbul/etkinlik/candan-ercetin-dogu-bati-senfonisi-rengahenk-konser",
    ticketUrl:
      "https://www.bubilet.com.tr/istanbul/etkinlik/candan-ercetin-dogu-bati-senfonisi-rengahenk-konser",
    categorySlug: "concerts",
    districtSlug: "sisli",
    startAt: "2026-09-08T21:00:00+03:00",
    endAt: "2026-09-08T22:30:00+03:00",
    tags: ["live-music", "outdoor"],
    en: {
      name: "Candan Erçetin — Doğu Batı Senfonisi",
      description:
        "Singer Candan Erçetin performs \"Doğu Batı Senfonisi\" (East-West Symphony) at Harbiye's open-air stage on September 8, an orchestral reworking of her catalogue blending Eastern and Western musical traditions.",
      metaTitle: "Candan Erçetin: Doğu Batı Senfonisi, Harbiye",
      metaDescription: "Candan Erçetin performs Doğu Batı Senfonisi at Harbiye Open Air Theatre, September 8.",
      keywords: ["Candan Ercetin Istanbul", "Harbiye Open Air Theatre", "Dogu Bati Senfonisi"],
    },
    tr: {
      name: "Candan Erçetin — Doğu Batı Senfonisi",
      description:
        "Şarkıcı Candan Erçetin, 8 Eylül'de Harbiye açık hava sahnesinde \"Doğu Batı Senfonisi\"ni seslendiriyor; repertuvarını Doğu ve Batı müzik geleneklerini harmanlayan orkestral bir düzenlemeyle yeniden yorumluyor.",
      metaTitle: "Candan Erçetin: Doğu Batı Senfonisi — Harbiye",
      metaDescription: "Candan Erçetin, 8 Eylül'de Harbiye açık hava sahnesinde Doğu Batı Senfonisi'ni seslendiriyor.",
      keywords: ["Candan Erçetin İstanbul", "Harbiye açık hava", "Doğu Batı Senfonisi"],
    },
  },
  {
    sourceExternalId: "https://www.bubilet.com.tr/istanbul/etkinlik/nil-karaibrahimgil-senfonil",
    sourceUrl: "https://www.bubilet.com.tr/istanbul/etkinlik/nil-karaibrahimgil-senfonil",
    ticketUrl: "https://www.bubilet.com.tr/istanbul/etkinlik/nil-karaibrahimgil-senfonil",
    categorySlug: "concerts",
    districtSlug: "besiktas",
    startAt: "2026-11-20T21:00:00+03:00",
    endAt: "2026-11-20T22:30:00+03:00",
    tags: ["live-music", "indoor"],
    en: {
      name: "Nil Karaibrahimgil — Senfonil",
      description:
        "Singer-songwriter Nil Karaibrahimgil performs \"Senfonil,\" an orchestral reimagining of her catalogue, at Zorlu PSM on November 20.",
      metaTitle: "Nil Karaibrahimgil: Senfonil, Zorlu PSM",
      metaDescription: "Nil Karaibrahimgil performs her orchestral Senfonil program at Zorlu PSM, November 20.",
      keywords: ["Nil Karaibrahimgil Istanbul", "Zorlu PSM", "Senfonil"],
    },
    tr: {
      name: "Nil Karaibrahimgil — Senfonil",
      description:
        "Şarkıcı-söz yazarı Nil Karaibrahimgil, 20 Kasım'da Zorlu PSM'de repertuvarının orkestral bir yeniden yorumu olan \"Senfonil\"i seslendiriyor.",
      metaTitle: "Nil Karaibrahimgil: Senfonil — Zorlu PSM",
      metaDescription: "Nil Karaibrahimgil, 20 Kasım'da Zorlu PSM'de Senfonil'i seslendiriyor.",
      keywords: ["Nil Karaibrahimgil İstanbul", "Zorlu PSM", "Senfonil"],
    },
  },
  {
    sourceExternalId: "https://www.bubilet.com.tr/istanbul/etkinlik/-gokhan-turkmen-konseri-",
    sourceUrl: "https://www.bubilet.com.tr/istanbul/etkinlik/-gokhan-turkmen-konseri-",
    ticketUrl: "https://www.bubilet.com.tr/istanbul/etkinlik/-gokhan-turkmen-konseri-",
    categorySlug: "concerts",
    districtSlug: "sisli",
    startAt: "2026-08-12T21:00:00+03:00",
    endAt: "2026-08-12T22:30:00+03:00",
    tags: ["live-music", "outdoor"],
    en: {
      name: "Gökhan Türkmen Konseri",
      description:
        "Singer-songwriter Gökhan Türkmen, known for blending pop with rock instrumentation, performs at Harbiye's open-air stage on August 12.",
      metaTitle: "Gökhan Türkmen Live, Harbiye Open Air Theatre",
      metaDescription: "Gökhan Türkmen performs at Harbiye Open Air Theatre, Istanbul, August 12.",
      keywords: ["Gokhan Turkmen Istanbul", "Harbiye Open Air Theatre", "Turkish pop rock"],
    },
    tr: {
      name: "Gökhan Türkmen Konseri",
      description:
        "Pop'u rock enstrümantasyonuyla harmanlamasıyla tanınan şarkıcı-söz yazarı Gökhan Türkmen, 12 Ağustos'ta Harbiye açık hava sahnesinde sahne alıyor.",
      metaTitle: "Gökhan Türkmen — Harbiye Açık Hava Sahnesi",
      metaDescription: "Gökhan Türkmen, 12 Ağustos'ta Harbiye açık hava sahnesinde sahne alıyor.",
      keywords: ["Gökhan Türkmen İstanbul", "Harbiye açık hava", "pop rock"],
    },
  },
  {
    sourceExternalId: "https://www.bubilet.com.tr/istanbul/etkinlik/acik-mutfak-aile-arasinda",
    sourceUrl: "https://www.bubilet.com.tr/istanbul/etkinlik/acik-mutfak-aile-arasinda",
    ticketUrl: "https://www.bubilet.com.tr/istanbul/etkinlik/acik-mutfak-aile-arasinda",
    categorySlug: "family-activities",
    districtSlug: "atasehir",
    startAt: "2026-09-05T20:00:00+03:00",
    endAt: "2026-09-05T21:30:00+03:00",
    tags: ["family-friendly", "indoor"],
    en: {
      name: "Açık Mutfak — Aile Arasında",
      description:
        "The live cooking-show format Açık Mutfak (\"Open Kitchen\") brings its family-themed edition to Ataşehir on September 5, pairing on-stage cooking with an audience-facing, family-oriented format.",
      metaTitle: "Açık Mutfak: Aile Arasında, Ataşehir",
      metaDescription: "The Açık Mutfak live cooking show plays its family edition in Ataşehir, September 5.",
      keywords: ["Acik Mutfak Istanbul", "Atasehir family event", "live cooking show"],
    },
    tr: {
      name: "Açık Mutfak — Aile Arasında",
      description:
        "Canlı mutfak şovu formatı Açık Mutfak, \"Aile Arasında\" temalı edisyonunu 5 Eylül'de Ataşehir'e taşıyor; sahne üzerinde yemek pişirmeyi izleyiciyle buluşan, aile odaklı bir formatla birleştiriyor.",
      metaTitle: "Açık Mutfak: Aile Arasında — Ataşehir",
      metaDescription: "Açık Mutfak'ın aile temalı edisyonu, 5 Eylül'de Ataşehir'de.",
      keywords: ["Açık Mutfak İstanbul", "Ataşehir aile etkinliği", "canlı mutfak şovu"],
    },
  },
  {
    sourceExternalId: "https://www.bubilet.com.tr/istanbul/etkinlik/sertaberener-konseri-",
    sourceUrl: "https://www.bubilet.com.tr/istanbul/etkinlik/sertaberener-konseri-",
    ticketUrl: "https://www.bubilet.com.tr/istanbul/etkinlik/sertaberener-konseri-",
    categorySlug: "concerts",
    districtSlug: "sisli",
    startAt: "2026-09-04T21:00:00+03:00",
    endAt: "2026-09-04T22:30:00+03:00",
    tags: ["live-music", "outdoor"],
    en: {
      name: "Sertab Erener Konseri",
      description: "Eurovision Song Contest winner Sertab Erener performs at Harbiye's open-air stage on September 4.",
      metaTitle: "Sertab Erener Live, Harbiye Open Air Theatre",
      metaDescription: "Eurovision winner Sertab Erener performs at Harbiye Open Air Theatre, September 4.",
      keywords: ["Sertab Erener Istanbul", "Harbiye Open Air Theatre", "Eurovision winner"],
    },
    tr: {
      name: "Sertab Erener Konseri",
      description: "Eurovision Şarkı Yarışması galibi Sertab Erener, 4 Eylül'de Harbiye açık hava sahnesinde sahne alıyor.",
      metaTitle: "Sertab Erener — Harbiye Açık Hava Sahnesi",
      metaDescription: "Sertab Erener, 4 Eylül'de Harbiye açık hava sahnesinde sahne alıyor.",
      keywords: ["Sertab Erener İstanbul", "Harbiye açık hava", "Eurovision galibi"],
    },
  },
  {
    sourceExternalId: "https://www.bubilet.com.tr/istanbul/etkinlik/--yasar-konseri-",
    sourceUrl: "https://www.bubilet.com.tr/istanbul/etkinlik/--yasar-konseri-",
    ticketUrl: "https://www.bubilet.com.tr/istanbul/etkinlik/--yasar-konseri-",
    categorySlug: "concerts",
    districtSlug: "sisli",
    startAt: "2026-08-01T21:00:00+03:00",
    endAt: "2026-08-01T22:30:00+03:00",
    tags: ["live-music", "outdoor"],
    en: {
      name: "Yaşar Konseri",
      description:
        "Pop singer Yaşar, known for radio-friendly hits across a career spanning two decades, performs at Harbiye's open-air stage on August 1.",
      metaTitle: "Yaşar Live, Harbiye Open Air Theatre",
      metaDescription: "Pop singer Yaşar performs at Harbiye Open Air Theatre, Istanbul, August 1.",
      keywords: ["Yasar Istanbul", "Harbiye Open Air Theatre", "Turkish pop concert"],
    },
    tr: {
      name: "Yaşar Konseri",
      description:
        "İki on yılı aşkın kariyerinde radyo hitleriyle tanınan pop şarkıcısı Yaşar, 1 Ağustos'ta Harbiye açık hava sahnesinde sahne alıyor.",
      metaTitle: "Yaşar — Harbiye Açık Hava Sahnesi",
      metaDescription: "Yaşar, 1 Ağustos'ta Harbiye açık hava sahnesinde sahne alıyor.",
      keywords: ["Yaşar İstanbul", "Harbiye açık hava", "Türk pop konseri"],
    },
  },
  {
    sourceExternalId: "https://www.bubilet.com.tr/istanbul/etkinlik/mario-frangoulis-yeni-yil-konseri",
    sourceUrl: "https://www.bubilet.com.tr/istanbul/etkinlik/mario-frangoulis-yeni-yil-konseri",
    ticketUrl: "https://www.bubilet.com.tr/istanbul/etkinlik/mario-frangoulis-yeni-yil-konseri",
    categorySlug: "concerts",
    districtSlug: "besiktas",
    startAt: "2027-01-07T21:00:00+03:00",
    endAt: "2027-01-07T22:30:00+03:00",
    tags: ["live-music", "indoor"],
    en: {
      name: "Mario Frangoulis: Yeni Yıl Konseri",
      description:
        "Greek crossover tenor Mario Frangoulis rings in the new year with a concert at Zorlu PSM on January 7, 2027, blending classical vocal technique with popular repertoire.",
      metaTitle: "Mario Frangoulis: New Year Concert, Zorlu PSM",
      metaDescription: "Greek tenor Mario Frangoulis performs a New Year concert at Zorlu PSM, January 7, 2027.",
      keywords: ["Mario Frangoulis Istanbul", "Zorlu PSM", "New Year concert"],
    },
    tr: {
      name: "Mario Frangoulis: Yeni Yıl Konseri",
      description:
        "Yunan crossover tenor Mario Frangoulis, 7 Ocak 2027'de Zorlu PSM'deki konseriyle yeni yılı karşılıyor; klasik vokal tekniğini popüler repertuvarla harmanlıyor.",
      metaTitle: "Mario Frangoulis: Yeni Yıl Konseri — Zorlu PSM",
      metaDescription: "Mario Frangoulis, 7 Ocak 2027'de Zorlu PSM'de yeni yıl konseri veriyor.",
      keywords: ["Mario Frangoulis İstanbul", "Zorlu PSM", "yeni yıl konseri"],
    },
  },
];

// Raw listings confirmed not usable — see header. Marked PROCESSED so the
// queue reflects a real decision rather than sitting indefinitely.
const NOT_AN_EVENT: Array<{ sourceExternalId: string; reason: string }> = [
  { sourceExternalId: "https://www.bubilet.com.tr/istanbul/etkinlik/-hande-yener-konseri", reason: "event date (Jul 25) already passed" },
  { sourceExternalId: "https://www.bubilet.com.tr/istanbul/etkinlik/dedubluman-konseri", reason: "event date (Jul 25) already passed" },
  { sourceExternalId: "https://www.bubilet.com.tr/istanbul/etkinlik/-gokhan-turkmen", reason: "event date (Jul 25) already passed" },
  { sourceExternalId: "https://www.bubilet.com.tr/istanbul/etkinlik/mabel-matiz-konseri-", reason: "event date (Jul 25) already passed" },
  { sourceExternalId: "https://bugece.co/en/events/script-or-klein-phonix-07-25-26--dbb123d7", reason: "event date (Jul 25) already passed" },
  { sourceExternalId: "https://bugece.co/en/events/keep-hush-x-underdog-takeover-07-25-26--6eabfdcb", reason: "event date (Jul 25) already passed" },
  { sourceExternalId: "https://bugece.co/en/events/sunset-session-by-enhype-and-barboat-07-25-26--98e76155", reason: "event date (Jul 25) already passed" },
  { sourceExternalId: "https://www.bubilet.com.tr/istanbul/etkinlik/melike-sahin-konseri-", reason: "event date is today, too close to risk publishing" },
  { sourceExternalId: "https://www.bubilet.com.tr/istanbul/etkinlik/amr-diab-konseri", reason: "duplicate of Amr Diab event already published from bugece" },
  { sourceExternalId: "https://bugece.co/en/events/the-blaze-dj-set-10-07-26--45c9b400", reason: "ambiguous duplicate of the already-published Istanbul-dated Blaze listing" },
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
  const bubilet = await prisma.source.findUniqueOrThrow({ where: { slug: "bubilet" } });

  for (const ev of EVENTS) {
    const [category, district, tags, rawListing] = await Promise.all([
      prisma.category.findUniqueOrThrow({ where: { slug: ev.categorySlug } }),
      ev.districtSlug ? prisma.district.findUnique({ where: { slug: ev.districtSlug } }) : Promise.resolve(null),
      ev.tags.length ? prisma.tag.findMany({ where: { slug: { in: ev.tags } } }) : Promise.resolve([]),
      prisma.rawListing.findFirstOrThrow({ where: { sourceExternalId: ev.sourceExternalId } }),
    ]);

    const enSlug = slugify(ev.en.name);
    const trSlug = slugify(ev.tr.name);

    const event = await prisma.event.create({
      data: {
        sourceId: bubilet.id,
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
        sourceId: bubilet.id,
        rawListingId: rawListing.id,
        sourceExternalId: ev.sourceExternalId,
        sourceUrl: ev.sourceUrl,
        priority: bubilet.priority,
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
          note: "Manually curated by Claude in chat — see packages/ai-agents/scripts/manual-publish-2026-07-25-batch3.ts header.",
        },
      },
    });

    await prisma.reviewQueueItem.create({
      data: {
        entityType: "event",
        entityId: event.id,
        reason: "manually curated batch 3, pending owner review before publish (no ANTHROPIC_API_KEY funded yet)",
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
