import { redirect } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { safeNextPath } from "@/lib/env";
import { needsMfaStep } from "@/lib/mfa";
import { createClient } from "@/lib/supabase/server";
import { MfaChallengeForm } from "./form";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.security.challengeTitle };
}

/** Segundo paso al entrar: el código de 6 dígitos de la app. */
export default async function MfaPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(next ? `/login?next=${encodeURIComponent(safeNextPath(next))}` : "/login");
  // Ya verificada (o sin app de códigos): sigue a donde iba.
  if (!(await needsMfaStep(supabase))) redirect(next ? safeNextPath(next) : "/auth/home");
  const s = (await getI18n()).t.security;
  return (
    <>
      <h1 className="mb-1 text-xl font-semibold">{s.challengeTitle}</h1>
      <p className="mb-6 text-sm text-neutral-500">{s.challengeLead}</p>
      <MfaChallengeForm next={next ? safeNextPath(next) : undefined} />
      <form action="/auth/signout" method="post" className="mt-6 text-center">
        <button type="submit" className="text-sm text-neutral-500 hover:text-neutral-900">
          {s.otherAccount}
        </button>
      </form>
    </>
  );
}
