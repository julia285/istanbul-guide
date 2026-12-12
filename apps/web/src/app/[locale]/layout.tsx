import type { Metadata } from "next";
import { Source_Sans_3, Syne } from "next/font/google";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { LanguageSwitcher } from "@/components/language-switcher";
import { NewsletterSignupForm } from "@/components/newsletter-signup-form";
import { CookieConsentBanner } from "@/components/cookie-consent-banner";
import { AdSenseLoader } from "@/components/adsense-loader";
import "../globals.css";

// latin-ext carries the Turkish letters (ş, ğ, İ, ı).
const source = Source_Sans_3({
  subsets: ["latin", "latin-ext"],
  variable: "--font-source",
});
const syne = Syne({
  subsets: ["latin", "latin-ext"],
  variable: "--font-syne",
  weight: ["700", "800"],
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });
  return {
    title: { default: t("title"), template: `%s | ${t("title")}` },
    description: t("tagline"),
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "nav" });
  const n = await getTranslations({ locale, namespace: "newsletter" });
  const c = await getTranslations({ locale, namespace: "cookieConsent" });

  return (
    <html lang={locale} className={`${source.variable} ${syne.variable}`}>
      <body>
        <NextIntlClientProvider>
          <header className="sticky top-0 z-10 border-b-2 border-(--color-dark-900) bg-(--color-paper-50)/90 backdrop-blur">
            <nav className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
              <Link href="/" className="flex shrink-0 items-baseline gap-2">
                <span className="font-display text-lg font-semibold tracking-tight text-(--color-dark-900) uppercase">
                  Istanbul
                </span>
                <span className="font-display text-lg font-semibold tracking-tight text-(--color-accent-500) uppercase">
                  Guide
                </span>
              </Link>
              <div className="flex items-center gap-5 whitespace-nowrap">
                <Link
                  href="/events"
                  className="text-sm font-medium text-(--color-ink)/70 transition hover:text-(--color-dark-900)"
                >
                  {t("events")}
                </Link>
                <details className="group relative">
                  <summary className="flex cursor-pointer list-none items-center gap-1 text-sm font-medium text-(--color-ink)/70 transition hover:text-(--color-dark-900) marker:content-none [&::-webkit-details-marker]:hidden">
                    {t("food")}
                    <span
                      aria-hidden
                      className="text-[10px] transition group-open:rotate-180"
                    >
                      ▾
                    </span>
                  </summary>
                  <div className="absolute left-0 top-full z-20 mt-2 flex min-w-[160px] flex-col gap-0.5 rounded-xl border border-black/5 bg-white p-2 shadow-lg">
                    <Link
                      href="/restaurants"
                      className="rounded-lg px-3 py-2 text-sm text-(--color-ink)/70 transition hover:bg-(--color-paper-50) hover:text-(--color-dark-900)"
                    >
                      {t("restaurants")}
                    </Link>
                    <Link
                      href="/cafes"
                      className="rounded-lg px-3 py-2 text-sm text-(--color-ink)/70 transition hover:bg-(--color-paper-50) hover:text-(--color-dark-900)"
                    >
                      {t("cafes")}
                    </Link>
                  </div>
                </details>
                <Link
                  href="/museums"
                  className="text-sm font-medium text-(--color-ink)/70 transition hover:text-(--color-dark-900)"
                >
                  {t("museums")}
                </Link>
                <Link
                  href="/landmarks"
                  className="text-sm font-medium text-(--color-ink)/70 transition hover:text-(--color-dark-900)"
                >
                  {t("landmarks")}
                </Link>
                <LanguageSwitcher />
              </div>
            </nav>
          </header>
          <main>{children}</main>
          <footer className="mt-24 border-t border-black/5 bg-white">
            <div className="mx-auto max-w-5xl px-5 py-12">
              <div className="mx-auto max-w-md text-center">
                <h2 className="font-display text-lg font-semibold text-(--color-dark-900)">
                  {n("title")}
                </h2>
                <p className="mt-1 text-sm text-(--color-ink)/60">
                  {n("subtitle")}
                </p>
                <div className="mt-4">
                  <NewsletterSignupForm
                    locale={locale}
                    copy={{
                      placeholder: n("placeholder"),
                      button: n("button"),
                      success: n("success"),
                      alreadySubscribed: n("alreadySubscribed"),
                      invalid: n("invalid"),
                      error: n("error"),
                    }}
                  />
                </div>
              </div>
              <p className="mt-10 flex flex-wrap items-center justify-center gap-x-3 text-center text-sm text-(--color-ink)/50">
                <span>Istanbul Guide — {new Date().getFullYear()}</span>
                <Link
                  href="/privacy"
                  className="underline hover:text-(--color-dark-900)"
                >
                  {t("privacy")}
                </Link>
                <Link
                  href="/get-featured"
                  className="underline hover:text-(--color-dark-900)"
                >
                  {t("getFeatured")}
                </Link>
              </p>
            </div>
          </footer>
          <CookieConsentBanner
            copy={{
              message: c("message"),
              accept: c("accept"),
              reject: c("reject"),
              privacyLink: c("privacyLink"),
              privacyHref: `/${locale}/privacy`,
            }}
          />
          <AdSenseLoader />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
