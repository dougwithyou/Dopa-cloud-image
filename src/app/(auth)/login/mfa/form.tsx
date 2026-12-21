"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/submit-button";
import { useI18n } from "@/i18n/client";
import { verifyLoginCode } from "@/lib/mfa-actions";

export function MfaChallengeForm({ next }: { next?: string }) {
  const s = useI18n().t.security;
  const [state, action] = useActionState(verifyLoginCode, null);
  return (
    <form action={action} className="space-y-4">
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <div>
        <label className="label" htmlFor="code">{s.code}</label>
        <input
          className="input text-center font-mono text-lg tracking-[0.4em]"
          id="code"
          name="code"
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
          autoComplete="one-time-code"
          autoFocus
          required
        />
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingLabel={s.verifying}>{s.verify}</SubmitButton>
    </form>
  );
}
