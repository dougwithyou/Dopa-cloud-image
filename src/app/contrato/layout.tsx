import { publicFontClasses } from "@/lib/public-fonts";

/** Contrato público para leer y firmar. */
export default function ContratoLayout({ children }: { children: React.ReactNode }) {
  return <div className={`bk-public ${publicFontClasses} min-h-dvh font-body antialiased`}>{children}</div>;
}
