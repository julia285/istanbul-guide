import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { localeAlternates } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "nav" });
  return { title: t("privacy"), alternates: localeAlternates(locale, () => "/privacy") };
}

// Deliberately not localized content-by-content (unlike the rest of the
// site) — this is a legal/compliance page, and a literal, careful
// translation matters more here than the editorial voice used elsewhere.
// Reflects exactly what the app actually does (see Subscriber/Inquiry
// models and the AdSense scaffold) — nothing aspirational or templated in.
const CONTENT = {
  en: {
    title: "Privacy Policy",
    updated: "Last updated: 2026",
    sections: [
      {
        heading: "What we collect",
        body: "If you subscribe to our newsletter, we store your email address and language preference. If you submit the \"Get Featured\" business inquiry form, we store your business name, your name, email, phone number (if given), and your message. Our hosting provider (Vercel) automatically logs standard technical information for every visit (IP address, browser type, pages requested) as part of running the site — this is not something we separately collect or query.",
      },
      {
        heading: "Why we collect it",
        body: "Newsletter emails are used only to send you the digest once that feature is active. Business inquiry details are used only to follow up about featured placement. We don't sell or share this data with third parties for marketing purposes.",
      },
      {
        heading: "Cookies and advertising",
        body: "The site itself doesn't set tracking cookies. If display advertising (Google AdSense) is enabled, Google may set cookies to serve and measure ads, and — if you consent — to personalize them based on your visits to this and other sites. You can accept or decline this when prompted; declining means you may still see ads, but they won't be personalized. See Google's own privacy policy for how it handles this data.",
      },
      {
        heading: "Third parties we use",
        body: "Vercel (hosting), Supabase (database), and — only if you consent — Google AdSense (advertising). Each processes data under its own privacy policy in addition to this one.",
      },
      {
        heading: "How long we keep data",
        body: "Newsletter subscriptions are kept until you unsubscribe. Business inquiries are kept for as long as reasonably needed to evaluate and follow up on them.",
      },
      {
        heading: "Your rights",
        body: "Under Turkey's KVKK and (for EU visitors) GDPR, you can ask what data we hold about you, ask us to correct or delete it, or withdraw consent for optional cookies at any time. To do so, use the contact details below.",
      },
      {
        heading: "Contact",
        body: "[Add a real contact email here before relying on this policy — none is wired up yet.]",
      },
    ],
  },
  tr: {
    title: "Gizlilik Politikası",
    updated: "Son güncelleme: 2026",
    sections: [
      {
        heading: "Neleri topluyoruz",
        body: "Bültenimize abone olursanız e-posta adresinizi ve dil tercihinizi saklarız. \"Öne Çıkın\" işletme başvuru formunu doldurursanız işletme adınızı, adınızı, e-postanızı, telefon numaranızı (verdiyseniz) ve mesajınızı saklarız. Hosting sağlayıcımız (Vercel), siteyi çalıştırmanın bir parçası olarak her ziyaret için standart teknik bilgileri (IP adresi, tarayıcı türü, istenen sayfalar) otomatik olarak kaydeder — bunu ayrıca biz toplamıyor veya sorgulamıyoruz.",
      },
      {
        heading: "Neden topluyoruz",
        body: "Bülten e-postaları yalnızca bu özellik etkinleştiğinde size özet göndermek için kullanılır. İşletme başvuru bilgileri yalnızca öne çıkan yerleşim hakkında sizinle iletişime geçmek için kullanılır. Bu verileri pazarlama amacıyla üçüncü taraflarla satmıyor veya paylaşmıyoruz.",
      },
      {
        heading: "Çerezler ve reklamcılık",
        body: "Sitenin kendisi takip çerezi kullanmaz. Görüntülü reklamcılık (Google AdSense) etkinleştirilirse, Google reklam sunmak ve ölçmek için, ve — onay verirseniz — bu ve diğer sitelerdeki ziyaretlerinize göre kişiselleştirmek için çerez kullanabilir. Bu, size sorulduğunda kabul edebilir veya reddedebilirsiniz; reddetmeniz reklam görmeyeceğiniz anlamına gelmez, sadece kişiselleştirilmemiş olur. Google'ın bu veriyi nasıl işlediği için kendi gizlilik politikasına bakın.",
      },
      {
        heading: "Kullandığımız üçüncü taraflar",
        body: "Vercel (hosting), Supabase (veritabanı) ve — yalnızca onay verirseniz — Google AdSense (reklamcılık). Her biri kendi gizlilik politikası kapsamında, bu politikaya ek olarak veri işler.",
      },
      {
        heading: "Verileri ne kadar saklıyoruz",
        body: "Bülten abonelikleri, abonelikten çıkana kadar saklanır. İşletme başvuruları, değerlendirilip yanıtlanmaları için makul süre boyunca saklanır.",
      },
      {
        heading: "Haklarınız",
        body: "Türkiye'nin KVKK'sı ve (AB ziyaretçileri için) GDPR kapsamında, hakkınızda hangi verileri tuttuğumuzu sorabilir, düzeltilmesini veya silinmesini isteyebilir, veya isteğe bağlı çerezler için onayınızı istediğiniz zaman geri çekebilirsiniz. Bunun için aşağıdaki iletişim bilgilerini kullanın.",
      },
      {
        heading: "İletişim",
        body: "[Bu politikaya güvenmeden önce buraya gerçek bir iletişim e-postası ekleyin — henüz bağlanmadı.]",
      },
    ],
  },
};

export default async function PrivacyPolicyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const content = locale === "tr" ? CONTENT.tr : CONTENT.en;

  return (
    <div className="mx-auto max-w-2xl px-5 py-14">
      <h1 className="font-display text-3xl font-semibold text-(--color-teal-900)">{content.title}</h1>
      <p className="mt-2 text-sm text-(--color-ink)/50">{content.updated}</p>

      <div className="mt-8 space-y-8">
        {content.sections.map((section) => (
          <div key={section.heading}>
            <h2 className="font-display text-lg font-semibold text-(--color-teal-900)">{section.heading}</h2>
            <p className="mt-2 text-sm leading-relaxed text-(--color-ink)/70">{section.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
