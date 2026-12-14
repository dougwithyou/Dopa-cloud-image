import { appManifest } from "./manifest-data";

export const dynamic = "force-static";

export function GET() {
  return new Response(JSON.stringify(appManifest()), {
    headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=3600" },
  });
}
