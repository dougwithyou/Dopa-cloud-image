"use client";

import { Analytics } from "@vercel/analytics/next";
import { analyticsUrl } from "@/lib/analytics/privacy";

/** Web Analytics de Vercel (visitas, sin cookies), sin consultas ni áreas privadas. */
export function SiteAnalytics() {
  return (
    <Analytics
      beforeSend={(event) => {
        const url = analyticsUrl(event.url);
        return url ? { ...event, url } : null;
      }}
    />
  );
}
