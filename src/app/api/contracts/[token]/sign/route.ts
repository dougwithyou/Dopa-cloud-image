import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { bookingsDb, fetchCreator, upsertCustomer } from "@/lib/bookings/server";
import { sendContractSignedEmail } from "@/lib/bookings/email/send";
import { renderContractPdf } from "@/lib/contracts/pdf";
import { uploadContractPdf } from "@/lib/contracts/storage";
import { renderContractVariables } from "@/lib/contracts/template";
import { loadPublicContract } from "@/lib/contracts/server";
import { jsonError, readJson } from "@/lib/bookings/http";
import { isOwnMediaUrl } from "@/lib/bookings/media-rules";
import { studioLinks } from "@/lib/domains/urls";
import { limitRequest } from "@/lib/security/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const body = z.object({
  signerName: z.string().trim().min(1).max(200),
  signerEmail: z.email().max(254),
  signerIdNumber: z.string().trim().max(100).nullish(),
  signatureDataUrl: z.string().startsWith("data:image/png;base64,").max(2_000_000),
  locale: z.enum(["en", "es"]).optional(),
});

function clientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

/**
 * Firma pública de un contrato (el token del enlace es el acceso). Genera el
 * PDF con la firma, la IP y la fecha, lo guarda en el bucket privado y avisa
 * al estudio. Solo se firma una vez.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const limited = await limitRequest("contract-sign", req);
  if (limited) return limited;
  const { token } = await params;
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, "invalid_request");
  const p = parsed.data;

  const found = await loadPublicContract(token);
  if ("error" in found) return jsonError(found.error === "void" ? 409 : 404, found.error === "void" ? "contract_void" : "contract_not_found");
  const { contract, studio } = found;
  if (contract.status === "signed") return jsonError(409, "already_signed");

  const db = bookingsDb();
  const signedAtIso = new Date().toISOString();
  const signerIp = clientIp(req);
  // El texto que se firma queda fijo con el nombre y el estudio resueltos.
  const content = renderContractVariables(contract.content, { clientName: p.signerName, studioName: studio.business_name });

  let customerId = contract.customer_id;
  if (!customerId) {
    const customer = await upsertCustomer(db, { creatorId: contract.creator_id, email: p.signerEmail, name: p.signerName }).catch(() => null);
    customerId = customer?.id ?? null;
  }

  let pdfPath: string;
  try {
    const pdf = await renderContractPdf({
      title: contract.title,
      content,
      signerName: p.signerName,
      signerIdNumber: p.signerIdNumber,
      signatureDataUrl: p.signatureDataUrl,
      signedAtIso,
      signerIp,
      providerSignerName: studio.provider_signer_name,
      providerSignatureUrl: isOwnMediaUrl(studio.provider_signature_url, studio.id, process.env.NEXT_PUBLIC_SUPABASE_URL)
        ? studio.provider_signature_url
        : null,
      locale: p.locale,
      timeZone: studio.timezone,
    });
    pdfPath = await uploadContractPdf(contract.creator_id, contract.id, pdf);
  } catch (err) {
    console.error("[contracts/sign] PDF", err);
    return jsonError(500, "pdf_generation_failed");
  }

  // Transición protegida: si otra firma llegó antes, esta no la pisa.
  const { data: updated, error } = await db
    .from("contracts")
    .update({
      status: "signed",
      content,
      customer_id: customerId,
      signer_name: p.signerName,
      signer_email: p.signerEmail.toLowerCase(),
      signer_id_number: p.signerIdNumber || null,
      signature_data: p.signatureDataUrl,
      signer_ip: signerIp,
      signed_at: signedAtIso,
      pdf_url: pdfPath,
    })
    .eq("id", contract.id)
    .eq("status", "sent")
    .select("id")
    .maybeSingle();
  if (error) {
    console.error("[contracts/sign] update", error);
    return jsonError(500, "sign_failed");
  }
  if (!updated) return jsonError(409, "already_signed");

  const fullStudio = await fetchCreator(db, contract.creator_id);
  const pdfLink = (await studioLinks(fullStudio ?? { id: contract.creator_id, booking_slug: null })).url(
    `/api/contracts/${contract.public_token}/pdf`,
  );
  if (fullStudio) {
    await sendContractSignedEmail({
      studio: fullStudio,
      contractTitle: contract.title,
      signerName: p.signerName,
      clientEmail: p.signerEmail,
      signedAtIso,
      pdfUrl: pdfLink,
    });
  }
  return NextResponse.json({ pdfUrl: pdfLink });
}
