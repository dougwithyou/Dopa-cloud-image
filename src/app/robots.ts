import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { classifyHost, rootDomainFrom } from "@/lib/domains/host";
import { appUrl } from "@/lib/env";
import { PRIVATE_PATHS } from "@/lib/seo";

/**
 * robots.txt: deja fuera lo privado (panel, contratos, facturas, galerías…).
 * En hidopacloud.com indica el sitemap; en la dirección de un estudio solo las
 * reglas, porque su sitemap no es el de la plataforma.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const host = classifyHost((await headers()).get("host"), rootDomainFrom(process.env.NEXT_PUBLIC_APP_URL));
  const rules: MetadataRoute.Robots["rules"] = { userAgent: "*", allow: "/", disallow: [...PRIVATE_PATHS] };
  return host.kind === "app" ? { rules, sitemap: appUrl("/sitemap.xml") } : { rules };
}
