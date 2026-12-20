import type { NextConfig } from "next";

/*
 * Content Security Policy. Los orígenes de fuera que usa la app:
 * - Supabase (sesión, base de datos, fotos públicas de las landings): *.supabase.co
 * - Cloudflare R2 (fotos y videos con URL firmada, subidas directas): *.r2.cloudflarestorage.com
 * - Google Fonts (tipografías de las galerías): fonts.googleapis.com y fonts.gstatic.com
 * - Meta Pixel (opcional, en las landings del fotógrafo): connect.facebook.net y www.facebook.com
 * - Cloudflare Turnstile (captcha invisible de los formularios públicos): challenges.cloudflare.com
 * - Stripe: solo redirecciones a Checkout, portal de facturación y Connect.
 * Los scripts en línea de Next.js obligan a 'unsafe-inline' (sin nonces la
 * política igual limita de dónde se cargan scripts, plugins, <base> y envíos).
 */
const isDev = process.env.NODE_ENV === "development";
// Absoluto: los subdominios y dominios propios de los estudios también avisan a la app.
const REPORT_URI = `${(process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/+$/, "")}/api/csp-report`;
const R2 = "https://*.r2.cloudflarestorage.com";
const SUPABASE = isDev ? "http://127.0.0.1:54321 ws://127.0.0.1:54321" : "https://*.supabase.co wss://*.supabase.co";
const cspDirectives = (frameAncestors: string) =>
  [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://connect.facebook.net https://challenges.cloudflare.com`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    `img-src 'self' data: blob: ${SUPABASE.split(" ")[0]} ${R2} https://www.facebook.com`,
    `media-src 'self' blob: ${SUPABASE.split(" ")[0]} ${R2}`,
    `connect-src 'self' ${SUPABASE} ${R2} https://connect.facebook.net https://www.facebook.com https://challenges.cloudflare.com${isDev ? " ws:" : ""}`,
    "frame-src 'self' blob: https://challenges.cloudflare.com",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://checkout.stripe.com https://billing.stripe.com https://connect.stripe.com",
    `frame-ancestors ${frameAncestors}`,
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
    `report-uri ${REPORT_URI}`,
  ].join("; ");
// Lo que ya se aplica: nada de plugins, <base> ni marcos ajenos. El resto de la
// política va primero en modo aviso (Report-Only) para ver en los registros si
// algo se bloquearía antes de aplicarla.
const cspEnforced = (frameAncestors: string) => `object-src 'none'; base-uri 'self'; frame-ancestors ${frameAncestors}`;

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Fotos de las landings de Reservas (bucket público booking-media).
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.supabase.co", pathname: "/storage/v1/object/public/**" },
      // Supabase local (solo al desarrollar).
      ...(process.env.NODE_ENV === "development" ? [{ protocol: "http" as const, hostname: "127.0.0.1", pathname: "/storage/v1/object/public/**" }] : []),
    ],
    // Supabase local responde en 127.0.0.1 (nunca en producción).
    dangerouslyAllowLocalIP: process.env.NODE_ENV === "development",
  },
  // Enlaces anteriores en español de la lista de espera y embajadores.
  async redirects() {
    return [
      { source: "/unete", destination: "/join", permanent: true },
      { source: "/unete/estado/:code", destination: "/join/status/:code", permanent: true },
      { source: "/embajadores", destination: "/ambassadors", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Content-Security-Policy", value: cspEnforced("'none'") },
          { key: "Content-Security-Policy-Report-Only", value: cspDirectives("'none'") },
        ],
      },
      // Portada (inglés y español): el CDN de Vercel la guarda 5 minutos y, mientras
      // arma la nueva, sirve la anterior. Con sesión o con otro idioma preferido, el
      // proxy redirige antes de llegar a la caché.
      ...["/", "/es"].map((source) => ({
        source,
        headers: [{ key: "Vercel-CDN-Cache-Control", value: "max-age=300, stale-while-revalidate=86400" }],
      })),
      // Panel, galerías, contratos, facturas, pedidos y reservas: nunca en los buscadores.
      {
        source: "/:area(dashboard|onboarding|portal|acceso|g|contrato|factura|pedido|tienda|reserva|r)/:rest*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      // Las vistas previas del sitio web y de las plantillas se ven dentro del panel (mismo origen).
      {
        source: "/preview/landing-template",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: cspEnforced("'self'") },
          { key: "Content-Security-Policy-Report-Only", value: cspDirectives("'self'") },
        ],
      },
      {
        source: "/preview/website",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: cspEnforced("'self'") },
          { key: "Content-Security-Policy-Report-Only", value: cspDirectives("'self'") },
        ],
      },
    ];
  },
};

export default nextConfig;
