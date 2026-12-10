import { getSupabase, useSupabaseBackend } from "./data/supabase/client";
import { PRODUCT_PHOTO_BUCKET } from "./product-photo-sources";
import { isCatalogPreview } from "./data/preview-mode";
import { photoDimensions, PRODUCT_PHOTO_PROFILE } from "./product-photo-profile";

export const productPhotoStorageEnabled = useSupabaseBackend && process.env.NEXT_PUBLIC_PRODUCT_IMAGE_STORAGE === "true";
export const productPhotoQualityEnabled = isCatalogPreview || productPhotoStorageEnabled;
const MAX_INPUT = 35 * 1024 * 1024;
const MAX_OUTPUT = 3 * 1024 * 1024;
export interface PreparedPhoto {
  preview: string;
  full: Blob;
  thumb: Blob;
  fullWidth: number;
  fullHeight: number;
  thumbWidth: number;
  quality: number;
  originalWidth: number;
  originalHeight: number;
  originalBytes: number;
  id: string;
  uploaded?: string;
}
function canvasBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob(blob => {
    if (!blob || blob.type !== "image/webp") reject(new Error("Este navegador no permite generar WebP. Utiliza una versión actualizada."));
    else resolve(blob);
  }, "image/webp", quality));
}
async function encode(bitmap: ImageBitmap, side: number, qualities: number[], target: number) {
  const { width: targetWidth, height: targetHeight } = photoDimensions(bitmap.width, bitmap.height, side);
  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const width = canvas.width;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo procesar la fotografía.");
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  try {
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    let blob: Blob | undefined;
    let quality = qualities[0];
    for (const q of qualities) {
      blob = await canvasBlob(canvas, q);
      quality = q;
      if (blob.size <= target) break;
    }
    if (!blob || blob.size > MAX_OUTPUT) throw new Error("La foto optimizada supera 3 MB. Prueba una imagen más ligera.");
    return { blob, width, height: targetHeight, quality };
  } finally { canvas.width = 1; canvas.height = 1; }
}
function previewData(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("No se pudo generar la vista previa."));
    reader.readAsDataURL(blob);
  });
}
export async function prepareProductPhoto(file: File): Promise<PreparedPhoto> {
  if (!file.type.startsWith("image/") || file.size > MAX_INPUT) throw new Error("Selecciona una imagen válida de hasta 35 MB.");
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file); }
  catch { throw new Error("Formato de imagen no compatible. Prueba JPEG, PNG o WebP."); }
  try {
    const profile = PRODUCT_PHOTO_PROFILE;
    const full = await encode(bitmap, profile.fullSide, [...profile.fullQualities], profile.fullTarget);
    const thumb = await encode(bitmap, profile.thumbSide, [...profile.thumbQualities], profile.thumbTarget);
    // Each selection has its own stable ID for retry without overwriting other photos.
    const id = crypto.randomUUID();
    return { preview: await previewData(full.blob), full: full.blob, thumb: thumb.blob, fullWidth: full.width, fullHeight: full.height, thumbWidth: thumb.width, quality: full.quality, originalWidth: bitmap.width, originalHeight: bitmap.height, originalBytes: file.size, id };
  } finally { bitmap.close(); }
}
export async function uploadProductPhoto(photo: PreparedPhoto): Promise<string> {
  // Development uses the exact same optimized bytes, saved by the existing local repo.
  // Never call production Storage or Auth from a preview.
  if (isCatalogPreview) return photo.preview;
  if (!productPhotoStorageEnabled) throw new Error("Storage no está habilitado.");
  if (photo.uploaded) return photo.uploaded;
  const sb = getSupabase();
  const { data, error: authError } = await sb.auth.getUser();
  if (authError || !data.user || data.user.is_anonymous) throw new Error("Inicia sesión nuevamente para subir fotografías.");
  const bucket = sb.storage.from(PRODUCT_PHOTO_BUCKET);
  const prefix = `${data.user.id}/${photo.id}/${photo.fullWidth}-${photo.thumbWidth}/`;
  const fullPath = prefix + "full.webp", thumbPath = prefix + "thumb.webp";
  // Retries use unique per-selection paths. No existing product files are overwritten.
  const options = { contentType: "image/webp", cacheControl: "31536000", upsert: false };
  const full = await bucket.upload(fullPath, photo.full, options);
  if (full.error) throw new Error("No se pudo subir la foto: " + full.error.message);
  const thumb = await bucket.upload(thumbPath, photo.thumb, options);
  if (thumb.error) {
    await bucket.remove([fullPath]);
    throw new Error("No se pudo subir la miniatura: " + thumb.error.message);
  }
  photo.uploaded = bucket.getPublicUrl(fullPath).data.publicUrl;
  return photo.uploaded;
}
