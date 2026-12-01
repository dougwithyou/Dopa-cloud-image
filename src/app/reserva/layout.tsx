import { publicFontClasses } from "@/lib/public-fonts";

/** Páginas posteriores al pago de una reserva. */
export default function ReservaLayout({ children }: { children: React.ReactNode }) {
  return <div className={`bk-public ${publicFontClasses} min-h-dvh font-body antialiased`}>{children}</div>;
}
