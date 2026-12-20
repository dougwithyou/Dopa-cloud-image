import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";
import { getI18n } from "@/i18n/server";
import { APP_NAME } from "@/lib/env";
import { publicPageMetadata } from "@/lib/seo-metadata";

export async function generateMetadata(): Promise<Metadata> {
  const { t, locale } = await getI18n();
  return publicPageMetadata("/terminos", locale, { title: `${t.legal.terms} · ${APP_NAME}` });
}

export default function TermsPage() {
  return <LegalPage doc="terms" />;
}
