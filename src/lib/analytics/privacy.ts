// Qué se manda a Web Analytics de Vercel: solo la ruta, sin consulta ni
// fragmento (ahí puede ir un correo o un código). Las áreas privadas o con
// enlaces secretos no se cuentan. Puro (se prueba con node).

/** Primeros segmentos de ruta que no se cuentan: panel, galerías, contratos, pagos, enlaces secretos. */
const PRIVATE = new Set([
  "dashboard",
  "onboarding",
  "portal",
  "acceso",
  "preview",
  "design",
  "reset-password",
  "g",
  "contrato",
  "factura",
  "pedido",
  "tienda",
  "reserva",
  "r",
  "auth",
  "api",
]);

/** URL que se manda a Web Analytics, o null para no contar la visita. */
export function analyticsUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  const parts = url.pathname.split("/").filter(Boolean);
  const first = parts[0] === "es" ? parts[1] : parts[0];
  if (first && PRIVATE.has(first)) return null;
  // El código de la lista de espera es personal: se cuenta la página, no el código.
  const path = url.pathname.replace(/^(\/(?:es\/)?join\/status)\/[^/]+/, "$1/[code]");
  return `${url.origin}${path}`;
}
