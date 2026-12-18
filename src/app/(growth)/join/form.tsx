"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { useI18n } from "@/i18n/client";
import { joinWaitlist } from "./actions";
import { Turnstile } from "@/components/security/Turnstile";

const SPECIALTIES = ["family", "weddings", "portraits", "newborn", "events", "boudoir", "commercial", "other"] as const;
const SESSIONS = ["1-4", "5-10", "11-20", "20+"] as const;

function Submit({ label, pending }: { label: string; pending: string }) {
  const { pending: busy } = useFormStatus();
  return (
    <button type="submit" disabled={busy} className="btn-primary w-full py-3">
      {busy ? pending : label}
    </button>
  );
}

export function JoinForm({ refCode, defaultEmail }: { refCode: string | null; defaultEmail: string }) {
  const { t } = useI18n();
  const j = t.growth.join;
  const [state, action] = useActionState(joinWaitlist, null);
  return (
    <form action={action} className="space-y-4">
      <Turnstile />
      {refCode ? <input type="hidden" name="ref" value={refCode} /> : null}
      <div className="hidden" aria-hidden>
        <label>
          Company
          <input name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="w-name">{j.name}</label>
          <input className="input" id="w-name" name="name" autoComplete="name" maxLength={120} required />
        </div>
        <div>
          <label className="label" htmlFor="w-email">{j.email}</label>
          <input className="input" id="w-email" name="email" type="email" autoComplete="email" defaultValue={defaultEmail} required />
        </div>
        <div>
          <label className="label" htmlFor="w-ig">{j.instagram}</label>
          <input className="input" id="w-ig" name="instagram" placeholder={j.instagramPlaceholder} autoCapitalize="none" maxLength={200} />
        </div>
        <div>
          <label className="label" htmlFor="w-pf">{j.portfolio}</label>
          <input className="input" id="w-pf" name="portfolio" placeholder={j.portfolioPlaceholder} inputMode="url" autoCapitalize="none" maxLength={300} />
        </div>
        <div>
          <label className="label" htmlFor="w-sp">{j.specialty}</label>
          <select className="input" id="w-sp" name="specialty" required defaultValue="">
            <option value="" disabled>
              —
            </option>
            {SPECIALTIES.map((s) => (
              <option key={s} value={s}>
                {t.growth.specialty[s]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="w-se">{j.sessions}</label>
          <select className="input" id="w-se" name="sessions" defaultValue="">
            <option value="">{j.sessionsNone}</option>
            {SESSIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="w-city">{j.city}</label>
          <input className="input" id="w-city" name="city" autoComplete="address-level2" maxLength={120} />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="w-tools">{j.tools}</label>
          <input className="input" id="w-tools" name="tools" placeholder={j.toolsPlaceholder} maxLength={300} />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="w-pain">{j.pain}</label>
          <textarea className="input min-h-24" id="w-pain" name="pain" placeholder={j.painPlaceholder} maxLength={1000} />
        </div>
      </div>
      {state?.error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p> : null}
      {state?.message ? <p className="rounded-lg bg-dash-blue-soft px-3 py-2 text-sm text-neutral-800">{state.message}</p> : null}
      <Submit label={j.submit} pending={j.submitting} />
      <p className="text-center text-xs text-neutral-500">{j.privacy}</p>
    </form>
  );
}
