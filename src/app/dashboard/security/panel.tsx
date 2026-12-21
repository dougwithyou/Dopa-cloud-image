"use client";

import { useActionState, useState, useTransition } from "react";
import { FormMessage, SubmitButton } from "@/components/submit-button";
import { useI18n } from "@/i18n/client";
import { confirmEnroll, disableMfa, startEnroll } from "@/lib/mfa-actions";

type Enrolling = { factorId: string; qr: string; secret: string };

export function SecurityPanel({ enrolled, factorId, next }: { enrolled: boolean; factorId: string | null; next?: string }) {
  const s = useI18n().t.security;
  const [enrolling, setEnrolling] = useState<Enrolling | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [starting, startTransition] = useTransition();
  const [confirmState, confirmAction] = useActionState(confirmEnroll, null);
  const [disableState, disableAction] = useActionState(disableMfa, null);
  const justEnabled = Boolean(confirmState?.message);
  const justDisabled = Boolean(disableState?.message);

  if ((enrolled && !justDisabled) || justEnabled) {
    return (
      <div className="mt-5 space-y-4">
        <p className="flex items-center gap-2 font-semibold">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" aria-hidden />
          {s.statusOn}
        </p>
        <FormMessage state={justEnabled ? confirmState : disableState} />
        {factorId ? (
          <form
            action={disableAction}
            onSubmit={(e) => {
              if (!confirm(s.disableConfirm)) e.preventDefault();
            }}
          >
            <input type="hidden" name="factorId" value={factorId} />
            <SubmitButton className="btn-secondary" pendingLabel={s.confirming}>
              {s.disable}
            </SubmitButton>
          </form>
        ) : null}
      </div>
    );
  }

  if (!enrolling) {
    return (
      <div className="mt-5 space-y-4">
        <p className="flex items-center gap-2 font-semibold">
          <span className="h-2.5 w-2.5 rounded-full bg-neutral-300" aria-hidden />
          {s.statusOff}
        </p>
        {justDisabled ? <FormMessage state={disableState} /> : null}
        {startError ? <FormMessage state={{ error: startError }} /> : null}
        <button
          type="button"
          className="btn-primary"
          disabled={starting}
          onClick={() =>
            startTransition(async () => {
              setStartError(null);
              const r = await startEnroll();
              if ("error" in r) setStartError(r.error);
              else setEnrolling(r);
            })
          }
        >
          {starting ? s.confirming : s.start}
        </button>
      </div>
    );
  }

  return (
    <form action={confirmAction} className="mt-5 space-y-5">
      <input type="hidden" name="factorId" value={enrolling.factorId} />
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <div>
        <p className="font-medium">{s.step1}</p>
        {/* El QR viene de Supabase como SVG (data:). */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={enrolling.qr} alt="" width={180} height={180} className="mt-3 rounded-xl border border-neutral-200 bg-white p-2" />
        <p className="mt-3 text-sm text-neutral-600">{s.manual}</p>
        <code className="mt-1 block rounded-lg bg-neutral-100 px-3 py-2 font-mono text-sm break-all select-all">{enrolling.secret}</code>
      </div>
      <div>
        <label className="label" htmlFor="mfa-code">{s.step2}</label>
        <input
          className="input max-w-[12rem] text-center font-mono text-lg tracking-[0.4em]"
          id="mfa-code"
          name="code"
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
          autoComplete="one-time-code"
          required
        />
      </div>
      <FormMessage state={confirmState} />
      <div className="flex flex-wrap gap-2">
        <SubmitButton className="btn-primary" pendingLabel={s.confirming}>
          {s.confirm}
        </SubmitButton>
        <button type="button" className="btn-secondary" onClick={() => setEnrolling(null)}>
          {s.cancel}
        </button>
      </div>
    </form>
  );
}
