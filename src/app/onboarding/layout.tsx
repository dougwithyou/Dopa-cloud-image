import { platformMetadata } from "@/lib/studio-meta";

// Página del fotógrafo (no del cliente): pestaña con la marca de la plataforma.
export const metadata = platformMetadata;

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
