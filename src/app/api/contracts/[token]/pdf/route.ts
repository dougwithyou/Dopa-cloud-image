import { NextResponse } from "next/server";
import { bookingsDb } from "@/lib/bookings/server";
import { contractPdfUrl } from "@/lib/contracts/storage";
import { jsonError } from "@/lib/bookings/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Descarga del PDF firmado: quien tiene el enlace del contrato recibe un enlace temporal. */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(token)) return jsonError(404, "not_found");
  const { data } = await bookingsDb().from("contracts").select("status, pdf_url").eq("public_token", token).maybeSingle();
  if (!data || data.status !== "signed" || !data.pdf_url) return jsonError(404, "not_found");
  const url = await contractPdfUrl(data.pdf_url);
  if (!url) return jsonError(500, "pdf_unavailable");
  return NextResponse.redirect(url, 302);
}
