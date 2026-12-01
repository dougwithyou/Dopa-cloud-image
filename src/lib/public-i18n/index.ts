"use client";

import { useI18n } from "@/i18n/client";
import { translator, type Translator } from "./core";

export type { Translator } from "./core";

/** Igual que next-intl: t('clave', { valor }). */
export function useTranslations(namespace?: string): Translator {
  const { locale } = useI18n();
  return translator(locale, namespace);
}

export function useLocale(): "en" | "es" {
  return useI18n().locale;
}
