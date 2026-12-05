import sharp from "sharp";
import { VARIANT_SPECS, type VariantName } from "./image-variants.ts";

/**
 * Crea las dos versiones a partir de la foto original. La decodifica una sola
 * vez (reducida al tamaño de la vista previa), la endereza según el EXIF y la
 * pasa a sRGB. Nunca agranda una foto pequeña.
 */
export async function renderVariants(input: Buffer): Promise<Record<VariantName, Buffer>> {
  const { preview, thumb } = VARIANT_SPECS;
  const { data, info } = await sharp(input, { failOn: "none", limitInputPixels: 300_000_000 })
    .rotate()
    .resize({ width: preview.maxSize, height: preview.maxSize, fit: "inside", withoutEnlargement: true })
    .toColourspace("srgb")
    .raw()
    .toBuffer({ resolveWithObject: true });
  const raw = { raw: { width: info.width, height: info.height, channels: info.channels } };
  const [previewBuf, thumbBuf] = await Promise.all([
    sharp(data, raw).webp({ quality: preview.quality }).toBuffer(),
    sharp(data, raw)
      .resize({ width: thumb.maxSize, height: thumb.maxSize, fit: "inside", withoutEnlargement: true })
      .webp({ quality: thumb.quality })
      .toBuffer(),
  ]);
  return { preview: previewBuf, thumb: thumbBuf };
}
