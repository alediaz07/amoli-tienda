import { decodeProductPhoto, normalizeProductPhoto } from "./product-photo-file";

/** Reduce la foto al tamaño indicado y conserva la transparencia cuando se solicita PNG. */
export async function compressImage(file: File, maxSide = 1200, quality = 0.82, keepAlpha = false): Promise<string> {
  const photo = await decodeProductPhoto(await normalizeProductPhoto(file, true));
  const canvas = document.createElement("canvas");
  try {
    const scale = Math.min(1, maxSide / Math.max(photo.width, photo.height));
    canvas.width = Math.max(1, Math.round(photo.width * scale));
    canvas.height = Math.max(1, Math.round(photo.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("El navegador no pudo preparar la foto.");
    ctx.drawImage(photo.source, 0, 0, canvas.width, canvas.height);
    const data = keepAlpha ? canvas.toDataURL("image/png") : canvas.toDataURL("image/jpeg", quality);
    if (data === "data:,") throw new Error("El navegador no pudo generar la foto. Prueba con un archivo más pequeño.");
    return data;
  } finally {
    photo.close();
    canvas.width = canvas.height = 1;
  }
}
