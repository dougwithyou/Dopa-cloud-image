import { publicFontClasses } from "@/lib/public-fonts";
import { PoweredByBadge } from "@/components/powered-by-badge";

/** Páginas públicas de un estudio (catálogo y landings de Reservas). */
export default async function StudioLayout({ children, params }: { children: React.ReactNode; params: Promise<{ studio: string }> }) {
  const { studio } = await params;
  return (
    <div className={`bk-public ${publicFontClasses} min-h-dvh font-body antialiased`}>
      {children}
      {/* Plan Gratis: sello de la plataforma al pie. */}
      <PoweredByBadge slug={studio} />
    </div>
  );
}
