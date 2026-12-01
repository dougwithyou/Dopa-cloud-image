import { publicFontClasses } from "@/lib/public-fonts";

/** Páginas públicas de un estudio (catálogo y landings de Reservas). */
export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return <div className={`bk-public ${publicFontClasses} min-h-dvh font-body antialiased`}>{children}</div>;
}
