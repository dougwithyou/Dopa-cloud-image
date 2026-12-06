import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { studioMetadata } from "@/lib/studio-meta";
import { hostBrand } from "@/lib/domains/request";
import { StudioBrand } from "@/components/studio-brand";

export async function generateMetadata() {
  const { t } = await getI18n();
  // Lo ve el cliente final: sin la marca de la plataforma (no se sabe de qué estudio venía).
  return studioMetadata(t.auth.expired.meta, await hostBrand());
}

export default async function LinkExpiredPage() {
  const [e, brand] = [(await getI18n()).t.auth.expired, await hostBrand()];
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      {brand ? <StudioBrand brand={brand} size="lg" className="mb-8" /> : null}
      <div className="card w-full max-w-sm p-6 text-center sm:p-8">
        <h1 className="mb-2 text-xl font-semibold">{e.title}</h1>
        <p className="text-sm text-neutral-600">{e.text}</p>
        <p className="mt-4 text-sm text-neutral-600">
          {e.havePassword}{" "}
          <Link href="/login" className="font-semibold text-neutral-900">{e.signIn}</Link>
        </p>
      </div>
    </main>
  );
}
