import type { Metadata } from "next";
import { SessionCatalog, catalogMetadata } from "@/components/public/catalog/SessionCatalog";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ studio: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  return catalogMetadata((await params).studio);
}

/** Catálogo de sesiones del estudio (siempre aquí, tenga o no sitio web publicado). */
export default async function SessionsPage({ params }: Params) {
  return <SessionCatalog slug={(await params).studio} />;
}
