import type { Metadata, Viewport } from "next";
import "./globals.css";
import { APP_NAME } from "@/lib/env";
import { I18nProvider } from "@/i18n/client";
import { getI18n, getLocale } from "@/i18n/server";
import { SiteAnalytics } from "@/components/analytics";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    // Sin sufijo ni ícono de Hi Dopa Cloud: lo que ve el cliente final lleva la
    // marca del fotógrafo. Las páginas de la plataforma los agregan con
    // `platformMetadata` (src/lib/studio-meta.ts).
    title: { default: APP_NAME, template: "%s" },
    description: t.landing.metaDescription,
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Con "cover", env(safe-area-inset-*) da las medidas reales del iPhone
  // (curvas y barra de inicio) para lo que va fijo abajo.
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale}>
      <body className="min-h-dvh font-sans antialiased">
        <I18nProvider locale={locale}>{children}</I18nProvider>
        <SiteAnalytics />
      </body>
    </html>
  );
}
