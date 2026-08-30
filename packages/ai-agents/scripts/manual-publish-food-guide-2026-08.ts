import { prisma } from "@istanbul-guide/db";
import { slugify } from "@istanbul-guide/shared";

// Manual curation from the site owner's personal Google My Maps list
// ("Стамбул для друзей: места и еда") plus two companion PDF guides,
// originally drafted with ChatGPT. Every place below was independently
// re-verified via real web search before being added — see the two
// verification agent runs from 2026-08-06/07. Two candidates from that
// list were dropped: "Ostre" (no independent evidence it exists),
// "Meşhur Taksim Pilav & Döner" and "Karaköy Künefe" (only weak,
// unconfirmed address evidence). "Pandeli" and "Çiya Sofrası" were
// already in the DB from the earlier manual-publish-restaurants.ts batch.

const SITE_BASE_URL = process.env.SITE_BASE_URL ?? "https://istanbul-guide-delta.vercel.app";

interface ManualPlace {
  districtSlug: string;
  priceTier: "BUDGET" | "MODERATE" | "EXPENSIVE";
  tags: string[];
  addressText?: string;
  en: { name: string; description: string; metaTitle: string; metaDescription: string; keywords: string[] };
  tr: { name: string; description: string; metaTitle: string; metaDescription: string; keywords: string[] };
}

const PLACES: ManualPlace[] = [
  {
    districtSlug: "fatih",
    priceTier: "MODERATE",
    tags: ["turkish-cuisine", "tourist-friendly"],
    addressText: "Tevfikhane Sk. No:2, Sultanahmet/Fatih",
    en: {
      name: "Seven Hills Restaurant",
      description:
        "A rooftop restaurant in Sultanahmet serving Turkish breakfast and seafood-forward dishes, with panoramic views over Hagia Sophia, the Blue Mosque, and the Sea of Marmara.",
      metaTitle: "Seven Hills Restaurant — Rooftop Views, Sultanahmet",
      metaDescription: "Seven Hills Restaurant: Turkish breakfast and seafood on a Sultanahmet rooftop with views of Hagia Sophia.",
      keywords: ["Seven Hills Restaurant", "Sultanahmet restaurant", "Istanbul rooftop restaurant"],
    },
    tr: {
      name: "Seven Hills Restaurant",
      description:
        "Sultanahmet'te, Ayasofya, Sultanahmet Camii ve Marmara Denizi manzarasına bakan bir çatı katı restoranı; Türk kahvaltısı ve deniz ürünleri ağırlıklı yemekler sunuyor.",
      metaTitle: "Seven Hills Restaurant — Sultanahmet'te Çatı Manzarası",
      metaDescription: "Seven Hills Restaurant: Sultanahmet'te çatı katında Türk kahvaltısı ve deniz ürünleri.",
      keywords: ["Seven Hills Restaurant", "Sultanahmet restoran", "çatı katı İstanbul"],
    },
  },
  {
    districtSlug: "beyoglu",
    priceTier: "MODERATE",
    tags: ["authentic", "turkish-cuisine"],
    addressText: "Kemankeş Karamustafa Paşa Mah., Mumhane Cad., Karaköy/Beyoğlu",
    en: {
      name: "Namlı Gurme",
      description:
        "A long-running gourmet delicatessen in Karaköy known for its cheese and charcuterie counter and a popular weekend breakfast spread, with several branches across the city.",
      metaTitle: "Namlı Gurme — Karaköy Deli & Breakfast",
      metaDescription: "Namlı Gurme: a Karaköy gourmet deli known for cheese, charcuterie, and weekend breakfast.",
      keywords: ["Namlı Gurme", "Karaköy restaurant", "Istanbul breakfast"],
    },
    tr: {
      name: "Namlı Gurme",
      description:
        "Karaköy'de uzun yıllardır hizmet veren bu şarküteri, peynir ve şarküteri tezgahı ile hafta sonu kahvaltı tabağıyla tanınıyor; şehrin farklı yerlerinde şubeleri bulunuyor.",
      metaTitle: "Namlı Gurme — Karaköy Şarküteri ve Kahvaltı",
      metaDescription: "Namlı Gurme: Karaköy'de peynir, şarküteri ve hafta sonu kahvaltısıyla bilinen bir mekan.",
      keywords: ["Namlı Gurme", "Karaköy restoran", "İstanbul kahvaltı"],
    },
  },
  {
    districtSlug: "sariyer",
    priceTier: "MODERATE",
    tags: ["turkish-cuisine"],
    addressText: "Sakıp Sabancı Cad. No:46, Emirgan/Sarıyer",
    en: {
      name: "Emirgan Sütiş",
      description:
        "A Bosphorus-front branch of the Sütiş chain in Emirgan, open long hours and known for its large traditional Turkish breakfast spread and classic milk-based desserts.",
      metaTitle: "Emirgan Sütiş — Bosphorus Breakfast, Emirgan",
      metaDescription: "Emirgan Sütiş: a Bosphorus-front breakfast spot known for a large Turkish breakfast spread and milk desserts.",
      keywords: ["Emirgan Sütiş", "Emirgan restaurant", "Bosphorus breakfast Istanbul"],
    },
    tr: {
      name: "Emirgan Sütiş",
      description:
        "Emirgan'da Boğaz kıyısında yer alan Sütiş şubesi, uzun açılış saatleri ile geniş bir geleneksel Türk kahvaltısı ve klasik sütlü tatlılarıyla tanınıyor.",
      metaTitle: "Emirgan Sütiş — Boğaz Kıyısında Kahvaltı",
      metaDescription: "Emirgan Sütiş: Boğaz kıyısında geniş Türk kahvaltısı ve sütlü tatlılarıyla bilinen bir mekan.",
      keywords: ["Emirgan Sütiş", "Emirgan restoran", "Boğaz kahvaltı"],
    },
  },
  {
    districtSlug: "sisli",
    priceTier: "MODERATE",
    tags: ["authentic", "turkish-cuisine"],
    addressText: "Valikonağı Cad., Akkavak Sok. No:38/B, Nişantaşı/Şişli",
    en: {
      name: "Tatbak",
      description:
        "A Nişantaşı kebab house running since 1960, holding a Michelin Guide Bib Gourmand for its Gaziantep-style lahmacun, içli köfte, and lamb kebabs.",
      metaTitle: "Tatbak — Michelin Bib Gourmand, Nişantaşı Since 1960",
      metaDescription: "Tatbak: a Nişantaşı kebab house since 1960, holding a Michelin Bib Gourmand for its lahmacun and kebabs.",
      keywords: ["Tatbak Istanbul", "Nişantaşı restaurant", "Michelin Bib Gourmand Istanbul"],
    },
    tr: {
      name: "Tatbak",
      description:
        "1960'tan beri Nişantaşı'nda hizmet veren bu kebapçı, Gaziantep usulü lahmacunu, içli köftesi ve kuzu kebaplarıyla Michelin Rehberi'nden Bib Gourmand ödülü almış durumda.",
      metaTitle: "Tatbak — 1960'tan Beri Nişantaşı'nda Michelin Bib Gourmand",
      metaDescription: "Tatbak: Nişantaşı'nda 1960'tan beri hizmet veren, Michelin Bib Gourmand ödüllü kebapçı.",
      keywords: ["Tatbak İstanbul", "Nişantaşı restoran", "Michelin Bib Gourmand"],
    },
  },
  {
    districtSlug: "beyoglu",
    priceTier: "MODERATE",
    tags: ["seafood", "authentic"],
    addressText: "İstiklal Cd. No:231, Şahkulu Mah./Beyoğlu",
    en: {
      name: "Eleos Beyoğlu",
      description:
        "A second-floor Greek meyhane on İstiklal Caddesi specializing in fresh seafood and meze priced by weight, recommended in the Michelin Guide.",
      metaTitle: "Eleos Beyoğlu — Greek Meyhane on İstiklal",
      metaDescription: "Eleos Beyoğlu: a Michelin-recommended Greek meyhane on İstiklal Caddesi, known for fresh seafood and meze.",
      keywords: ["Eleos Beyoğlu", "İstiklal restaurant", "meyhane Istanbul"],
    },
    tr: {
      name: "Eleos Beyoğlu",
      description:
        "İstiklal Caddesi'nde ikinci katta yer alan bu Rum meyhanesi, ağırlığına göre fiyatlandırılan taze balık ve mezeleriyle tanınıyor; Michelin Rehberi'nde tavsiye ediliyor.",
      metaTitle: "Eleos Beyoğlu — İstiklal'de Rum Meyhanesi",
      metaDescription: "Eleos Beyoğlu: İstiklal Caddesi'nde taze balık ve mezeleriyle tanınan, Michelin tavsiyeli meyhane.",
      keywords: ["Eleos Beyoğlu", "İstiklal restoran", "meyhane İstanbul"],
    },
  },
  {
    districtSlug: "beyoglu",
    priceTier: "EXPENSIVE",
    tags: ["turkish-cuisine", "fine-dining"],
    addressText: "Galataport, Karaköy/Beyoğlu",
    en: {
      name: "Liman",
      description:
        "A modern Turkish restaurant at Galataport in Karaköy, listed in the Michelin Guide, reworking classic dishes like lahmacun and pide with a Bosphorus-view terrace.",
      metaTitle: "Liman — Modern Turkish at Galataport, Karaköy",
      metaDescription: "Liman: a Michelin-listed modern Turkish restaurant at Galataport with a Bosphorus-view terrace.",
      keywords: ["Liman Istanbul", "Galataport restaurant", "Karaköy restaurant"],
    },
    tr: {
      name: "Liman",
      description:
        "Karaköy'deki Galataport'ta yer alan bu modern Türk restoranı, lahmacun ve pide gibi klasik yemekleri yeniden yorumluyor; Michelin Rehberi'nde yer alıyor.",
      metaTitle: "Liman — Galataport'ta Modern Türk Mutfağı",
      metaDescription: "Liman: Galataport'ta, Boğaz manzaralı terasıyla Michelin listesinde yer alan modern Türk restoranı.",
      keywords: ["Liman İstanbul", "Galataport restoran", "Karaköy restoran"],
    },
  },
  {
    districtSlug: "sisli",
    priceTier: "MODERATE",
    tags: [],
    addressText: "Nişantaşı/Şişli",
    en: {
      name: "Molen Cafe",
      description: "A bakery-café in Nişantaşı serving sandwiches, croissants, and coffee in a relaxed daytime setting.",
      metaTitle: "Molen Cafe — Bakery-Café, Nişantaşı",
      metaDescription: "Molen Cafe: a Nişantaşı bakery-café known for sandwiches, croissants, and coffee.",
      keywords: ["Molen Cafe", "Nişantaşı cafe", "Istanbul bakery"],
    },
    tr: {
      name: "Molen Cafe",
      description: "Nişantaşı'nda yer alan bu fırın-kafe, sakin bir gündüz ortamında sandviç, kruvasan ve kahve sunuyor.",
      metaTitle: "Molen Cafe — Nişantaşı'da Fırın-Kafe",
      metaDescription: "Molen Cafe: Nişantaşı'da sandviç, kruvasan ve kahvesiyle bilinen bir fırın-kafe.",
      keywords: ["Molen Cafe", "Nişantaşı kafe", "İstanbul fırın"],
    },
  },
  {
    districtSlug: "beyoglu",
    priceTier: "MODERATE",
    tags: ["specialty-coffee", "roastery"],
    addressText: "İstiklal Cd. No:87, Beyoğlu",
    en: {
      name: "Roastory Coffee",
      description:
        "A large multi-floor specialty coffee roastery on İstiklal Caddesi, serving coffee and desserts across several floors of seating.",
      metaTitle: "Roastory Coffee — Specialty Roastery on İstiklal",
      metaDescription: "Roastory Coffee: a multi-floor specialty coffee roastery and café on İstiklal Caddesi.",
      keywords: ["Roastory Coffee", "İstiklal cafe", "Istanbul specialty coffee"],
    },
    tr: {
      name: "Roastory Coffee",
      description:
        "İstiklal Caddesi üzerinde birden fazla katı olan büyük bir özel kahve kavurma mekanı; farklı katlarda kahve ve tatlı servisi yapıyor.",
      metaTitle: "Roastory Coffee — İstiklal'de Özel Kahve Kavurma",
      metaDescription: "Roastory Coffee: İstiklal Caddesi'nde çok katlı özel kahve kavurma ve kafe mekanı.",
      keywords: ["Roastory Coffee", "İstiklal kafe", "İstanbul özel kahve"],
    },
  },
  {
    districtSlug: "sisli",
    priceTier: "BUDGET",
    tags: ["authentic"],
    addressText: "Halaskargazi Cd., Tavukçu Fethi Sk. No:28/B, Osmanbey/Şişli",
    en: {
      name: "Mahir Lokantası",
      description:
        "A family-run Osmanbey lokanta holding a Michelin Guide Bib Gourmand, best known for its lahmacun and boiled içli köfte.",
      metaTitle: "Mahir Lokantası — Michelin Bib Gourmand, Osmanbey",
      metaDescription: "Mahir Lokantası: a family-run Osmanbey lokanta with a Michelin Bib Gourmand for its lahmacun.",
      keywords: ["Mahir Lokantası", "Osmanbey restaurant", "Michelin Bib Gourmand Istanbul"],
    },
    tr: {
      name: "Mahir Lokantası",
      description:
        "Osmanbey'de aile işletmesi olan bu lokanta, Michelin Rehberi'nden Bib Gourmand ödülü almış durumda; en çok lahmacun ve haşlama içli köftesiyle biliniyor.",
      metaTitle: "Mahir Lokantası — Osmanbey'de Michelin Bib Gourmand",
      metaDescription: "Mahir Lokantası: Osmanbey'de aile işletmesi, Michelin Bib Gourmand ödüllü lokanta.",
      keywords: ["Mahir Lokantası", "Osmanbey restoran", "Michelin Bib Gourmand"],
    },
  },
  {
    districtSlug: "fatih",
    priceTier: "BUDGET",
    tags: ["authentic", "turkish-cuisine"],
    addressText: "Hocapaşa Sok., Sirkeci/Fatih",
    en: {
      name: "Meşhur Filibe Köftecisi",
      description:
        "A historic köfte house in Sirkeci operating since 1893, now run by the fifth generation of the founding family with a simple menu of grilled meatballs, piyaz, and ayran.",
      metaTitle: "Meşhur Filibe Köftecisi — Sirkeci Köfte Since 1893",
      metaDescription: "Meşhur Filibe Köftecisi: a Sirkeci köfte house since 1893, run by the founder's fifth generation.",
      keywords: ["Meşhur Filibe Köftecisi", "Sirkeci restaurant", "historic Istanbul köfte"],
    },
    tr: {
      name: "Meşhur Filibe Köftecisi",
      description:
        "1893'ten beri Sirkeci'de hizmet veren bu tarihi köfteci, kurucu ailenin beşinci kuşağı tarafından işletiliyor; sade menüsünde ızgara köfte, piyaz ve ayran bulunuyor.",
      metaTitle: "Meşhur Filibe Köftecisi — 1893'ten Beri Sirkeci'de",
      metaDescription: "Meşhur Filibe Köftecisi: 1893'ten beri Sirkeci'de, beşinci kuşak tarafından işletilen köfteci.",
      keywords: ["Meşhur Filibe Köftecisi", "Sirkeci restoran", "tarihi köfteci İstanbul"],
    },
  },
  {
    districtSlug: "fatih",
    priceTier: "BUDGET",
    tags: ["authentic", "turkish-cuisine"],
    addressText: "Hocapaşa, Sirkeci/Fatih",
    en: {
      name: "Şehzade Çağ Kebap",
      description:
        "A no-frills Sirkeci kebab house dedicated to Erzurum-style cağ kebabı, horizontally spit-roasted lamb served with ezme and a short side menu.",
      metaTitle: "Şehzade Çağ Kebap — Erzurum-Style Cağ Kebabı, Sirkeci",
      metaDescription: "Şehzade Çağ Kebap: a Sirkeci kebab house specializing in Erzurum-style horizontal-spit cağ kebabı.",
      keywords: ["Şehzade Çağ Kebap", "Sirkeci restaurant", "cağ kebabı Istanbul"],
    },
    tr: {
      name: "Şehzade Çağ Kebap",
      description:
        "Sirkeci'deki bu sade kebapçı, Erzurum usulü yatay şişte pişirilen cağ kebabına odaklanıyor; yanında ezme ve kısa bir yan menü sunuyor.",
      metaTitle: "Şehzade Çağ Kebap — Sirkeci'de Erzurum Usulü Cağ Kebabı",
      metaDescription: "Şehzade Çağ Kebap: Sirkeci'de Erzurum usulü cağ kebabına odaklanan sade bir kebapçı.",
      keywords: ["Şehzade Çağ Kebap", "Sirkeci restoran", "cağ kebabı"],
    },
  },
  {
    districtSlug: "sisli",
    priceTier: "MODERATE",
    tags: ["authentic", "turkish-cuisine"],
    addressText: "Kurtuluş/Şişli",
    en: {
      name: "Adana Ocakbaşı",
      description:
        "A Kurtuluş ocakbaşı grill running since 1978, known for charcoal-grilled Adana kebab and eggplant kebab in a small, often fully booked dining room.",
      metaTitle: "Adana Ocakbaşı — Charcoal Grill, Kurtuluş Since 1978",
      metaDescription: "Adana Ocakbaşı: a Kurtuluş grill house since 1978, known for charcoal-grilled Adana kebab.",
      keywords: ["Adana Ocakbaşı", "Kurtuluş restaurant", "ocakbaşı Istanbul"],
    },
    tr: {
      name: "Adana Ocakbaşı",
      description:
        "1978'den beri Kurtuluş'ta hizmet veren bu ocakbaşı, közde pişen Adana kebabı ve patlıcan kebabıyla tanınıyor; küçük salonu genellikle dolu oluyor.",
      metaTitle: "Adana Ocakbaşı — 1978'den Beri Kurtuluş'ta",
      metaDescription: "Adana Ocakbaşı: 1978'den beri Kurtuluş'ta, Adana kebabıyla tanınan ocakbaşı.",
      keywords: ["Adana Ocakbaşı", "Kurtuluş restoran", "ocakbaşı"],
    },
  },
  {
    districtSlug: "besiktas",
    priceTier: "BUDGET",
    tags: ["authentic", "turkish-cuisine"],
    addressText: "Beşiktaş Çarşı, Beşiktaş",
    en: {
      name: "Karadeniz Döner Asım Usta",
      description:
        "A Beşiktaş döner institution running since 1973, wood-firing a beef-and-lamb Black Sea-style döner that reliably sells out by early afternoon.",
      metaTitle: "Karadeniz Döner Asım Usta — Beşiktaş Döner Since 1973",
      metaDescription: "Karadeniz Döner Asım Usta: a Beşiktaş döner spot since 1973, known for selling out daily.",
      keywords: ["Karadeniz Döner Asım Usta", "Beşiktaş restaurant", "döner Istanbul"],
    },
    tr: {
      name: "Karadeniz Döner Asım Usta",
      description:
        "1973'ten beri Beşiktaş Çarşı'da hizmet veren bu döner mekanı, odun ateşinde pişirdiği dana ve kuzu etli Karadeniz usulü döneriyle tanınıyor; genellikle öğleden sonra erken saatlerde tükeniyor.",
      metaTitle: "Karadeniz Döner Asım Usta — 1973'ten Beri Beşiktaş'ta",
      metaDescription: "Karadeniz Döner Asım Usta: 1973'ten beri Beşiktaş'ta hizmet veren, günlük tükenen döner mekanı.",
      keywords: ["Karadeniz Döner Asım Usta", "Beşiktaş restoran", "döner"],
    },
  },
  {
    districtSlug: "beyoglu",
    priceTier: "BUDGET",
    tags: ["authentic", "turkish-cuisine"],
    addressText: "İstiklal Cd., Büyükparmakkapı Sok. No:13, Beyoğlu",
    en: {
      name: "Nizam Pide",
      description:
        "A Beyoğlu institution near İstiklal Caddesi serving wood-fired Turkish pide and sütlaç rice pudding since the early 1980s, recognized as Turkey's first registered pide house.",
      metaTitle: "Nizam Pide — Turkey's First Registered Pide House",
      metaDescription: "Nizam Pide: a Beyoğlu pide house near İstiklal, recognized as Turkey's first registered pide restaurant.",
      keywords: ["Nizam Pide", "Beyoğlu restaurant", "pide Istanbul"],
    },
    tr: {
      name: "Nizam Pide",
      description:
        "İstiklal Caddesi yakınında yer alan bu mekan, 1980'lerin başından beri odun ateşinde pişen pide ve sütlaç sunuyor; Türkiye'nin ilk tescilli pidecisi olarak biliniyor.",
      metaTitle: "Nizam Pide — Türkiye'nin İlk Tescilli Pidecisi",
      metaDescription: "Nizam Pide: İstiklal yakınında, Türkiye'nin ilk tescilli pidecisi olarak bilinen mekan.",
      keywords: ["Nizam Pide", "Beyoğlu restoran", "pide İstanbul"],
    },
  },
  {
    districtSlug: "beyoglu",
    priceTier: "BUDGET",
    tags: ["authentic", "hidden-gem", "turkish-cuisine"],
    addressText: "Cihangir Mah., Ağa Hamamı Sok. No:4/A, Beyoğlu",
    en: {
      name: "Cihangir Mantıcısı",
      description:
        "A small, no-frills spot in Cihangir serving hand-rolled Turkish manti with yogurt-garlic and tomato sauces, popular for its intimate size and friendly service.",
      metaTitle: "Cihangir Mantıcısı — Hand-Rolled Manti, Cihangir",
      metaDescription: "Cihangir Mantıcısı: a small Cihangir spot serving hand-rolled Turkish manti dumplings.",
      keywords: ["Cihangir Mantıcısı", "Cihangir restaurant", "manti Istanbul"],
    },
    tr: {
      name: "Cihangir Mantıcısı",
      description:
        "Cihangir'de küçük ve sade bir mekan olan bu yer, yoğurtlu-sarımsaklı ve domates soslu el açması mantı sunuyor; samimi boyutu ve güler yüzlü servisiyle biliniyor.",
      metaTitle: "Cihangir Mantıcısı — Cihangir'de El Açması Mantı",
      metaDescription: "Cihangir Mantıcısı: Cihangir'de el açması mantı sunan küçük ve samimi bir mekan.",
      keywords: ["Cihangir Mantıcısı", "Cihangir restoran", "mantı İstanbul"],
    },
  },
  {
    districtSlug: "beyoglu",
    priceTier: "BUDGET",
    tags: ["authentic", "turkish-cuisine"],
    addressText: "Kemankeş Karamustafa Paşa, Kılıç Ali Paşa Cd. No:6, Beyoğlu",
    en: {
      name: "Fasuli Galataport",
      description:
        "The Karaköy branch of the popular Fasuli chain, known citywide for Black Sea-style kuru fasulye baked bean stew served with buttered pilaf, steps from Galataport.",
      metaTitle: "Fasuli Galataport — Black Sea Bean Stew, Karaköy",
      metaDescription: "Fasuli Galataport: a Karaköy branch of the Fasuli chain, known for Black Sea-style kuru fasulye.",
      keywords: ["Fasuli Galataport", "Karaköy restaurant", "kuru fasulye Istanbul"],
    },
    tr: {
      name: "Fasuli Galataport",
      description:
        "Popüler Fasuli zincirinin Karaköy şubesi, Galataport'a birkaç adım mesafede; şehir genelinde tanınan Karadeniz usulü fırın kuru fasulyesini tereyağlı pilavla sunuyor.",
      metaTitle: "Fasuli Galataport — Karaköy'de Karadeniz Usulü Kuru Fasulye",
      metaDescription: "Fasuli Galataport: Galataport yakınında, Karadeniz usulü kuru fasulyesiyle tanınan mekan.",
      keywords: ["Fasuli Galataport", "Karaköy restoran", "kuru fasulye"],
    },
  },
  {
    districtSlug: "beyoglu",
    priceTier: "MODERATE",
    tags: ["turkish-cuisine"],
    addressText: "Kemankeş Karamustafa Paşa, Denizciler Sk. No:7, Beyoğlu",
    en: {
      name: "Dönerci Hamdi Usta",
      description:
        "A döner and İskender-kebap spot beside Galataport in Karaköy, serving wood-fired döner over fresh pide with tomato sauce and melted butter.",
      metaTitle: "Dönerci Hamdi Usta — İskender Kebap, Karaköy",
      metaDescription: "Dönerci Hamdi Usta: a Karaköy döner spot beside Galataport, known for İskender kebap.",
      keywords: ["Dönerci Hamdi Usta", "Karaköy restaurant", "İskender kebap Istanbul"],
    },
    tr: {
      name: "Dönerci Hamdi Usta",
      description:
        "Karaköy'de Galataport'un hemen yanında yer alan bu mekan, odun ateşinde pişen döneri taze pide üzerinde domates sosu ve eritilmiş tereyağıyla sunuyor.",
      metaTitle: "Dönerci Hamdi Usta — Karaköy'de İskender Kebap",
      metaDescription: "Dönerci Hamdi Usta: Karaköy'de Galataport yakınında İskender kebabıyla tanınan mekan.",
      keywords: ["Dönerci Hamdi Usta", "Karaköy restoran", "İskender kebap"],
    },
  },
  {
    districtSlug: "kadikoy",
    priceTier: "EXPENSIVE",
    tags: ["authentic", "seafood", "hidden-gem"],
    addressText: "Moda Cd. No:171, Caferağa Mah., Kadıköy",
    en: {
      name: "Koço Restaurant",
      description:
        "One of Istanbul's oldest meyhanes, operating in Moda since 1928, known for its extensive homemade meze, fresh seafood, and quiet sea-view terrace.",
      metaTitle: "Koço Restaurant — Istanbul's Oldest Meyhane, Moda Since 1928",
      metaDescription: "Koço Restaurant: one of Istanbul's oldest meyhanes, in Moda since 1928, with sea-view terrace dining.",
      keywords: ["Koço Restaurant", "Moda restaurant", "meyhane Istanbul"],
    },
    tr: {
      name: "Koço Restaurant",
      description:
        "1928'den beri Moda'da hizmet veren İstanbul'un en eski meyhanelerinden biri; ev yapımı mezeleri, taze deniz ürünleri ve sakin deniz manzaralı terasıyla tanınıyor.",
      metaTitle: "Koço Restaurant — 1928'den Beri Moda'da",
      metaDescription: "Koço Restaurant: 1928'den beri Moda'da hizmet veren, İstanbul'un en eski meyhanelerinden biri.",
      keywords: ["Koço Restaurant", "Moda restoran", "meyhane İstanbul"],
    },
  },
  {
    districtSlug: "beyoglu",
    priceTier: "BUDGET",
    tags: ["seafood", "authentic"],
    addressText: "Kemankeş Karamustafa Paşa Mah., Mumhane Cd. No:37/B, Karaköy/Beyoğlu",
    en: {
      name: "Balık Dürüm Mehmet Usta",
      description:
        "A Karaköy street-food stall on Mumhane Caddesi known for quick-turnaround fish wraps packed with fresh salad and a tangy pomegranate-molasses drizzle.",
      metaTitle: "Balık Dürüm Mehmet Usta — Fish Wrap, Karaköy",
      metaDescription: "Balık Dürüm Mehmet Usta: a Karaköy street-food stall known for fresh fish wraps.",
      keywords: ["Balık Dürüm Mehmet Usta", "Karaköy street food", "balık dürüm Istanbul"],
    },
    tr: {
      name: "Balık Dürüm Mehmet Usta",
      description:
        "Mumhane Caddesi üzerindeki bu Karaköy sokak lezzeti durağı, taze salata ve nar ekşili balık dürümüyle tanınıyor; hızlı servisiyle biliniyor.",
      metaTitle: "Balık Dürüm Mehmet Usta — Karaköy'de Balık Dürüm",
      metaDescription: "Balık Dürüm Mehmet Usta: Karaköy'de taze balık dürümüyle tanınan sokak lezzeti durağı.",
      keywords: ["Balık Dürüm Mehmet Usta", "Karaköy sokak lezzeti", "balık dürüm"],
    },
  },
  {
    districtSlug: "beyoglu",
    priceTier: "MODERATE",
    tags: ["authentic", "turkish-cuisine"],
    addressText: "Kemankeş Cd. No:67, Karaköy/Beyoğlu",
    en: {
      name: "Karaköy Güllüoğlu",
      description:
        "A historic Karaköy baklava house tracing its craft to 1949, with roots in Gaziantep dating back to the 1800s — still one of Istanbul's most iconic destinations for baklava and Turkish sweets.",
      metaTitle: "Karaköy Güllüoğlu — Historic Baklava House Since 1949",
      metaDescription: "Karaköy Güllüoğlu: a historic Karaköy baklava house, one of Istanbul's most iconic sweets destinations.",
      keywords: ["Karaköy Güllüoğlu", "Karaköy restaurant", "baklava Istanbul"],
    },
    tr: {
      name: "Karaköy Güllüoğlu",
      description:
        "Ustalığı 1949'a, kökleri ise 1800'lere ve Gaziantep'e dayanan bu tarihi Karaköy baklavacısı, hâlâ İstanbul'un baklava ve Türk tatlıları için en ikonik adreslerinden biri.",
      metaTitle: "Karaköy Güllüoğlu — 1949'dan Beri Tarihi Baklavacı",
      metaDescription: "Karaköy Güllüoğlu: 1949'dan beri Karaköy'de, İstanbul'un en ikonik baklavacılarından biri.",
      keywords: ["Karaköy Güllüoğlu", "Karaköy restoran", "baklava İstanbul"],
    },
  },
  {
    districtSlug: "fatih",
    priceTier: "MODERATE",
    tags: ["authentic", "turkish-cuisine"],
    addressText: "Tahtakale Mah., Hasırcılar Cd. No:27, Eminönü/Fatih",
    en: {
      name: "Hatay Asi Künefeleri",
      description:
        "A multi-level künefe and baklava counter on Hasırcılar Caddesi next to the Spice Bazaar, serving Hatay-style künefe loaded with stretchy cheese.",
      metaTitle: "Hatay Asi Künefeleri — Hatay-Style Künefe, Spice Bazaar",
      metaDescription: "Hatay Asi Künefeleri: a künefe counter next to the Spice Bazaar, serving Hatay-style künefe.",
      keywords: ["Hatay Asi Künefeleri", "Spice Bazaar dessert", "künefe Istanbul"],
    },
    tr: {
      name: "Hatay Asi Künefeleri",
      description:
        "Mısır Çarşısı'nın hemen yanındaki Hasırcılar Caddesi'nde yer alan bu çok katlı künefe ve baklava mekanı, bol peynirli Hatay usulü künefesiyle tanınıyor.",
      metaTitle: "Hatay Asi Künefeleri — Mısır Çarşısı'nda Hatay Usulü Künefe",
      metaDescription: "Hatay Asi Künefeleri: Mısır Çarşısı yakınında Hatay usulü künefesiyle tanınan mekan.",
      keywords: ["Hatay Asi Künefeleri", "Mısır Çarşısı tatlı", "künefe İstanbul"],
    },
  },
  {
    districtSlug: "beyoglu",
    priceTier: "BUDGET",
    tags: ["authentic", "turkish-cuisine"],
    addressText: "Katip Mustafa Çelebi Mah., Çukurlu Çeşme Sk. No:12, Beyoğlu",
    en: {
      name: "Keyfeder Künefe Katmer",
      description:
        "A dessert room near Taksim known for cheese and pistachio künefe and katmer, served with a complimentary plate of milk, nuts, and fresh fruit.",
      metaTitle: "Keyfeder Künefe Katmer — Dessert Room Near Taksim",
      metaDescription: "Keyfeder Künefe Katmer: a Beyoğlu dessert spot known for künefe and katmer, near Taksim.",
      keywords: ["Keyfeder Künefe Katmer", "Taksim dessert", "künefe Istanbul"],
    },
    tr: {
      name: "Keyfeder Künefe Katmer",
      description:
        "Taksim yakınındaki bu tatlı mekanı, peynirli ve fıstıklı künefe ile katmeriyle tanınıyor; yanında ikram olarak süt, kuruyemiş ve taze meyve sunuluyor.",
      metaTitle: "Keyfeder Künefe Katmer — Taksim Yakınında Tatlı Mekanı",
      metaDescription: "Keyfeder Künefe Katmer: Taksim yakınında künefe ve katmeriyle tanınan tatlı mekanı.",
      keywords: ["Keyfeder Künefe Katmer", "Taksim tatlı", "künefe İstanbul"],
    },
  },
  {
    districtSlug: "besiktas",
    priceTier: "BUDGET",
    tags: ["authentic", "turkish-cuisine"],
    addressText: "Huzur Mah., Fatih Cd. No:83/B, 4.Levent/Beşiktaş",
    en: {
      name: "Ekol Hatay Künefe",
      description:
        "A long-running Hatay-style künefe chain's 4.Levent branch, serving künefe topped with kaymak clotted cream and pistachio-filled kadayıf away from the old-city tourist spots.",
      metaTitle: "Ekol Hatay Künefe — 4.Levent Branch, Non-Touristy Künefe",
      metaDescription: "Ekol Hatay Künefe: the 4.Levent branch of a Hatay-style künefe chain, away from tourist areas.",
      keywords: ["Ekol Hatay Künefe", "Levent dessert", "künefe Istanbul"],
    },
    tr: {
      name: "Ekol Hatay Künefe",
      description:
        "Uzun yıllardır faaliyette olan Hatay usulü künefe zincirinin 4.Levent şubesi, kaymaklı künefe ve fıstıklı kadayıfını turistik bölgelerden uzakta sunuyor.",
      metaTitle: "Ekol Hatay Künefe — 4.Levent Şubesi",
      metaDescription: "Ekol Hatay Künefe: 4.Levent'te kaymaklı künefe ve fıstıklı kadayıf sunan mekan.",
      keywords: ["Ekol Hatay Künefe", "Levent tatlı", "künefe"],
    },
  },
  {
    districtSlug: "sisli",
    priceTier: "BUDGET",
    tags: ["authentic", "turkish-cuisine"],
    addressText: "Kurtuluş Cd. No:60, Kurtuluş/Şişli",
    en: {
      name: "Göreme Muhallebicisi",
      description:
        "A neighborhood muhallebici running since 1965, serving old-school milk puddings like tavuk göğsü and kazandibi made with cow and buffalo milk.",
      metaTitle: "Göreme Muhallebicisi — Milk Puddings Since 1965, Kurtuluş",
      metaDescription: "Göreme Muhallebicisi: a Kurtuluş muhallebici since 1965, known for tavuk göğsü and kazandibi.",
      keywords: ["Göreme Muhallebicisi", "Kurtuluş dessert", "muhallebici Istanbul"],
    },
    tr: {
      name: "Göreme Muhallebicisi",
      description:
        "1965'ten beri hizmet veren bu mahalle muhallebicisi, inek ve manda sütüyle yapılan tavuk göğsü ve kazandibi gibi klasik sütlü tatlılar sunuyor.",
      metaTitle: "Göreme Muhallebicisi — 1965'ten Beri Kurtuluş'ta",
      metaDescription: "Göreme Muhallebicisi: 1965'ten beri Kurtuluş'ta, tavuk göğsü ve kazandibiyle bilinen muhallebici.",
      keywords: ["Göreme Muhallebicisi", "Kurtuluş tatlı", "muhallebici"],
    },
  },
  {
    districtSlug: "fatih",
    priceTier: "BUDGET",
    tags: ["authentic", "turkish-cuisine"],
    addressText: "Molla Hüsrev, Vefa Cd. No:66, Vefa/Fatih",
    en: {
      name: "Vefa Bozacısı",
      description:
        "Operating since 1876, this Fatih landmark serves traditional boza — a fermented millet drink topped with cinnamon and roasted chickpeas — in a shop still run by the founder's descendants.",
      metaTitle: "Vefa Bozacısı — Historic Boza Shop Since 1876",
      metaDescription: "Vefa Bozacısı: a Fatih landmark since 1876, serving traditional fermented-millet boza.",
      keywords: ["Vefa Bozacısı", "Vefa Fatih", "boza Istanbul"],
    },
    tr: {
      name: "Vefa Bozacısı",
      description:
        "1876'dan beri hizmet veren bu Fatih simgesi, tarçın ve leblebiyle servis edilen geleneksel bozayı sunuyor; dükkan hâlâ kurucunun torunları tarafından işletiliyor.",
      metaTitle: "Vefa Bozacısı — 1876'dan Beri Tarihi Bozacı",
      metaDescription: "Vefa Bozacısı: 1876'dan beri Vefa'da hizmet veren, kurucu ailenin işlettiği tarihi bozacı.",
      keywords: ["Vefa Bozacısı", "Vefa Fatih", "boza"],
    },
  },
  {
    districtSlug: "beyoglu",
    priceTier: "BUDGET",
    tags: ["authentic", "turkish-cuisine"],
    addressText: "Olivia Geçidi No:1/A, Asmalımescit Mah., Beyoğlu",
    en: {
      name: "Mandabatmaz",
      description:
        "A tiny stand-up coffee bar tucked in a Beyoğlu alley off İstiklal since 1967, famous citywide for pulling an exceptionally thick, dense foam on its Turkish coffee.",
      metaTitle: "Mandabatmaz — Turkish Coffee Since 1967, Beyoğlu",
      metaDescription: "Mandabatmaz: a tiny Beyoğlu coffee bar since 1967, famous for its thick Turkish coffee foam.",
      keywords: ["Mandabatmaz", "Beyoğlu coffee", "Turkish coffee Istanbul"],
    },
    tr: {
      name: "Mandabatmaz",
      description:
        "1967'den beri İstiklal Caddesi'nin arka sokaklarında hizmet veren bu küçük ayaküstü kahvecisi, Türk kahvesinin üzerindeki yoğun köpüğüyle şehir genelinde tanınıyor.",
      metaTitle: "Mandabatmaz — 1967'den Beri Beyoğlu'da Türk Kahvesi",
      metaDescription: "Mandabatmaz: 1967'den beri Beyoğlu'da, yoğun köpüklü Türk kahvesiyle tanınan mekan.",
      keywords: ["Mandabatmaz", "Beyoğlu kahve", "Türk kahvesi"],
    },
  },
  {
    districtSlug: "kadikoy",
    priceTier: "MODERATE",
    tags: ["authentic", "turkish-cuisine"],
    addressText: "Kadıköy",
    en: {
      name: "Şekerci Cafer Erol",
      description:
        "A historic Kadıköy confectioner known for handmade lokum, akide hard candy, and chocolates, trading on a heritage dating back to the early 1800s.",
      metaTitle: "Şekerci Cafer Erol — Historic Confectioner, Kadıköy",
      metaDescription: "Şekerci Cafer Erol: a historic Kadıköy confectioner known for lokum, akide candy, and chocolates.",
      keywords: ["Şekerci Cafer Erol", "Kadıköy sweets", "lokum Istanbul"],
    },
    tr: {
      name: "Şekerci Cafer Erol",
      description:
        "Kadıköy'deki bu tarihi şekerci, el yapımı lokum, akide şekeri ve çikolatalarıyla tanınıyor; kökleri 1800'lerin başına dayanan bir mirası sürdürüyor.",
      metaTitle: "Şekerci Cafer Erol — Kadıköy'de Tarihi Şekerci",
      metaDescription: "Şekerci Cafer Erol: Kadıköy'de lokum, akide şekeri ve çikolatalarıyla tanınan tarihi şekerci.",
      keywords: ["Şekerci Cafer Erol", "Kadıköy tatlı", "lokum"],
    },
  },
];

async function main(): Promise<void> {
  const category = await prisma.category.findUniqueOrThrow({ where: { slug: "restaurants" } });

  let created = 0;
  let skipped = 0;

  for (const item of PLACES) {
    const existing = await prisma.placeTranslation.findFirst({
      where: { locale: "en", name: item.en.name },
    });
    if (existing) {
      console.log(`skip (already exists): ${item.en.name}`);
      skipped++;
      continue;
    }

    const district = await prisma.district.findUnique({ where: { slug: item.districtSlug } });
    const tags = item.tags.length ? await prisma.tag.findMany({ where: { slug: { in: item.tags } } }) : [];
    const enSlug = slugify(item.en.name);
    const trSlug = slugify(item.tr.name);

    const place = await prisma.place.create({
      data: {
        categoryId: category.id,
        districtId: district?.id,
        priceTier: item.priceTier,
        addressText: item.addressText,
        status: "PUBLISHED",
        confidenceScore: 0.9,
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
              canonicalUrl: `${SITE_BASE_URL}/en/restaurants/${enSlug}`,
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
              canonicalUrl: `${SITE_BASE_URL}/tr/restaurants/${trSlug}`,
              keywords: item.tr.keywords,
              ogTitle: item.tr.metaTitle,
              ogDescription: item.tr.metaDescription,
            },
          ],
        },
      },
    });

    console.log(`created: ${place.id} — ${item.en.name}`);
    created++;
  }

  console.log(`\ndone: ${created} created, ${skipped} skipped, ${PLACES.length} total`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
