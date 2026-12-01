"use client";

import { setStudioTimeZone } from "./format";

/**
 * Fija la zona horaria del estudio para el flujo de reserva antes de que se
 * muestren horarios (se renderiza antes que BookingFlow).
 */
export function StudioTimeZone({ timeZone }: { timeZone: string }) {
  setStudioTimeZone(timeZone);
  return null;
}
