// Tipos compartidos entre la galería (cliente) y el servidor. Sin imports.

/** Cómo llega la persona a la galería: portal (cliente con sesión) o enlace público. */
export type GalleryTarget = { kind: "portal"; projectId: string } | { kind: "share"; token: string };

export type DownloadRecord = {
  assetIds: string[];
  scope: "all" | "favorites" | "one";
  quality: "print" | "social";
  method: "zip" | "files" | "photos";
};
