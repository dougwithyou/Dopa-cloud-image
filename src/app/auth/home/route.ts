import { NextResponse, type NextRequest } from "next/server";
import { getSession, homePathFor } from "@/lib/auth";
import { mfaPath } from "@/lib/mfa";

/**
 * Inicio de quien tiene sesión: su panel, el registro o su portal de cliente.
 * El proxy manda aquí la portada cuando hay sesión, para que la portada en sí
 * sea igual para todos y se pueda guardar en caché.
 */
export async function GET(request: NextRequest) {
  const { supabase, user, mfaPending } = await getSession();
  // Le falta el código de la verificación en dos pasos. Sin sesión válida, al
  // login (no a la portada: el proxy lo devolvería aquí).
  const path = mfaPending ? mfaPath() : user ? await homePathFor(supabase, user) : "/login";
  return NextResponse.redirect(new URL(path, request.url), 307);
}
