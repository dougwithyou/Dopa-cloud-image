import { requireCreator } from "@/lib/auth";
import { BusinessNameForm } from "../forms";
import { BrandLogoCard } from "@/components/brand-logo-card";
import { getI18n } from "@/i18n/server";
import { StudioAddressCard } from "@/components/studio-address-card";
import { studioRootDomain } from "@/lib/domains/urls";
import { appUrl } from "@/lib/env";
import { DomainCard } from "@/components/domain-card";
import { limitsFor } from "@/lib/plans";
import { customDomainsConfigured } from "@/lib/domains/custom";
import { UploadTokensCard } from "@/components/upload-tokens-card";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.account.brand.meta };
}

export default async function BrandPage() {
  const { creator, supabase } = await requireCreator();
  const b = (await getI18n()).t.account.brand;
  const { data: tokens } = await supabase
    .from("creator_upload_tokens")
    .select("id, name, token_prefix, created_at, last_used_at")
    .eq("creator_id", creator.id)
    .is("revoked_at", null)
    .order("created_at", { ascending: false });
  const { data: domain } = await supabase.from("creator_domains").select("domain, status, dns").eq("creator_id", creator.id).maybeSingle();

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="dash-title">{b.title}</h1>
        <p className="mt-2 text-neutral-600">{b.lead}</p>
      </div>

      <section className="card space-y-4 p-6">
        <div>
          <h2 className="font-semibold">{b.nameTitle}</h2>
          <p className="mt-1 text-sm text-neutral-500">{b.nameHelp}</p>
        </div>
        <BusinessNameForm value={creator.business_name} />
      </section>

      <StudioAddressCard
        key={creator.booking_slug ?? "none"}
        initialSlug={creator.booking_slug}
        rootDomain={studioRootDomain()}
        appOrigin={appUrl()}
      />

      <DomainCard
        initial={domain ?? null}
        allowed={limitsFor(creator.plan).customDomain}
        hasAddress={Boolean(creator.booking_slug)}
        configured={customDomainsConfigured()}
      />

      <BrandLogoCard
        name={creator.business_name}
        initialLight={creator.brand_logo_url}
        initialDark={creator.brand_logo_dark_url}
      />

      <UploadTokensCard tokens={tokens ?? []} />
    </div>
  );
}
