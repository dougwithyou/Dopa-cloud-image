import type { NextConfig } from "next";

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
        ],
      },
      // Las vistas previas del sitio web y de las plantillas se ven dentro del panel (mismo origen).
      {
        source: "/preview/landing-template",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
        ],
      },
      {
        source: "/preview/website",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
        ],
      },
    ];
  },
};

export default nextConfig;
