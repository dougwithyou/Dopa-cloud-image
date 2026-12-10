"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/submit-button";
import { useI18n } from "@/i18n/client";
import { forgotPassword, login, resetPassword, signup } from "./actions";

export function LoginForm({ next }: { next?: string }) {
  const a = useI18n().t.auth;
  const [state, action] = useActionState(login, null);
  return (
    <form action={action} className="space-y-4">
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <div>
        <label className="label" htmlFor="email">{a.email}</label>
        <input className="input" id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div>
        <div className="flex items-center justify-between">
          <label className="label" htmlFor="password">{a.password}</label>
          <Link href="/forgot-password" className="mb-1 text-xs text-neutral-500 hover:text-neutral-900">
            {a.forgot}
          </Link>
        </div>
        <input className="input" id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingLabel={a.signingIn}>{a.signIn}</SubmitButton>
    </form>
  );
}

export function SignupForm({
  defaultEmail = "",
  invite = null,
  refCode = null,
}: {
  defaultEmail?: string;
  invite?: string | null;
  refCode?: string | null;
}) {
  const a = useI18n().t.auth;
  const [state, action] = useActionState(signup, null);
  return (
    <form action={action} className="space-y-4">
      {invite ? <input type="hidden" name="invite" value={invite} /> : null}
      {refCode ? <input type="hidden" name="ref" value={refCode} /> : null}
      <div>
        <label className="label" htmlFor="email">{a.email}</label>
        <input className="input" id="email" name="email" type="email" autoComplete="email" defaultValue={defaultEmail} required />
      </div>
      <div>
        <label className="label" htmlFor="password">{a.password}</label>
        <input
          className="input"
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          autoFocus={Boolean(defaultEmail)}
          required
        />
        <p className="mt-1 text-xs text-neutral-500">{a.minChars}</p>
      </div>
      <label className="flex items-start gap-3 text-sm leading-snug text-neutral-600">
        <input type="checkbox" name="accept_terms" required className="mt-0.5 h-4 w-4 shrink-0 accent-neutral-900" />
        <span>
          {a.accept.before}{" "}
          <Link href="/terminos" target="_blank" className="font-semibold text-neutral-900 underline underline-offset-2">
            {a.accept.terms}
          </Link>{" "}
          {a.accept.and}{" "}
          <Link href="/privacidad" target="_blank" className="font-semibold text-neutral-900 underline underline-offset-2">
            {a.accept.privacy}
          </Link>
          .
        </span>
      </label>
      <FormMessage state={state} />
      <SubmitButton pendingLabel={a.creatingAccount}>{a.createAccount}</SubmitButton>
    </form>
  );
}

export function ForgotPasswordForm() {
  const a = useI18n().t.auth;
  const [state, action] = useActionState(forgotPassword, null);
  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="email">{a.email}</label>
        <input className="input" id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingLabel={a.sending}>{a.sendLink}</SubmitButton>
    </form>
  );
}

export function ResetPasswordForm() {
  const a = useI18n().t.auth;
  const [state, action] = useActionState(resetPassword, null);
  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="password">{a.newPassword}</label>
        <input className="input" id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
      </div>
      <div>
        <label className="label" htmlFor="confirm">{a.repeatPassword}</label>
        <input className="input" id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={8} required />
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingLabel={a.processing}>{a.savePassword}</SubmitButton>
    </form>
  );
}
