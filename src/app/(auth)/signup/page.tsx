import Link from "next/link";
import { z } from "zod";
import { getI18n } from "@/i18n/server";
import { SignupForm } from "../forms";
import { TRIAL_DAYS } from "@/lib/plans";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.auth.signup.meta };
}

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const a = (await getI18n()).t.auth.signup;
  // Correo escrito en la portada (?email=): solo se usa si es válido.
  const email = z.email().max(254).safeParse((await searchParams).email);
  return (
    <>
      <h1 className="mb-1 text-xl font-semibold">{a.title}</h1>
      <p className="mb-6 text-sm text-neutral-500">{a.lead(TRIAL_DAYS)}</p>
      <SignupForm defaultEmail={email.success ? email.data : ""} />
      <p className="mt-6 text-center text-sm text-neutral-500">
        {a.haveAccount}{" "}
        <Link href="/login" className="font-semibold text-neutral-900">
          {a.signIn}
        </Link>
      </p>
    </>
  );
}
