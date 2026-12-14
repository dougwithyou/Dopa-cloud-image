import type { MetadataRoute } from "next";
import { APP_NAME } from "@/lib/env";

/**
 * Manifiesto de la app instalable (PWA): con él, hidopacloud.com se agrega a la
 * pantalla de inicio desde Safari o Chrome y abre a pantalla completa en el
 * panel. Va en una ruta propia (no en app/manifest.ts, que Next enlaza en todas
 * las páginas): solo lo enlazan las páginas de la plataforma
 * (`platformMetadata`), y lo que ve el cliente final del fotógrafo no se
 * instala con la marca Hi Dopa.
 */
export function appManifest(): MetadataRoute.Manifest {
  return {
    id: "/dashboard",
    name: APP_NAME,
    short_name: "Hi Dopa",
    description: "Galerías, reservas, contratos y facturas para fotógrafos.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
