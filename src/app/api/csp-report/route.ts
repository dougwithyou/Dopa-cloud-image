import { NextResponse } from "next/server";

/*
 * Recibe los avisos de la Content Security Policy (modo Report-Only) y los deja
 * en los registros de Vercel como "[csp]". Solo guarda la directiva, el origen
 * bloqueado y la ruta (sin la consulta), para ver qué se bloquearía antes de
 * aplicar la política completa.
 */
export const dynamic = "force-dynamic";

type Report = { "violated-directive"?: string; "effective-directive"?: string; "blocked-uri"?: string; "document-uri"?: string };

function originOf(uri: string | undefined): string {
  if (!uri) return "";
  try {
    const u = new URL(uri);
    return u.origin;
  } catch {
    return uri.slice(0, 40); // "inline", "eval", "data", "blob"…
  }
}

function pathOf(uri: string | undefined): string {
  try {
    return uri ? new URL(uri).pathname.slice(0, 120) : "";
  } catch {
    return "";
  }
}

export async function POST(request: Request) {
  const text = (await request.text().catch(() => "")).slice(0, 20_000);
  let reports: Report[] = [];
  try {
    const body = JSON.parse(text);
    if (Array.isArray(body)) reports = body.map((r) => r?.body ?? r).slice(0, 10);
    else if (body?.["csp-report"]) reports = [body["csp-report"]];
  } catch {
    return new NextResponse(null, { status: 204 });
  }
  for (const r of reports) {
    const directive = r["effective-directive"] ?? r["violated-directive"] ?? "?";
    console.warn(`[csp] ${directive} ${originOf(r["blocked-uri"] ?? (r as { blockedURL?: string }).blockedURL)} en ${pathOf(r["document-uri"] ?? (r as { documentURL?: string }).documentURL)}`);
  }
  return new NextResponse(null, { status: 204 });
}
