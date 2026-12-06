"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useI18n } from "@/i18n/client";
import { CopyButton } from "@/components/copy-button";
import { checkDomain, connectDomain, removeDomain, type DomainView } from "@/app/dashboard/brand/actions";

/** Dominio propio del estudio (Pro y Agencia): conectar, ver los DNS, comprobar y quitar. */
export function DomainCard({
  initial,
  allowed,
  hasAddress,
  configured,
}: {
  initial: DomainView | null;
  /** El plan incluye dominio propio. */
  allowed: boolean;
  /** Ya eligió su dirección (booking_slug). */
  hasAddress: boolean;
  /** El servidor tiene el token de Vercel. */
  configured: boolean;
}) {
  const d = useI18n().t.account.domain;
  const [domain, setDomain] = useState<DomainView | null>(initial);
  const [input, setInput] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, run] = useTransition();
  const [busy, setBusy] = useState<"connect" | "check" | "remove" | null>(null);

  function act(kind: "connect" | "check" | "remove", fn: () => ReturnType<typeof checkDomain>) {
    setBusy(kind);
    setMessage(null);
    run(async () => {
      const res = await fn();
      setDomain(res.domain);
      if (res.error) setMessage({ ok: false, text: res.error });
      else if (res.message) setMessage({ ok: res.domain?.status === "active" || kind === "remove", text: res.message });
      if (kind === "connect" && !res.error) setInput("");
      setBusy(null);
    });
  }

  const header = (
    <div>
      <h2 className="font-semibold">{d.title}</h2>
      <p className="mt-1 text-sm text-neutral-500">{d.help}</p>
    </div>
  );

  if (!allowed && !domain) {
    return (
      <section className="card space-y-4 p-6">
        {header}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-neutral-50 px-4 py-3">
          <p className="text-sm text-neutral-700">{d.planOnly}</p>
          <Link href="/dashboard/billing" className="btn-secondary">
            {d.upgrade}
          </Link>
        </div>
      </section>
    );
  }

  const status = domain?.status;
  const badge =
    status === "active"
      ? { text: d.active, cls: "bg-green-50 text-green-800" }
      : status === "error"
        ? { text: d.problem, cls: "bg-red-50 text-red-700" }
        : { text: d.pending, cls: "bg-amber-50 text-amber-800" };

  return (
    <section className="card space-y-4 p-6">
      {header}

      {!allowed && domain ? <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{d.errors.plan}</p> : null}

      {domain ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {status === "active" ? (
              <a
                href={`https://${domain.domain}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex max-w-full items-center gap-2 rounded-full bg-neutral-100 px-4 py-2 text-sm font-semibold break-all"
              >
                {domain.domain} <span className="text-neutral-400">↗</span>
              </a>
            ) : (
              <span className="rounded-full bg-neutral-100 px-4 py-2 text-sm font-semibold break-all">{domain.domain}</span>
            )}
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badge.cls}`}>{badge.text}</span>
          </div>

          {status === "active" ? <p className="text-sm text-neutral-600">{d.activeLead}</p> : null}
          {status === "error" ? <p className="text-sm text-neutral-600">{d.problemLead}</p> : null}

          {status === "pending" ? (
            <>
              <p className="text-sm text-neutral-600">{d.pendingLead}</p>
              <ul className="space-y-2">
                {domain.dns.map((r) => (
                  <li key={`${r.type}-${r.name}-${r.value}`} className="rounded-xl border border-neutral-200 p-3 text-sm">
                    <dl className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2">
                      <dt className="text-neutral-500">{d.colType}</dt>
                      <dd className="col-span-2 font-semibold">{r.type}</dd>
                      <dt className="text-neutral-500">{d.colName}</dt>
                      <dd className="min-w-0 font-mono break-all">{r.name}</dd>
                      <CopyButton text={r.name} label={d.copy} className="btn-secondary !px-3 !py-1 text-xs" />
                      <dt className="text-neutral-500">{d.colValue}</dt>
                      <dd className="min-w-0 font-mono break-all">{r.value}</dd>
                      <CopyButton text={r.value} label={d.copy} className="btn-secondary !px-3 !py-1 text-xs" />
                    </dl>
                  </li>
                ))}
              </ul>
              <details className="rounded-xl bg-neutral-50 px-4 py-3 text-sm">
                <summary className="cursor-pointer font-semibold">{d.guideTitle}</summary>
                <ul className="mt-2 space-y-1 text-neutral-700">
                  {d.guides.map(([name, steps]) => (
                    <li key={name}>
                      <span className="font-semibold">{name}:</span> {steps}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-neutral-500">{d.guideNote}</p>
              </details>
            </>
          ) : null}

          <div className="flex flex-wrap gap-2">
            {status !== "active" && allowed ? (
              <button type="button" className="btn-primary" disabled={pending} onClick={() => act("check", () => checkDomain())}>
                {busy === "check" ? d.checking : d.check}
              </button>
            ) : null}
            <button
              type="button"
              className="btn-secondary"
              disabled={pending}
              onClick={() => {
                if (window.confirm(d.removeConfirm)) act("remove", () => removeDomain());
              }}
            >
              {d.remove}
            </button>
          </div>
        </div>
      ) : !hasAddress ? (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{d.needAddress}</p>
      ) : !configured ? (
        <p className="rounded-lg bg-neutral-50 px-3 py-2 text-sm text-neutral-600">{d.notConfigured}</p>
      ) : (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            act("connect", () => connectDomain({ domain: input }));
          }}
        >
          <input
            className="input"
            aria-label={d.title}
            value={input}
            placeholder={d.placeholder}
            onChange={(e) => setInput(e.target.value)}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            inputMode="url"
            maxLength={253}
            required
          />
          <p className="text-sm text-neutral-500">{d.tip}</p>
          <button type="submit" className="btn-primary" disabled={pending || input.trim().length < 4}>
            {busy === "connect" ? d.connecting : d.connect}
          </button>
        </form>
      )}

      {message ? (
        <p role="status" className={`rounded-lg px-3 py-2 text-sm ${message.ok ? "bg-green-50 text-green-800" : "bg-amber-50 text-amber-800"}`}>
          {message.text}
        </p>
      ) : null}
    </section>
  );
}
