// Reglas del plazo de 30 días al bajar al plan Gratis (puras, sin E/S: las usa
// el cron diario /api/cron/free-plan-storage y la página de Configuración).
import { FREE_GRACE_DAYS, FREE_PURGE_WARNING_DAYS } from "./plans.ts";

const DAY_MS = 86_400_000;
/** Margen por la hora variable del cron diario. */
const CRON_SLACK_MS = 3_600_000;

/**
 * Fecha del borrado automático: 30 días después de bajar a Gratis y nunca
 * antes de 7 días desde el aviso por correo (si el aviso salió tarde).
 */
export function purgeDate(downgradedAt: string | Date, warnedAt?: string | Date | null): Date {
  const byGrace = new Date(downgradedAt).getTime() + FREE_GRACE_DAYS * DAY_MS;
  const byWarning = warnedAt ? new Date(warnedAt).getTime() + FREE_PURGE_WARNING_DAYS * DAY_MS : 0;
  return new Date(Math.max(byGrace, byWarning));
}

export type FreePlanStep = "wait" | "warn" | "purge";

/**
 * Qué toca hoy con una cuenta en Gratis que sigue por encima del límite:
 * esperar, avisar (7 días antes del borrado) o borrar (si ya se avisó).
 */
export function freePlanStep(opts: { downgradedAt: string | Date; warnedAt: string | Date | null; now: Date }): FreePlanStep {
  const now = opts.now.getTime();
  if (!opts.warnedAt) {
    const warnFrom = purgeDate(opts.downgradedAt).getTime() - FREE_PURGE_WARNING_DAYS * DAY_MS;
    return now + CRON_SLACK_MS >= warnFrom ? "warn" : "wait";
  }
  return now + CRON_SLACK_MS >= purgeDate(opts.downgradedAt, opts.warnedAt).getTime() ? "purge" : "wait";
}

/**
 * Archivos a borrar para quedar dentro del límite, empezando por los más
 * antiguos. `files` puede venir en cualquier orden.
 */
export function pickOldestToDelete<T extends { id: string; size_bytes: number; created_at: string }>(
  files: T[],
  usedBytes: number,
  limitBytes: number,
): T[] {
  let excess = usedBytes - limitBytes;
  if (excess <= 0) return [];
  const sorted = [...files].sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
  const out: T[] = [];
  for (const f of sorted) {
    if (excess <= 0) break;
    out.push(f);
    excess -= Number(f.size_bytes);
  }
  return out;
}
