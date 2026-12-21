import "server-only";
import { sendAdminAlert } from "@/lib/email";
import { createAdminClient } from "@/lib/supabase/admin";

/** Correos de los administradores de la plataforma (platform_admins). */
async function adminEmails(): Promise<string[]> {
  const db = createAdminClient();
  const { data: rows } = await db.from("platform_admins").select("user_id");
  const emails = await Promise.all(
    (rows ?? []).map(async (r) => (await db.auth.admin.getUserById(r.user_id)).data.user?.email ?? null),
  );
  return emails.filter((e): e is string => Boolean(e));
}

/** Avisa por correo a cada administrador. Nunca lanza: un aviso fallido no frena el proceso. */
export async function notifyPlatformAdmins(alert: Omit<Parameters<typeof sendAdminAlert>[0], "to">): Promise<void> {
  try {
    const to = await adminEmails();
    await Promise.all(to.map((email) => sendAdminAlert({ ...alert, to: email })));
  } catch (err) {
    console.error("[admin] No se pudo enviar el aviso", alert.subject, err);
  }
}
