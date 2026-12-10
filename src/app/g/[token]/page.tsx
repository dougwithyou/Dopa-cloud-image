import type { Metadata } from "next";
import { createAdminClient } from "@/lib/supabase/admin";
import { findSharedGallery, hasVisitorAccess } from "@/lib/share";
import { loadProjectContent } from "@/lib/project-content";
import { signMediaUrls } from "@/lib/asset-variants";
import { cache } from "react";
import { headers } from "next/headers";
import { findGalleryCover, shareCoverPath } from "@/lib/share-cover";
import { SHARE_CARD } from "@/lib/image-variants";
import { studioMetadata } from "@/lib/studio-meta";
import { StudioBrand } from "@/components/studio-brand";
import { ProjectView } from "@/components/templates/project-view";
import { GateForm } from "./gate-form";
import { loadStoreConfig } from "@/lib/store";
import { LanguageSwitch } from "@/components/language-switch";
import { getI18n } from "@/i18n/server";
import { getMessages } from "@/i18n/messages";
import { after } from "next/server";
import { recordView, resolveGalleryViewer, viewerFavorites } from "@/lib/gallery-activity/viewer";

export const dynamic = "force-dynamic";
// La misma consulta sirve a la metadata y a la página.
const loadGallery = cache(findSharedGallery);
const loadCover = cache(async (token: string) => {
  const gallery = await loadGallery(token);
  return gallery ? findGalleryCover(gallery) : null;
});

/** Origen del enlace tal como se compartió ({slug}.hidopacloud.com, dominio propio o la app). */
async function requestOrigin(): Promise<string | null> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) return null;
  const proto = h.get("x-forwarded-proto")?.split(",")[0] ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const { token } = await params;
  const [{ t }, gallery, cover, origin] = await Promise.all([getI18n(), loadGallery(token), loadCover(token), requestOrigin()]);
  const brand = gallery ? { name: gallery.businessName, logoUrl: gallery.brandLogoUrl } : null;
  const title = gallery?.title ?? t.portal.share.meta;
  if (!gallery) return studioMetadata(title, null, { robots: { index: false, follow: false } });
  // En el idioma del fotógrafo: WhatsApp y compañía no dicen el suyo.
  const description = getMessages(gallery.locale).portal.share.metaDescription(gallery.businessName);
  // Vista previa al compartir el enlace (WhatsApp, iMessage, Facebook): la foto de portada.
  const image = cover && origin ? { url: `${origin}${shareCoverPath(token, cover)}`, ...SHARE_CARD, alt: title } : null;
  return studioMetadata(title, brand, {
    description,
    robots: { index: false, follow: false },
    openGraph: { title, description, siteName: gallery.businessName, type: "website", ...(image ? { images: [image] } : {}) },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, ...(image ? { images: [image.url] } : {}) },
  });
}

/**
 * Galería compartida por enlace. Quien entra deja nombre, apellido y correo
 * (se guardan como contacto del creador) y después ve la galería.
 */
export default async function SharedGalleryPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const gallery = await loadGallery(token);
  const s = (await getI18n()).t.portal.share;

  if (!gallery) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center bg-neutral-50 px-4 text-center">
        <h1 className="text-2xl font-semibold">{s.unavailableTitle}</h1>
        <p className="mt-2 max-w-sm text-sm text-neutral-500">
          {s.unavailableText}
        </p>
      </main>
    );
  }

  const admin = createAdminClient();

  if (await hasVisitorAccess(gallery.id)) {
    const activity = { kind: "share" as const, token };
    const viewer = await resolveGalleryViewer(activity);
    const [content, store, favorites] = await Promise.all([
      loadProjectContent(admin, gallery.id),
      loadStoreConfig(gallery.id),
      viewer ? viewerFavorites(viewer) : [],
    ]);
    if (viewer) after(() => recordView(viewer));
    return (
      <ProjectView
        project={gallery}
        authorName={gallery.businessName}
        authorLogo={gallery.brandLogoUrl}
        authorLogoDark={gallery.brandLogoDarkUrl}
        posts={content.posts}
        library={content.library}
        downloadBase={`/api/share/${token}/download/`}
        store={store}
        activity={viewer ? activity : null}
        initialFavorites={favorites}
      />
    );
  }

  // Formulario de acceso, con la foto de portada de fondo.
  const coverRow = await loadCover(token);
  // Va desenfocada de fondo: basta la miniatura liviana.
  const coverUrl = coverRow ? (await signMediaUrls(coverRow, { stableForDay: true })).thumbUrl : null;

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-neutral-900 px-4 py-10">
      {coverUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- URL firmada de R2
        <img src={coverUrl} alt="" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-md" />
      ) : null}
      <div className="absolute inset-0 bg-black/40" />
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-2xl sm:p-8">
        {gallery.brandLogoUrl ? (
          <StudioBrand brand={{ name: gallery.businessName, logoUrl: gallery.brandLogoUrl }} className="mx-auto" />
        ) : (
          <p className="text-xs uppercase tracking-[0.3em] text-neutral-500">{gallery.businessName}</p>
        )}
        <h1 className="mt-3 font-serif text-3xl uppercase tracking-[0.12em]">{gallery.title}</h1>
        <p className="mb-6 mt-3 text-sm text-neutral-600">{s.lead}</p>
        <GateForm token={token} businessName={gallery.businessName} />
        <LanguageSwitch className="mt-5 text-neutral-500" />
      </div>
    </main>
  );
}
