import type { ProjectType } from "@/types/database";
import type { FeedMedia, FeedPostData } from "@/components/feed-post";
import { formatDate } from "@/lib/format";
import { parseDesign } from "@/lib/gallery-design";
import { InstagramFeedTemplate } from "./instagram-feed";
import { PhotoGalleryTemplate } from "./photo-gallery";
import type { StoreConfig } from "@/lib/store-types";
import { getI18n } from "@/i18n/server";
import type { GalleryTarget } from "@/lib/gallery-activity/types";

/** Título de una escena: la primera línea de su texto. */
export function sceneTitle(caption: string | null, index: number, fallback: (n: number) => string): string {
  const first = caption?.split("\n")[0]?.trim();
  return first ? first.slice(0, 80) : fallback(index + 1);
}

/** Elige la plantilla según el tipo de proyecto. Lo usan el portal y la vista previa. */
export async function ProjectView({
  project,
  authorName,
  authorLogo = null,
  authorLogoDark = null,
  posts,
  library,
  downloadBase,
  store,
  activity = null,
  initialFavorites = [],
}: {
  project: { title: string; type: ProjectType; created_at: string; design?: unknown };
  authorName: string;
  /** Logo del perfil de marca del fotógrafo. */
  authorLogo?: string | null;
  authorLogoDark?: string | null;
  posts: FeedPostData[];
  library: FeedMedia[];
  /** Ruta de descarga para visitantes del enlace público. */
  downloadBase?: string;
  /** Tienda de impresiones (solo galerías de fotos). */
  store?: StoreConfig | null;
  /** Quién ve la galería: activa favoritos y registra descargas (no en la vista previa). */
  activity?: GalleryTarget | null;
  initialFavorites?: string[];
}) {
  const { t, locale } = await getI18n();
  if (project.type === "photo_session") {
    return (
      <PhotoGalleryTemplate
        title={project.title}
        authorName={authorName}
        authorLogo={authorLogo}
        authorLogoDark={authorLogoDark}
        date={formatDate(project.created_at, locale)}
        items={library}
        scenes={posts.map((p, i) => ({ id: p.id, title: sceneTitle(p.caption, i, t.gallery.scene), media: p.media }))}
        design={parseDesign(project.design)}
        downloadBase={downloadBase}
        store={store}
        activity={activity}
        initialFavorites={initialFavorites}
      />
    );
  }
  return <InstagramFeedTemplate title={project.title} authorName={authorName} authorLogo={authorLogo} posts={posts} />;
}
