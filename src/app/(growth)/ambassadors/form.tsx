"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { useI18n } from "@/i18n/client";
import { CheckIcon } from "@/components/icons";
import { applyAmbassador } from "./actions";
import { Turnstile } from "@/components/security/Turnstile";

function Submit({ label, pending }: { label: string; pending: string }) {
  const { pending: busy } = useFormStatus();
  return (
    <button type="submit" disabled={busy} className="btn-primary w-full py-3">
      {busy ? pending : label}
    </button>
  );
}

export function AmbassadorForm() {
  const a = useI18n().t.growth.ambassadors;
  const [state, action] = useActionState(applyAmbassador, null);
  if (state?.done) {
    return (
      <div className="py-6 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-dash-yellow">
          <CheckIcon className="h-6 w-6" />
        </span>
        <p className="mt-4 text-xl font-semibold">{a.doneTitle}</p>
        <p className="mt-2 text-neutral-600">{a.done}</p>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-4">
      <Turnstile />
      <div className="hidden" aria-hidden>
        <label>
          Company
          <input name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="a-name">{a.name}</label>
          <input className="input" id="a-name" name="name" autoComplete="name" maxLength={120} required />
        </div>
        <div>
          <label className="label" htmlFor="a-email">{a.email}</label>
          <input className="input" id="a-email" name="email" type="email" autoComplete="email" required />
        </div>
        <div>
          <label className="label" htmlFor="a-ig">{a.instagram}</label>
          <input className="input" id="a-ig" name="instagram" placeholder="@" autoCapitalize="none" maxLength={200} required />
        </div>
        <div>
          <label className="label" htmlFor="a-fol">{a.followers}</label>
          <input className="input" id="a-fol" name="followers" inputMode="numeric" placeholder="12000" maxLength={12} required />
        </div>
        <fieldset className="sm:col-span-2">
          <legend className="label">{a.audience}</legend>
          <div className="mt-1 grid gap-2 sm:grid-cols-3">
            {(["photographers", "clients", "both"] as const).map((v) => (
              <label
                key={v}
                className="flex cursor-pointer items-center gap-2 rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm has-[:checked]:border-neutral-900 has-[:checked]:ring-2 has-[:checked]:ring-neutral-900/10"
              >
                <input type="radio" name="audience" value={v} required className="accent-neutral-900" />
                {a.audienceOptions[v]}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="flex items-start gap-3 text-sm sm:col-span-2">
          <input type="checkbox" name="teaches" className="mt-0.5 h-4 w-4 shrink-0 accent-neutral-900" />
          {a.teaches}
        </label>
        <div>
          <label className="label" htmlFor="a-sp">{a.specialty}</label>
          <input className="input" id="a-sp" name="specialty" maxLength={120} />
        </div>
        <div>
          <label className="label" htmlFor="a-city">{a.city}</label>
          <input className="input" id="a-city" name="city" maxLength={120} />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="a-links">{a.links}</label>
          <input className="input" id="a-links" name="links" placeholder={a.linksPlaceholder} maxLength={500} />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="a-plan">{a.contentPlan}</label>
          <textarea className="input min-h-28" id="a-plan" name="content_plan" placeholder={a.contentPlanPlaceholder} maxLength={1500} required />
        </div>
      </div>
      {state?.error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p> : null}
      {state?.message ? <p className="rounded-lg bg-dash-blue-soft px-3 py-2 text-sm text-neutral-800">{state.message}</p> : null}
      <Submit label={a.submit} pending={a.submitting} />
    </form>
  );
}
