import type { Metadata } from "next";
import { getLocale } from "@/i18n/server";
import { getTranslations } from "@/lib/public-i18n/server";
import { loadPublicContract } from "@/lib/contracts/server";
import { ContractSigningView } from "@/components/public/contracts/ContractSigningView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false } };

/** Contrato para leer y firmar: /contrato/{token}. */
export default async function ContractPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const locale = await getLocale();
  const t = await getTranslations({ locale, namespace: "contracts" });
  const found = await loadPublicContract(token);
  if ("error" in found) {
    const key = found.error === "void" ? "void" : "notFound";
    return (
      <main className="mx-auto min-h-dvh max-w-lg bg-parchment px-6 py-24 text-center text-ink">
        <h1 className="mb-3 font-display text-2xl font-black">{t(`${key}.title`)}</h1>
        <p className="font-body text-sm text-ink/70">{t(`${key}.body`)}</p>
      </main>
    );
  }
  const { contract, studio, customer } = found;
  return (
    <main className="min-h-dvh bg-parchment text-ink">
      <ContractSigningView
        token={token}
        locale={locale}
        initial={{
          id: contract.id,
          title: contract.title,
          content: contract.content,
          status: contract.status === "signed" ? "signed" : "sent",
          studioName: studio.business_name,
          providerSignerName: studio.provider_signer_name,
          providerSignatureUrl: studio.provider_signature_url,
          clientName: customer?.name ?? null,
          clientEmail: customer?.email ?? null,
          signerName: contract.signer_name,
          signedAt: contract.signed_at,
          pdfUrl: contract.status === "signed" ? `/api/contracts/${contract.public_token}/pdf` : null,
        }}
      />
    </main>
  );
}
