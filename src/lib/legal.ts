import { FREE_GRACE_DAYS, FREE_PLAN, PLANS, PROMO_MONTHS, TRIAL_AI_CREDITS, TRIAL_DAYS } from "./plans.ts";

/**
 * Datos que usan los Términos y la Política de privacidad. Si cambia algo de
 * fondo (precios, comisiones, proveedores), sube LEGAL_VERSION: queda guardada
 * en la cuenta de cada fotógrafo que acepta al registrarse.
 */
export const LEGAL_VERSION = "2026-12-14";

/** Correo de contacto para temas legales y de privacidad (debe poder recibir correo). */
export const LEGAL_EMAIL = "hola@hidopacloud.com";

/**
 * Nombre legal de quien opera el servicio (por ejemplo "Hi Dopa Studio LLC") y
 * lugar cuyas leyes aplican (por ejemplo "el estado de Florida, Estados Unidos").
 * Mientras estén en null, los textos usan una redacción general.
 */
export const LEGAL_OPERATOR: string | null = null;
export const LEGAL_JURISDICTION: { es: string; en: string } | null = null;

export interface LegalFacts {
  app: string;
  site: string;
  email: string;
  operator: string | null;
  jurisdiction: string | null;
  updated: string;
  trialDays: number;
  promoMonths: number;
  graceDays: number;
  starterBookingFee: number;
  storeFees: { starter: number; pro: number; agency: number };
  /** Plan gratis: almacenamiento (GB), comisiones y plazo para bajar a ese espacio. */
  free: { storageGb: number; bookingFee: number; storeFee: number; graceDays: number };
  ai: { starter: number; pro: number; agency: number; trial: number };
}

export function legalFacts(opts: { app: string; site: string; graceDays: number; updated: string; jurisdiction: string | null }): LegalFacts {
  return {
    app: opts.app,
    site: opts.site,
    email: LEGAL_EMAIL,
    operator: LEGAL_OPERATOR,
    jurisdiction: opts.jurisdiction,
    updated: opts.updated,
    trialDays: TRIAL_DAYS,
    promoMonths: PROMO_MONTHS,
    graceDays: opts.graceDays,
    starterBookingFee: PLANS.entry.bookingFeePercent,
    free: {
      storageGb: Math.round(FREE_PLAN.storageBytes / 1024 ** 3),
      bookingFee: FREE_PLAN.bookingFeePercent,
      storeFee: FREE_PLAN.storeFeePercent,
      graceDays: FREE_GRACE_DAYS,
    },
    storeFees: { starter: PLANS.entry.storeFeePercent, pro: PLANS.medium.storeFeePercent, agency: PLANS.high.storeFeePercent },
    ai: {
      starter: PLANS.entry.aiCreditsMonthly,
      pro: PLANS.medium.aiCreditsMonthly,
      agency: PLANS.high.aiCreditsMonthly,
      trial: TRIAL_AI_CREDITS,
    },
  };
}

export interface LegalSection {
  id: string;
  title: string;
  paragraphs: readonly string[];
  items?: readonly string[];
}

export interface LegalDoc {
  title: string;
  lead: string;
  sections: readonly LegalSection[];
}
