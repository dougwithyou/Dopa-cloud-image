import { z } from "zod";
import { requireCreator } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { contractMarkdownToHtml } from "@/lib/contracts/markdown";
import { formatSlotDateTime, safeTimeZone } from "@/lib/bookings/time";
import { BackLink } from "@/components/back-home";
import { CopyButton } from "@/components/copy-button";
import { SubmitButton } from "@/components/submit-button";
import { ContractEditor } from "@/components/bookings/contract-editor";
import { getAiCredits } from "@/lib/ai-credits";
import { CONTRACT_BADGE } from "@/components/bookings/contract-badge";
import { deleteContract, voidContract } from "../../contract-actions";
import { studioLinks } from "@/lib/domains/urls";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.bookings.contracts.meta };
}

export default async function ContractPage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, creator } = await requireCreator();
  const { t, locale } = await getI18n();
  const c = t.bookings.contracts;
  const { id } = await params;
  const { data: contract } = z.uuid().safeParse(id).success
    ? await supabase.from("contracts").select("*").eq("id", id).maybeSingle()
    : { data: null };
  if (!contract) {
    return (
      <div className="space-y-4">
        <BackLink href="/dashboard/bookings/contracts">{c.title}</BackLink>
        <p className="text-neutral-500">{t.bookings.detail.notFound}</p>
      </div>
    );
  }
  const link = (await studioLinks(creator)).url(`/contrato/${contract.public_token}`);

  return (
    <div className="space-y-6">
      <BackLink href="/dashboard/bookings/contracts">{c.title}</BackLink>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="dash-title">{contract.title}</h1>
        <span className={`badge ${CONTRACT_BADGE[contract.status]}`}>{c.status[contract.status]}</span>
      </div>

      {contract.status === "sent" || contract.status === "signed" ? (
        <section className="card flex flex-wrap items-center gap-3 p-5">
          <span className="text-sm font-semibold">{c.link}</span>
          <span className="min-w-0 flex-1 truncate text-sm text-neutral-500">{link.replace(/^https?:\/\//, "")}</span>
          <CopyButton text={link} />
          {contract.status === "signed" ? (
            <a href={`/api/contracts/${contract.public_token}/pdf`} className="btn-primary">{c.downloadPdf}</a>
          ) : null}
        </section>
      ) : null}

      {contract.status === "signed" ? (
        <section className="card space-y-3 p-5">
          <p className="text-sm text-green-800">
            ✓ {c.signedBy(contract.signer_name ?? "", contract.signed_at ? formatSlotDateTime(contract.signed_at, locale, safeTimeZone(creator.timezone)) : "")}
            {contract.signer_email ? ` · ${contract.signer_email}` : ""}
          </p>
          <div
            className="text-sm leading-relaxed [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:mt-3 [&_h3]:font-semibold [&_li]:ml-4 [&_li]:list-disc [&_p]:mt-2"
            dangerouslySetInnerHTML={{ __html: contractMarkdownToHtml(contract.content) }}
          />
        </section>
      ) : contract.status === "void" ? (
        <p className="rounded-2xl bg-neutral-100 px-4 py-3 text-sm text-neutral-600">{c.voided}</p>
      ) : (
        <ContractEditor
          contract={{ id: contract.id, title: contract.title, content: contract.content, status: contract.status }}
          aiCredits={await getAiCredits(creator)}
        />
      )}

      {contract.status === "draft" || contract.status === "sent" ? (
        <div className="flex flex-wrap gap-2 border-t border-black/5 pt-4">
          <form action={voidContract}>
            <input type="hidden" name="id" value={contract.id} />
            <SubmitButton className="btn-ghost text-red-600" confirm={c.confirmVoid}>{c.voidContract}</SubmitButton>
          </form>
          {contract.status === "draft" ? (
            <form action={deleteContract}>
              <input type="hidden" name="id" value={contract.id} />
              <SubmitButton className="btn-ghost text-red-600" confirm={t.bookings.landings.confirmDelete}>{t.bookings.landings.delete}</SubmitButton>
            </form>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
