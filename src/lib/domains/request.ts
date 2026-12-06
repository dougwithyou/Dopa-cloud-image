import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { HOST_STUDIO_HEADER, decodeHostStudio, type HostStudio } from "./host";

/**
 * Estudio dueño del host de este request ({slug}.hidopacloud.com o su dominio),
 * o null en la app. Lo pone el proxy (que borra el encabezado si viene de afuera).
 * En la dirección de un estudio solo se muestra lo de ese estudio.
 */
export const getHostStudio = cache(async (): Promise<HostStudio | null> => {
  try {
    return decodeHostStudio((await headers()).get(HOST_STUDIO_HEADER));
  } catch {
    return null; // fuera de un request (cron, webhooks): no hay host de estudio
  }
});

/** ¿Este recurso puede verse en este host? En la app, todo; en un estudio, solo lo suyo. */
export async function allowedOnHost(creatorId: string): Promise<boolean> {
  const studio = await getHostStudio();
  return !studio || studio.id === creatorId;
}

/** Marca del estudio del host (para títulos e íconos), o null en la app. */
export async function hostBrand(): Promise<{ name: string; logoUrl: string | null } | null> {
  const s = await getHostStudio();
  return s ? { name: s.name, logoUrl: s.logoUrl } : null;
}
