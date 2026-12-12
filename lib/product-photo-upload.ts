import { getSupabase, useSupabaseBackend } from "./data/supabase/client";
import { PRODUCT_PHOTO_BUCKET } from "./product-photo-sources";
import { photoDimensions, PRODUCT_PHOTO_PROFILE } from "./product-photo-profile";
import { lanczosResize } from "./photo-resample";
import { NO_MOIRE, reduceMoire, measureMoire, type MoireOptions, type MoireStats } from "./product-photo-moire";

import { decodeProductPhoto, normalizeProductPhoto, type DecodedPhoto } from "./product-photo-file";
import { RESUMABLE_CHUNK_BYTES, uploadResumablePhoto } from "./product-photo-resumable";

// Explicit false is an emergency opt-out.
export const productPhotoStorageEnabled = useSupabaseBackend && process.env.NEXT_PUBLIC_PRODUCT_IMAGE_STORAGE !== "false";
export const productPhotoQualityEnabled = !useSupabaseBackend || productPhotoStorageEnabled;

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
  preserved: boolean;
  source: File;
  moire: MoireOptions;
  moireStats?: MoireStats;
  id: string;
  uploaded?: string;
  uploadedPaths?: Set<string>;
}
/** Bound memory on mobile. For very large originals only, perform a preliminary
 * native reduction before the explicit low-pass filter. */
function drawAntialiased(bitmap: DecodedPhoto, canvas: HTMLCanvasElement, context: CanvasRenderingContext2D) {
  if(bitmap.width===canvas.width && bitmap.height===canvas.height) {
    context.drawImage(bitmap.source,0,0);return;
  }
  const source=document.createElement("canvas");
  const dim=photoDimensions(bitmap.width,bitmap.height,4096);
  source.width=dim.width;source.height=dim.height;
  try {
    const ctx=source.getContext("2d",{willReadFrequently:true});
    if(!ctx) throw new Error("No se pudo preparar el remuestreo.");
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
    ctx.drawImage(bitmap.source,0,0,dim.width,dim.height);
    const pixels=ctx.getImageData(0,0,dim.width,dim.height);
    const filtered=lanczosResize(pixels.data,dim.width,dim.height,canvas.width,canvas.height);
    const result=context.createImageData(canvas.width,canvas.height);
    result.data.set(filtered);
    context.putImageData(result,0,0);
  } finally {source.width=1;source.height=1;}
}
function canvasBlob(canvas: HTMLCanvasElement, quality: number, mime: "image/webp" | "image/jpeg"): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob(blob => {
    if (blob?.type === mime) resolve(blob);
    else reject(new Error("El navegador no admite este formato."));
  }, mime, quality));
}
async function encode(bitmap: DecodedPhoto, side: number, qualities: number[], target: number, mime: "image/webp" | "image/jpeg" = "image/webp", moire: MoireOptions = NO_MOIRE) {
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
    if (side === PRODUCT_PHOTO_PROFILE.thumbSide) {
      // A thumbnail doesn't need a second full-resolution canvas allocation.
      context.drawImage(bitmap.source, 0, 0, width, targetHeight);
    } else {
      drawAntialiased(bitmap, canvas, context);
    }
    let moireStats: MoireStats | undefined;
    if(moire.mode!=="off" && moire.strength>0){
      const image=context.getImageData(0,0,canvas.width,canvas.height);
      const filtered=reduceMoire(image.data,canvas.width,canvas.height,moire);
      moireStats=measureMoire(image.data,filtered,canvas.width,canvas.height,moire);
      image.data.set(filtered);
      context.putImageData(image,0,0);
    }
    if (mime === "image/jpeg") { context.save(); context.globalCompositeOperation = "destination-over"; context.fillStyle = "#ffffff"; context.fillRect(0, 0, canvas.width, canvas.height); context.restore(); }
    let blob: Blob | undefined;
    let quality = qualities[0];
    for (const q of qualities) {
      blob = await canvasBlob(canvas, q, mime);
      quality = q;
      if (blob.size <= target) break;
    }
    if (!blob || blob.size > MAX_OUTPUT) throw new Error("La foto optimizada supera 3 MB. Prueba una imagen más ligera.");
    return { blob, width, height: targetHeight, quality, moireStats };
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
export async function prepareProductPhoto(file: File, moire: MoireOptions = NO_MOIRE): Promise<PreparedPhoto> {
  const source = await normalizeProductPhoto(file);
  const bitmap = await decodeProductPhoto(source);
  try {
    const profile = PRODUCT_PHOTO_PROFILE;
    const probe = document.createElement("canvas");
    probe.width = probe.height = 1;
    let mime: "image/webp" | "image/jpeg" = "image/webp";
    try { await canvasBlob(probe, 0.9, "image/webp"); } catch { mime = "image/jpeg"; }
    const preserved = moire.mode === "off" || moire.strength === 0;
    const full = preserved
      ? { blob: source, width: bitmap.width, height: bitmap.height, quality: 1, moireStats: undefined }
      : await encode(bitmap, profile.fullSide, [...profile.fullQualities], profile.fullTarget, mime, moire);

    const finished = preserved ? bitmap : await decodeProductPhoto(full.blob);
    let thumb: Awaited<ReturnType<typeof encode>>;
    try { thumb = await encode(finished, profile.thumbSide, [...profile.thumbQualities], profile.thumbTarget, mime); }
    finally { if (!preserved) finished.close(); }

    const id = crypto.randomUUID();
    // Keep the editor's previews small and distinguish separate selections of the same image.
    const preview = (await previewData(thumb.blob)) + "#" + id;
    return { preview, full: full.blob, thumb: thumb.blob, fullWidth: full.width, fullHeight: full.height, thumbWidth: thumb.width, quality: full.quality, originalWidth: bitmap.width, originalHeight: bitmap.height, originalBytes: source.size, preserved, source, moire, moireStats: full.moireStats, id };
  } finally { bitmap.close(); }
}
export async function uploadProductPhoto(photo: PreparedPhoto, onProgress?: (percent: number) => void): Promise<string> {
  // Local demo keeps its existing independent repository.
  if (!useSupabaseBackend) return previewData(photo.full);
  if (!productPhotoStorageEnabled) throw new Error("Storage no está habilitado.");
  if (photo.uploaded) { onProgress?.(100); return photo.uploaded; }
  const sb = getSupabase();
  const { data, error: authError } = await sb.auth.getUser();
  if (authError || !data.user || data.user.is_anonymous) throw new Error("Inicia sesión nuevamente para subir fotografías.");
  const bucket = sb.storage.from(PRODUCT_PHOTO_BUCKET);
  const extensionFor = (mime:string) => mime==="image/jpeg"?"jpg":mime==="image/png"?"png":"webp";
  const extension = extensionFor(photo.full.type);
  const thumbExt = photo.thumb.type === "image/jpeg" ? "jpg" : "webp";
  // Actual width descriptors; no upscaling or duplicated sizes. Variants are produced
  // from the accepted full photo, so the correction stays consistent at every size.
  const variants: {width:number;blob:Blob;ext:string}[]=[];
  if (!photo.preserved) {
    const bitmap = await decodeProductPhoto(photo.full);
    try {
      for(const [side,target] of [[800,100000],[1200,180000],[1600,300000]]){
        if(side>=Math.max(bitmap.width,bitmap.height))continue;
        const dim=photoDimensions(bitmap.width,bitmap.height,side);
        if(dim.width<=photo.thumbWidth||dim.width>=photo.fullWidth||variants.some(v=>v.width===dim.width))continue;
        const result=await encode(bitmap,side,[0.93,0.91,0.89],target,photo.thumb.type==="image/jpeg"?"image/jpeg":"image/webp");
        variants.push({width:result.width,blob:result.blob,ext:result.blob.type==="image/jpeg"?"jpg":"webp"});
      }
    } finally { bitmap.close(); }
  }
  const descriptor=variants.length? "-v"+variants.map(v=>v.width+"_"+v.ext).join("_"):"";
  const suffix = extension === thumbExt ? "" : "-" + thumbExt;
  const originalExt=photo.preserved?null:extensionFor(photo.source.type);
  const prefix = `${data.user.id}/${photo.id}/${photo.fullWidth}-${photo.thumbWidth}${suffix}${descriptor}${originalExt?`-o${originalExt}`:""}/`;
  const fullPath = prefix + "full." + extension;
  const objects=[{path:fullPath,blob:photo.full},{path:prefix+"thumb."+thumbExt,blob:photo.thumb},...variants.map(v=>({path:prefix+"w"+v.width+"."+v.ext,blob:v.blob}))];
  if(originalExt) objects.push({path:prefix+"original."+originalExt,blob:photo.source});
  const uploaded = photo.uploadedPaths ??= new Set<string>();
  const total = objects.reduce((sum, item) => sum + item.blob.size, 0);
  let completed = 0;

  for (const object of objects) {
    if (!uploaded.has(object.path)) {
      try {
        if (object.blob.size >= RESUMABLE_CHUNK_BYTES) {
          const { data: sessionData, error } = await sb.auth.getSession();
          const session = sessionData.session;
          if (error || !session || session.user.id !== data.user.id) {
            throw new Error("Inicia sesión nuevamente para continuar la carga.");
          }
          const storage = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!);
          if (storage.hostname.endsWith(".supabase.co")) {
            storage.hostname = storage.hostname.replace(/\.supabase\.co$/, ".storage.supabase.co");
          }
          await uploadResumablePhoto({
            endpoint: new URL("/storage/v1/upload/resumable", storage).href,
            token: session.access_token,
            bucket: PRODUCT_PHOTO_BUCKET,
            path: object.path,
            blob: object.blob,
            onProgress: (bytes) => onProgress?.(Math.round((completed + bytes) / total * 100)),
          });
        } else {
          const result = await bucket.upload(object.path, object.blob, {
            contentType: object.blob.type, cacheControl: "31536000", upsert: false,
          });
          if (result.error) throw result.error;
        }
      } catch (error) {
        const detail = error instanceof Error ? error.message : "Revisa la conexión y vuelve a intentar.";
        throw new Error("No se pudo subir la fotografía. " + detail, { cause: error });
      }
      uploaded.add(object.path);
    }
    completed += object.blob.size;
    onProgress?.(Math.round(completed / total * 100));
  }
  photo.uploaded = bucket.getPublicUrl(fullPath).data.publicUrl;
  return photo.uploaded;
}
