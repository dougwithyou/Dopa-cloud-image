/** Direcciones que ya usa la app: un estudio no puede tomarlas como booking_slug. */
export const RESERVED_STUDIO_SLUGS = new Set([
  "acceso", "api", "auth", "dashboard", "design", "enlace-caducado", "g", "onboarding", "pedido", "portal",
  "preview", "tienda", "login", "signup", "forgot-password", "reset-password", "reserva", "factura", "contrato",
  "terminos", "privacidad", "terms", "privacy", "legal",
  "unete", "embajadores", "join", "ambassadors", "waitlist", "r", "lista", "referidos",
  "admin", "app", "www", "static", "public", "favicon", "robots", "sitemap",
  "offline", "icons", "sw.js", "app.webmanifest",
  // Prefijos de idioma de las páginas públicas (hidopacloud.com/es).
  "es", "en",
]);
