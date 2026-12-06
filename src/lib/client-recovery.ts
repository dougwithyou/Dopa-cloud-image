import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendClientRecoveryEmail } from "@/lib/email";
import type { HostStudio } from "@/lib/domains/host";
import type { Locale } from "@/i18n/config";

// Pedidos recientes por correo, para no mandar correos en ráfaga (por instancia).
const recent = new Map<string, number>();
const COOLDOWN_MS = 60_000;

/**
 * "Olvidé mi contraseña" en la dirección de un estudio: el enlace vuelve a esa
 * misma dirección (la sesión queda ahí) y el correo sale con la marca del
 * estudio. Solo para clientes de ese estudio con cuenta; si no, no se envía
 * nada (la respuesta al usuario es la misma, para no revelar correos).
 */
export async function sendStudioRecovery(opts: { studio: HostStudio; email: string; origin: string; locale: Locale }): Promise<void> {
  const key = `${opts.studio.id}:${opts.email}`;
  const last = recent.get(key);
  if (last && Date.now() - last < COOLDOWN_MS) return;
  recent.set(key, Date.now());
  if (recent.size > 2000) recent.clear();

  const admin = createAdminClient();
  const { data: client } = await admin
    .from("clients")
    .select("id")
    .eq("creator_id", opts.studio.id)
    .eq("email", opts.email)
    .not("user_id", "is", null)
    .limit(1)
    .maybeSingle();
  if (!client) return;

  const { data, error } = await admin.auth.admin.generateLink({ type: "recovery", email: opts.email });
  const hashed = data?.properties?.hashed_token;
  if (error || !hashed) {
    console.error("[recovery] no se pudo generar el enlace", error?.message);
    return;
  }
  const { data: creator } = await admin
    .from("creators")
    .select("booking_reply_to_email")
    .eq("id", opts.studio.id)
    .maybeSingle();
  const link = `${opts.origin}/auth/confirm?token_hash=${encodeURIComponent(hashed)}&type=recovery&next=${encodeURIComponent("/reset-password")}`;
  await sendClientRecoveryEmail({
    to: opts.email,
    studio: { name: opts.studio.name, logoUrl: opts.studio.logoUrl, replyTo: creator?.booking_reply_to_email ?? null },
    link,
    locale: opts.locale,
  });
}
