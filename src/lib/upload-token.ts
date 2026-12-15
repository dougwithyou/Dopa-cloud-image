import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import type { CreatorRow } from "@/types/database";

export const UPLOAD_TOKEN_PREFIX = "dpu_";
/** Máximo de tokens activos por creador. */
export const MAX_ACTIVE_UPLOAD_TOKENS = 5;

export function hashUploadToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Token nuevo (256 bits de entropía). Solo se devuelve en claro al crearlo. */
export function newUploadToken(): { token: string; hash: string; prefix: string } {
  const token = UPLOAD_TOKEN_PREFIX + randomBytes(32).toString("base64url");
  return { token, hash: hashUploadToken(token), prefix: token.slice(0, 8) };
}

/** Valor del encabezado `Authorization: Bearer <token>`; null si no hay. */
export function bearerFrom(req: Request): string | null | undefined {
  const header = req.headers.get("authorization");
  if (header === null) return undefined; // sin encabezado: sesión del navegador
  const m = /^Bearer\s+(\S+)$/i.exec(header.trim());
  return m ? m[1] : null; // null: encabezado presente pero mal formado
}

/** Creador dueño de un token activo, o null. Marca el último uso (como mucho cada minuto). */
export async function creatorForUploadToken(token: string): Promise<CreatorRow | null> {
  if (!token.startsWith(UPLOAD_TOKEN_PREFIX) || token.length > 200) return null;
  const admin = createAdminClient();
  const { data: row } = await admin
    .from("creator_upload_tokens")
    .select("id, creator_id, last_used_at")
    .eq("token_hash", hashUploadToken(token))
    .is("revoked_at", null)
    .maybeSingle();
  if (!row) return null;

  const { data: creator } = await admin.from("creators").select("*").eq("id", row.creator_id).maybeSingle();
  if (!creator) return null;

  if (!row.last_used_at || Date.now() - new Date(row.last_used_at).getTime() > 60_000) {
    await admin
      .from("creator_upload_tokens")
      .update({ last_used_at: new Date().toISOString() })
      .eq("id", row.id)
      .then(undefined, () => undefined);
  }
  return creator;
}
