// Carritos abandonados (traído de Dopa Booking, api/cron/abandoned-carts).
// Función pura: agrupa holds vencidos por estudio + correo. Se prueba con
// node --test.

export const ABANDONED_MIN_AGE_MS = 45 * 60 * 1000;
export const ABANDONED_MAX_AGE_MS = 48 * 60 * 60 * 1000;
export const ABANDONED_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

export type HoldLike = {
  id: string;
  creator_id: string;
  client_email: string | null;
  created_at: string;
  expires_at: string;
  abandoned_email_sent_at: string | null;
};

export type Cart<T extends HoldLike> = { key: string; creatorId: string; email: string; latest: T; earliest: T; holds: T[] };

/**
 * Holds con correo, sin aviso enviado, ya vencidos y creados entre 45 min y
 * 48 h atrás, agrupados por estudio + correo (un solo correo por persona),
 * con el hold más reciente primero.
 */
export function abandonedCarts<T extends HoldLike>(holds: T[], now: number = Date.now()): Cart<T>[] {
  const eligible = holds.filter((h) => {
    if (!h.client_email || h.abandoned_email_sent_at) return false;
    const created = Date.parse(h.created_at);
    return Date.parse(h.expires_at) < now && created < now - ABANDONED_MIN_AGE_MS && created > now - ABANDONED_MAX_AGE_MS;
  });
  const groups = new Map<string, T[]>();
  for (const h of eligible) {
    const key = `${h.creator_id}|${h.client_email!.toLowerCase()}`;
    groups.set(key, [...(groups.get(key) ?? []), h]);
  }
  return [...groups.entries()].map(([key, list]) => {
    const sorted = [...list].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
    return {
      key,
      creatorId: sorted[0].creator_id,
      email: sorted[0].client_email!.toLowerCase(),
      latest: sorted[0],
      earliest: sorted[sorted.length - 1],
      holds: sorted,
    };
  });
}
