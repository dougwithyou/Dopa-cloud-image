"use client";

import { useState, useTransition } from "react";
import { useI18n } from "@/i18n/client";
import type { AiCredits } from "@/lib/ai-credits";
import { MAX_HOME_BRIEF_LENGTH, type HomeCopy } from "@/lib/landing/home-ai-shared";
import { AiCreditsNote } from "@/components/bookings/ai-credits-note";
import { UploadButton } from "@/components/bookings/editor/upload-button";
import { FocalPointPicker } from "@/components/bookings/editor/focal-point-picker";
import { saveStudioHome, setLandingInCatalog, type HomeInput } from "@/app/dashboard/bookings/home/actions";

export type HomeDefaults = { title_es: string; title_en: string; lead_es: string; lead_en: string };

function Section({ title, help, children }: { title: string; help?: string; children: React.ReactNode }) {
  return (
    <section className="card space-y-4 p-5">
      <div>
        <h2 className="font-semibold">{title}</h2>
        {help ? <p className="mt-1 text-sm text-neutral-500">{help}</p> : null}
      </div>
      {children}
    </section>
  );
}

/** Textos, portada, contacto y formulario de la página principal del estudio. */
export function HomeEditor({
  initial,
  defaults,
  credits: initialCredits,
}: {
  initial: HomeInput;
  /** Textos de siempre: se ven como ejemplo en los campos vacíos. */
  defaults: HomeDefaults;
  credits: AiCredits;
}) {
  const { home: h, editor: e } = useI18n().t.bookings;
  const [state, setState] = useState<HomeInput>(initial);
  const [focalOpen, setFocalOpen] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string; field?: string } | null>(null);
  const [pending, run] = useTransition();

  const update = (patch: Partial<HomeInput>) => {
    setState((s) => ({ ...s, ...patch }));
    setMessage(null);
  };

  function save() {
    run(async () => {
      const res = await saveStudioHome(state);
      if (res?.error) setMessage({ ok: false, text: res.error, field: res.field });
      else if (res?.message) setMessage({ ok: true, text: res.message });
    });
  }

  const field = (key: "title_es" | "title_en" | "lead_es" | "lead_en", label: string, multiline: boolean) => (
    <div>
      <label className="label" htmlFor={`home-${key}`}>{label}</label>
      {multiline ? (
        <textarea
          id={`home-${key}`}
          className="input"
          rows={3}
          maxLength={600}
          value={state[key]}
          placeholder={defaults[key]}
          onChange={(ev) => update({ [key]: ev.target.value })}
        />
      ) : (
        <input
          id={`home-${key}`}
          className="input"
          maxLength={120}
          value={state[key]}
          placeholder={defaults[key].replaceAll("**", "")}
          onChange={(ev) => update({ [key]: ev.target.value })}
        />
      )}
    </div>
  );

  const contact = (
    key: "instagram" | "whatsapp" | "email" | "website",
    label: string,
    placeholder: string,
    inputMode: "text" | "tel" | "email" | "url",
    help?: string,
  ) => (
    <div>
      <label className="label" htmlFor={`home-${key}`}>{label}</label>
      <input
        id={`home-${key}`}
        className="input"
        value={state[key]}
        placeholder={placeholder}
        inputMode={inputMode}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        aria-invalid={message?.field === key || undefined}
        onChange={(ev) => update({ [key]: ev.target.value })}
      />
      {help ? <p className="mt-1 text-xs text-neutral-500">{help}</p> : null}
    </div>
  );

  const hasCopy = Boolean(state.title_es || state.title_en || state.lead_es || state.lead_en);

  return (
    <div className="space-y-6 pb-24">
      <Section title={h.textsTitle} help={h.textsHelp}>
        <HomeAiCard
          hasExistingCopy={hasCopy}
          credits={initialCredits}
          onApply={(copy) => update({ title_es: copy.title_es, title_en: copy.title_en, lead_es: copy.lead_es, lead_en: copy.lead_en })}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          {field("title_es", h.titleEs, false)}
          {field("title_en", h.titleEn, false)}
          {field("lead_es", h.leadEs, true)}
          {field("lead_en", h.leadEn, true)}
        </div>
      </Section>

      <Section title={h.coverTitle} help={h.coverHelp}>
        <div className="flex flex-wrap items-start gap-4">
          {state.cover_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={state.cover_url}
              alt=""
              className="h-28 w-44 rounded-xl object-cover"
              style={{ objectPosition: `${state.focal_x}% ${state.focal_y}%` }}
            />
          ) : null}
          <div className="flex flex-col gap-2">
            <UploadButton
              folder="hero"
              label={state.cover_url ? h.coverReplace : h.coverUpload}
              onError={(text) => setMessage({ ok: false, text })}
              onUploaded={(url) => {
                update({ cover_url: url, focal_x: 50, focal_y: 50 });
                setFocalOpen(true);
              }}
            />
            {state.cover_url ? (
              <>
                <button type="button" className="btn-ghost" onClick={() => setFocalOpen(true)}>
                  ⌖ {e.setCenter}
                </button>
                <button type="button" className="btn-ghost text-red-600" onClick={() => update({ cover_url: null, focal_x: 50, focal_y: 50 })}>
                  {h.coverRemove}
                </button>
              </>
            ) : null}
          </div>
        </div>
      </Section>

      <Section title={h.contactTitle} help={h.contactHelp}>
        <div className="grid gap-4 sm:grid-cols-2">
          {contact("instagram", h.instagram, h.instagramPlaceholder, "text")}
          {contact("whatsapp", h.whatsapp, h.whatsappPlaceholder, "tel", h.whatsappHelp)}
          {contact("email", h.email, h.emailPlaceholder, "email")}
          {contact("website", h.website, h.websitePlaceholder, "url")}
        </div>
      </Section>

      <Section title={h.requestTitle} help={h.showRequestHelp}>
        <label className="flex items-center gap-3 text-sm font-medium">
          <input type="checkbox" className="h-5 w-5" checked={state.show_request} onChange={(ev) => update({ show_request: ev.target.checked })} />
          {h.showRequest}
        </label>
      </Section>

      {focalOpen && state.cover_url ? (
        <FocalPointPicker
          imageUrl={state.cover_url}
          value={{ x: state.focal_x, y: state.focal_y }}
          onSave={(pt) => update({ focal_x: pt.x, focal_y: pt.y })}
          onClose={() => setFocalOpen(false)}
        />
      ) : null}

      {/* Barra fija para guardar: siempre a mano en el teléfono. */}
      <div className="dash-floatbar dash-tabbar fixed z-40 rounded-[28px] border border-black/[.06] px-4 py-3 shadow-[0_10px_30px_-8px_rgba(17,17,20,.22),0_2px_6px_rgba(17,17,20,.08)]">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-end gap-3">
          {message ? (
            <p role="status" className={`mr-auto text-sm ${message.ok ? "text-green-700" : "text-red-600"}`}>
              {message.text}
            </p>
          ) : null}
          <button type="button" className="btn-primary" disabled={pending} onClick={save}>
            {pending ? h.saving : h.save}
          </button>
        </div>
      </div>
    </div>
  );
}

/** "Rellenar con IA" para el título y la bienvenida (1 crédito). */
function HomeAiCard({
  hasExistingCopy,
  onApply,
  credits: initialCredits,
}: {
  hasExistingCopy: boolean;
  onApply: (copy: HomeCopy) => void;
  credits: AiCredits;
}) {
  const t = useI18n().t.bookings;
  const a = t.editor.ai;
  const ha = t.home.ai;
  const [brief, setBrief] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [credits, setCredits] = useState(initialCredits);
  const empty = credits.remaining <= 0;

  async function generate() {
    if (!brief.trim()) return;
    if (hasExistingCopy && !window.confirm(ha.confirmReplace)) return;
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch("/api/bookings/home/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brief }),
      });
      const data = (await res.json().catch(() => ({}))) as { copy?: HomeCopy; error?: string; credits?: AiCredits };
      if (data.credits) setCredits(data.credits);
      if (!res.ok || !data.copy) {
        if (data.error === "no_credits") return;
        setResult({
          ok: false,
          text: data.error === "ai_not_configured" ? a.notConfigured : data.error === "rate_limited" ? a.rateLimited : a.failed,
        });
        return;
      }
      onApply(data.copy);
      setResult({ ok: true, text: ha.done });
    } catch {
      setResult({ ok: false, text: a.network });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 rounded-[26px] bg-dash-blue-soft p-5">
      <h3 className="font-semibold">✦ {ha.title}</h3>
      <div>
        <label className="label" htmlFor="home-ai-brief">{ha.brief}</label>
        <textarea
          id="home-ai-brief"
          className="input !bg-white"
          rows={3}
          maxLength={MAX_HOME_BRIEF_LENGTH}
          value={brief}
          onChange={(e) => setBrief(e.target.value)}
          placeholder={ha.placeholder}
        />
        <p className="mt-1 text-xs text-neutral-600">{ha.help}</p>
      </div>
      {result ? (
        <p role="status" className={`rounded-lg px-3 py-2 text-sm ${result.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>
          {result.text}
        </p>
      ) : null}
      <button type="button" className="btn-primary" disabled={busy || !brief.trim() || empty} onClick={generate}>
        {busy ? a.generating : a.generate}
      </button>
      <AiCreditsNote credits={credits} />
    </div>
  );
}

/** Interruptor "Mostrar en la página principal" de una sesión (se guarda al tocarlo). */
export function CatalogToggle({ id, initial, label }: { id: string; initial: boolean; label: string }) {
  const [on, setOn] = useState(initial);
  const [pending, run] = useTransition();
  return (
    <label className="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        className="h-5 w-5"
        checked={on}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.checked;
          setOn(next);
          run(async () => {
            const res = await setLandingInCatalog({ id, show: next });
            if (res?.error) setOn(!next);
          });
        }}
      />
      {label}
    </label>
  );
}
