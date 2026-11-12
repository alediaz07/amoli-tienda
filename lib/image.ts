/** Reduce una foto a `maxSide` px y la devuelve como data URL. Con `keepAlpha` conserva la transparencia (PNG). */
export async function compressImage(file: File, maxSide = 1200, quality = 0.82, keepAlpha = false): Promise<string> {
  const bmp = await createImageBitmap(file);
  const r = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * r);
  c.height = Math.round(bmp.height * r);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return keepAlpha ? c.toDataURL("image/png") : c.toDataURL("image/jpeg", quality);
}
