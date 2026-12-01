'use client';

import { LanguageSwitch } from '@/components/language-switch';

/** Selector EN · ES de la landing (usa el idioma del sitio, sin prefijo en la URL). */
export function LocaleSwitch() {
  return <LanguageSwitch className="font-body" />;
}
