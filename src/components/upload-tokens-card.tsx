"use client";

import { useActionState } from "react";
import { useI18n } from "@/i18n/client";
import { CopyButton } from "@/components/copy-button";
import { createUploadToken, revokeUploadToken, type UploadTokenState } from "@/app/dashboard/brand/actions";
import { formatDate } from "@/lib/format";

export type UploadTokenView = { id: string; name: string; token_prefix: string; created_at: string; last_used_at: string | null };

/** Tokens personales de subida: generar (se muestra una vez) y revocar. */
export function UploadTokensCard({ tokens }: { tokens: UploadTokenView[] }) {
  const { t, locale } = useI18n();
  const u = t.account.uploadTokens;
  const [state, action, pending] = useActionState<UploadTokenState, FormData>(createUploadToken, null);

  return (
    <section className="card space-y-4 p-6">
      <div>
        <h2 className="font-semibold">{u.title}</h2>
        <p className="mt-1 text-sm text-neutral-500">{u.help}</p>
      </div>

      {state?.token ? (
        <div className="space-y-2 rounded-xl bg-green-50 p-4">
          <p className="text-sm font-medium text-green-800">{state.message}</p>
          <code className="block rounded-lg bg-white px-3 py-2 text-sm break-all">{state.token}</code>
          <div className="flex flex-wrap items-center gap-3">
            <CopyButton text={state.token} />
            <p className="text-xs text-green-800">{u.copyHint}</p>
          </div>
        </div>
      ) : null}
      {state?.error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p> : null}

      <form action={action} className="flex flex-wrap items-end gap-3">
        <label className="min-w-48 flex-1 text-sm">
          <span className="mb-1 block text-neutral-600">{u.nameLabel}</span>
          <input name="name" required maxLength={60} placeholder={u.namePlaceholder} className="input w-full" />
        </label>
        <button className="btn-primary" disabled={pending}>
          {u.create}
        </button>
      </form>

      {tokens.length === 0 ? (
        <p className="text-sm text-neutral-500">{u.none}</p>
      ) : (
        <ul className="divide-y divide-neutral-100">
          {tokens.map((k) => (
            <li key={k.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="font-medium">
                  {k.name} <span className="font-mono text-xs text-neutral-400">{k.token_prefix}…</span>
                </p>
                <p className="text-xs text-neutral-500">
                  {u.createdOn(formatDate(k.created_at, locale))} · {k.last_used_at ? u.lastUsed(formatDate(k.last_used_at, locale)) : u.neverUsed}
                </p>
              </div>
              <form action={revokeUploadToken}>
                <input type="hidden" name="id" value={k.id} />
                <button className="btn-secondary">{u.revoke}</button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
