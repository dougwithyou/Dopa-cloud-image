import type { Messages } from "@/i18n/messages";
import type { VideoProbe } from "@/lib/video-probe";

/** Por qué no se acepta un video, en el idioma de quien sube. */
export function videoRejection(a: Messages["api"], probe: Exclude<VideoProbe, { ok: true }>): string {
  if (probe.reason === "codec") {
    // Los iPhone graban en HEVC por defecto: se explica cómo cambiarlo.
    const hevc = ["hvc1", "hev1", "dvh1", "dvhe"].includes(probe.fourcc);
    return hevc ? `${a.videoCodec(probe.codec)} ${a.videoIphoneTip}` : a.videoCodec(probe.codec);
  }
  if (probe.reason === "resolution") return a.videoResolution(probe.width, probe.height);
  return a.videoUnreadable;
}
