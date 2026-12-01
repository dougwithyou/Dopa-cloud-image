import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

// PDFs firmados: bucket PRIVADO (llevan firma, IP e identificación). Solo el
// servidor los lee y los entrega con un enlace firmado de corta duración.
export const CONTRACTS_BUCKET = "booking-contracts";

/** Sube el PDF y devuelve su ruta dentro del bucket (no una URL pública). */
export async function uploadContractPdf(creatorId: string, contractId: string, pdf: Buffer): Promise<string> {
  const path = `${creatorId}/${contractId}/${Date.now()}.pdf`;
  const { error } = await createAdminClient().storage.from(CONTRACTS_BUCKET).upload(path, pdf, {
    contentType: "application/pdf",
    upsert: false,
  });
  if (error) throw error;
  return path;
}

/** Enlace temporal (5 min) para descargar el PDF firmado. */
export async function contractPdfUrl(path: string): Promise<string | null> {
  const { data, error } = await createAdminClient().storage.from(CONTRACTS_BUCKET).createSignedUrl(path, 300, { download: true });
  if (error) return null;
  return data.signedUrl;
}
