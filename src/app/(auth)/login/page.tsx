import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { LoginForm } from "../forms";
import { safeNextPath } from "@/lib/env";
import { getHostStudio } from "@/lib/domains/request";
import { getRegistrationMode } from "@/lib/growth/server";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { mfaPath } from "@/lib/mfa";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.auth.login.meta };
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  // Ya entró con la contraseña y le falta el código: directo al segundo paso.
  if ((await getSession()).mfaPending) redirect(mfaPath(next ? safeNextPath(next) : null));
  const { t } = await getI18n();
  const a = t.auth.login;
  // Con la lista de espera abierta, el registro pasa por /join (y lo dice).
  const waitlist = (await getRegistrationMode()) === "waitlist";
  // En la dirección de un estudio entran sus clientes: sin registro de creadores.
  const studio = await getHostStudio();
  return (
    <>
      <h1 className="mb-1 text-xl font-semibold">{a.title}</h1>
      <p className="mb-6 text-sm text-neutral-500">{studio ? a.studioLead : a.lead}</p>
      {error ? <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{a.badLink}</p> : null}
      <LoginForm next={next ? safeNextPath(next) : undefined} />
      {studio ? null : (
        <p className="mt-6 text-center text-sm text-neutral-500">
          {a.noAccount}{" "}
          <Link href={waitlist ? "/join" : "/signup"} className="font-semibold text-neutral-900">
            {waitlist ? t.growth.home.join : a.signUp}
          </Link>
        </p>
      )}
    </>
  );
}
