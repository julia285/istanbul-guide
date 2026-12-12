import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { InquiryForm } from "@/components/inquiry-form";
import { sectionMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMetadata(locale, "getFeatured", "/get-featured");
}

export default async function GetFeaturedPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("getFeatured");

  const entityTypeOptions = [
    { value: "restaurant", label: t("entityTypeRestaurant") },
    { value: "cafe", label: t("entityTypeCafe") },
    { value: "museum", label: t("entityTypeMuseum") },
    { value: "event", label: t("entityTypeEvent") },
    { value: "other", label: t("entityTypeOther") },
  ];

  return (
    <div className="mx-auto max-w-2xl px-5 py-14">
      <h1 className="font-display text-3xl font-semibold text-(--color-dark-900)">{t("title")}</h1>
      <p className="mt-2 text-(--color-ink)/60">{t("subtitle")}</p>
      <p className="mt-4 text-sm text-(--color-ink)/50">{t("explainer")}</p>

      <div className="mt-8">
        <InquiryForm
          copy={{
            businessName: t("businessName"),
            contactName: t("contactName"),
            email: t("email"),
            phone: t("phone"),
            entityType: t("entityType"),
            entityTypeOptions,
            message: t("message"),
            submit: t("submit"),
            success: t("success"),
            invalid: t("invalid"),
            error: t("error"),
          }}
        />
      </div>
    </div>
  );
}
