import { NextResponse, type NextRequest } from "next/server";
import { getSession, homePathFor } from "@/lib/auth";

/**
 * Inicio de quien tiene sesión: su panel, el registro o su portal de cliente.
 * El proxy manda aquí la portada cuando hay sesión, para que la portada en sí
 * sea igual para todos y se pueda guardar en caché.
 */
export async function GET(request: NextRequest) {
  const { supabase, user } = await getSession();
  const path = user ? await homePathFor(supabase, user) : "/";
  return NextResponse.redirect(new URL(path, request.url), 307);
}
