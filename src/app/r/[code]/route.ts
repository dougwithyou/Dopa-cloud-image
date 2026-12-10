import { NextResponse, type NextRequest } from "next/server";
import { normalizeCode } from "@/lib/growth/program";
import { REF_COOKIE, REF_COOKIE_MAX_AGE, codeOpensSignup, findReferralCode, getRegistrationMode } from "@/lib/growth/server";

export const dynamic = "force-dynamic";

/**
 * Enlace de referido: /r/CODIGO. Guarda el código 60 días y lleva al registro
 * (si está abierto o el código es de embajador) o a la lista de espera.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const code = normalizeCode((await params).code);
  const ref = code ? await findReferralCode(code) : null;
  const url = req.nextUrl.clone();
  url.search = "";
  if (!ref) {
    url.pathname = "/";
    return NextResponse.redirect(url, 307);
  }
  const open = (await getRegistrationMode()) === "open" || codeOpensSignup(ref);
  url.pathname = open ? "/signup" : "/unete";
  url.searchParams.set("ref", ref.code);
  const res = NextResponse.redirect(url, 307);
  res.cookies.set(REF_COOKIE, ref.code, { maxAge: REF_COOKIE_MAX_AGE, path: "/", sameSite: "lax", httpOnly: true, secure: true });
  return res;
}
