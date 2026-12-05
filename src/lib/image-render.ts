import sharp from "sharp";
import { VARIANT_SPECS, type VariantName } from "./image-variants.ts";

/**
 * Crea las versiones a partir de la foto original. La decodifica una sola vez
 * (reducida al tamaño de la vista previa), la endereza según el EXIF y la pasa
 * a sRGB. Nunca agranda una foto pequeña. No copia los metadatos (ubicación,
 * cámara) a ninguna versión.
 */
export async function renderVariants(input: Buffer): Promise<Record<VariantName, Buffer>> {
  const { preview, thumb, social } = VARIANT_SPECS;
  const { data, info } = await sharp(input, { failOn: "none", limitInputPixels: 300_000_000 })
    .rotate()
    .resize({ width: preview.maxSize, height: preview.maxSize, fit: "inside", withoutEnlargement: true })
    .toColourspace("srgb")
    .raw()
    .toBuffer({ resolveWithObject: true });
  const raw = { raw: { width: info.width, height: info.height, channels: info.channels } };
  const fit = (max: number) => ({ width: max, height: max, fit: "inside" as const, withoutEnlargement: true });
  const [previewBuf, thumbBuf, socialBuf] = await Promise.all([
    sharp(data, raw).webp({ quality: preview.quality }).toBuffer(),
    sharp(data, raw).resize(fit(thumb.maxSize)).webp({ quality: thumb.quality }).toBuffer(),
    sharp(data, raw)
      .resize(fit(social.maxSize))
      .withIccProfile("srgb")
      .jpeg({ quality: social.quality, mozjpeg: true, chromaSubsampling: "4:4:4" })
      .toBuffer(),
  ]);
  return { preview: previewBuf, thumb: thumbBuf, social: socialBuf };
}
