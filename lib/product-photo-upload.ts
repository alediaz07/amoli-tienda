import { getSupabase, useSupabaseBackend } from "./data/supabase/client";
import { PRODUCT_PHOTO_BUCKET } from "./product-photo-sources";

export const productPhotoStorageEnabled = useSupabaseBackend && process.env.NEXT_PUBLIC_PRODUCT_IMAGE_STORAGE === "true";
const MAX_INPUT = 35 * 1024 * 1024;
const MAX_OUTPUT = 3 * 1024 * 1024;
export interface PreparedPhoto {
  preview: string;
  full: Blob;
  thumb: Blob;
  fullWidth: number;
  thumbWidth: number;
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
  const ratio = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
  canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
  const width = canvas.width;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo procesar la fotografía.");
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  try {
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    let blob: Blob | undefined;
    for (const q of qualities) {
      blob = await canvasBlob(canvas, q);
      if (blob.size <= target) break;
    }
    if (!blob || blob.size > MAX_OUTPUT) throw new Error("La foto optimizada supera 3 MB. Prueba una imagen más ligera.");
    return { blob, width };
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
    const full = await encode(bitmap, 2400, [0.95, 0.93, 0.91, 0.90], 500_000);
    const thumb = await encode(bitmap, 600, [0.85, 0.80, 0.75], 60_000);
    // Each selection has its own stable ID for retry without overwriting other photos.
    const id = crypto.randomUUID();
    return { preview: await previewData(full.blob), full: full.blob, thumb: thumb.blob, fullWidth: full.width, thumbWidth: thumb.width, id };
  } finally { bitmap.close(); }
}
export async function uploadProductPhoto(photo: PreparedPhoto): Promise<string> {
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
