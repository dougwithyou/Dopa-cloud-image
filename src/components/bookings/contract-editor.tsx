"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useI18n } from "@/i18n/client";
import { DEFAULT_CONTRACT_TEMPLATE, DEFAULT_CONTRACT_TEMPLATE_ES } from "@/lib/contracts/template";
import { contractMarkdownToHtml } from "@/lib/contracts/markdown";
import { createContract, draftContractWithAi, sendContract, updateContract } from "@/app/dashboard/bookings/contract-actions";
import type { AiCredits } from "@/lib/ai-credits";
import { AiCreditsNote } from "@/components/bookings/ai-credits-note";

type Option = { id: string; label: string };

/** Crear o editar un contrato (traído de Dopa Booking: NewContractForm + ContractEditor). */
export function ContractEditor({
  contract,
  bookings = [],
  customers = [],
  aiCredits,
}: {
  contract?: { id: string; title: string; content: string; status: "draft" | "sent" };
  bookings?: Option[];
  customers?: Option[];
  aiCredits: AiCredits;
}) {
  const { t, locale } = useI18n();
  const c = t.bookings.contracts;
  const router = useRouter();
  const template = (lang: string) => (lang === "en" ? DEFAULT_CONTRACT_TEMPLATE : DEFAULT_CONTRACT_TEMPLATE_ES);
  const [lang, setLang] = useState(locale === "en" ? "en" : "es");
  const [title, setTitle] = useState(contract?.title ?? (locale === "en" ? "Photography Services Agreement" : c.titleDefault));
  const [content, setContent] = useState(contract?.content ?? template(lang));
  const [bookingId, setBookingId] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [prompt, setPrompt] = useState("");
  const [preview, setPreview] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, run] = useTransition();
  const [aiPending, runAi] = useTransition();
  const [credits, setCredits] = useState(aiCredits);

  function writeWithAi() {
    if (!prompt.trim()) return;
    if (content.trim() && content !== template(lang) && !window.confirm(c.ai.confirmReplace)) return;
    setMessage(null);
    runAi(async () => {
      const res = await draftContractWithAi(prompt);
      if (res?.credits) setCredits(res.credits);
      if (res?.content) setContent(res.content);
      else if (!(res?.credits && res.credits.remaining <= 0)) setMessage({ ok: false, text: res?.error ?? t.bookings.editor.ai.failed });
    });
  }

  function save(andSend: boolean) {
    setMessage(null);
    run(async () => {
      if (!contract) {
        const res = await createContract({ title, content, bookingId, customerId });
        if (res.error || !res.id) return setMessage({ ok: false, text: res.error ?? t.errors.couldNotSave });
        router.push(`/dashboard/bookings/contracts/${res.id}`);
        return;
      }
      const res = andSend ? await sendContract(contract.id, { title, content }) : await updateContract(contract.id, { title, content });
      setMessage(res?.error ? { ok: false, text: res.error } : { ok: true, text: res?.message ?? c.saved });
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <section className="space-y-3 rounded-[26px] bg-dash-blue-soft p-5">
        <h2 className="font-semibold">✦ {c.ai.title}</h2>
        <textarea
          className="input !bg-white"
          rows={3}
          maxLength={2000}
          value={prompt}
          placeholder={c.ai.placeholder}
          onChange={(e) => setPrompt(e.target.value)}
          aria-label={c.ai.title}
        />
        <p className="text-xs text-neutral-600">{c.ai.help}</p>
        <button type="button" className="btn-primary" disabled={aiPending || !prompt.trim() || credits.remaining <= 0} onClick={writeWithAi}>
          {aiPending ? c.ai.generating : c.ai.generate}
        </button>
        <AiCreditsNote credits={credits} />
      </section>

      <section className="card space-y-4 p-5">
        {!contract ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="label">{c.fromBooking}</span>
              <select className="input" value={bookingId} onChange={(e) => setBookingId(e.target.value)}>
                <option value="">{c.noBooking}</option>
                {bookings.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="label">{c.customer}</span>
              <select className="input" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                <option value="">{c.noCustomer}</option>
                {customers.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
              </select>
            </label>
          </div>
        ) : null}
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <label className="block">
            <span className="label">{c.contractTitle}</span>
            <input className="input" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className="block">
            <span className="label">{c.language}</span>
            <span className="flex gap-2">
              <select className="input !w-auto" value={lang} onChange={(e) => setLang(e.target.value)}>
                <option value="es">Español</option>
                <option value="en">English</option>
              </select>
              <button type="button" className="btn-ghost text-sm" onClick={() => setContent(template(lang))}>{c.resetTemplate}</button>
            </span>
          </label>
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between">
            <span className="label !mb-0">{c.content}</span>
            <div className="seg">
              <button type="button" aria-current={!preview ? "page" : undefined} onClick={() => setPreview(false)}>✎</button>
              <button type="button" aria-current={preview ? "page" : undefined} onClick={() => setPreview(true)}>👁</button>
            </div>
          </div>
          {preview ? (
            <div
              className="min-h-64 rounded-xl bg-[#f4f4f7] p-4 text-sm leading-relaxed [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:mt-3 [&_h3]:font-semibold [&_li]:ml-4 [&_li]:list-disc [&_p]:mt-2"
              dangerouslySetInnerHTML={{ __html: contractMarkdownToHtml(content) }}
            />
          ) : (
            <textarea className="input font-mono text-[13px] leading-relaxed" rows={18} value={content} onChange={(e) => setContent(e.target.value)} />
          )}
          <p className="mt-1 text-xs text-neutral-500">{c.contentHelp}</p>
        </div>
      </section>

      {message ? (
        <p role="status" className={`rounded-lg px-3 py-2 text-sm ${message.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>{message.text}</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {contract ? (
          <>
            <button type="button" className="btn-primary" disabled={pending} onClick={() => save(true)}>{c.send}</button>
            <button type="button" className="btn-secondary" disabled={pending} onClick={() => save(false)}>{c.save}</button>
          </>
        ) : (
          <button type="button" className="btn-primary" disabled={pending || !title.trim()} onClick={() => save(false)}>{c.create}</button>
        )}
      </div>
      {contract ? <p className="text-xs text-neutral-500">{c.sendHelp}</p> : null}
    </div>
  );
}
