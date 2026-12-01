import { publicFontClasses } from "@/lib/public-fonts";

/** Factura pública para ver y pagar. */
export default function FacturaLayout({ children }: { children: React.ReactNode }) {
  return <div className={`bk-public ${publicFontClasses} min-h-dvh font-body antialiased`}>{children}</div>;
}
