import "server-only";
import type { User } from "@supabase/supabase-js";
import { getCreatorContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ServerSupabase } from "@/lib/supabase/server";
import { bearerFrom, creatorForUploadToken } from "@/lib/upload-token";
import type { CreatorRow } from "@/types/database";

export interface UploadContext {
  /** Con sesión: cliente con RLS. Con token: service role, así que TODA consulta debe filtrar por creator_id. */
  supabase: ServerSupabase;
  creator: CreatorRow;
  user: User | null;
  via: "session" | "token";
}

/**
 * Identidad para las rutas de subida y de proyectos. Acepta la sesión del
 * navegador o `Authorization: Bearer <token personal>`. Si llega un encabezado
 * Authorization se usa solo el token (nunca se cae a la cookie). El token solo
 * se acepta en las rutas que llaman a esta función.
 */
export async function getUploadContext(req: Request): Promise<UploadContext | null> {
  const bearer = bearerFrom(req);
  if (bearer === undefined) {
    const ctx = await getCreatorContext();
    return ctx ? { supabase: ctx.supabase, creator: ctx.creator, user: ctx.user, via: "session" } : null;
  }
  if (bearer === null) return null;
  const creator = await creatorForUploadToken(bearer);
  if (!creator) return null;
  // Misma forma que el cliente con sesión; ver nota de `supabase` arriba.
  return { supabase: createAdminClient() as unknown as ServerSupabase, creator, user: null, via: "token" };
}
