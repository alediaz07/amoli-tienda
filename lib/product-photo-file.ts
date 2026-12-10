export const PRODUCT_PHOTO_ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif";
export const MAX_PHOTO_BYTES = 35 * 1024 * 1024;

export async function normalizeProductPhoto(file: File, allowOtherImages = false): Promise<File> {
  if (!file.size || file.size > MAX_PHOTO_BYTES) {
    throw new Error("Selecciona una foto válida de hasta 35 MB.");
  }

  // Some file pickers omit the MIME type, particularly for photos selected from Files.
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const text = new TextDecoder("ascii").decode(header);
  let mime: string;
  if (header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) {
    mime = "image/jpeg";
  } else if (header[0] === 0x89 && text.slice(1, 4) === "PNG") {
    mime = "image/png";
  } else if (text.startsWith("RIFF") && text.slice(8, 12) === "WEBP") {
    mime = "image/webp";
  } else if (text.slice(4, 8) === "ftyp" && (/^image\/hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name) || /^(heic|heix|hevc|hevx|mif1|msf1)$/.test(text.slice(8)))) {
    try {
      const { heicTo } = await import("heic-to/csp");
      const jpeg = await heicTo({ blob: file, type: "image/jpeg", quality: 0.96 });
      if (jpeg.size > MAX_PHOTO_BYTES) {
        throw new Error("El JPEG convertido supera los 35 MB.");
      }
      return new File([jpeg], file.name.replace(/\.hei[cf]$/i, "") + ".jpg", { type: "image/jpeg", lastModified: file.lastModified });
    } catch (error) {
      throw new Error("No se pudo convertir la foto HEIC/HEIF. Exporta la foto como JPEG e inténtalo de nuevo.", { cause: error });
    }
  } else if (allowOtherImages && file.type.startsWith("image/")) {
    return file;
  } else {
    throw new Error("Formato no compatible. Usa JPEG, PNG, WebP, HEIC o HEIF.");
  }

  return file.type === mime ? file : new File([file], file.name, { type: mime, lastModified: file.lastModified });
}

export async function decodeProductPhoto(blob: Blob) {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(blob);
      return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    } catch {
      // Try the browser's normal image decoder, including Safari's file decoding.
    }
  }

  const url = URL.createObjectURL(blob);
  const image = new Image();
  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("No se pudo abrir la foto. Verifica que el archivo sea una imagen válida."));
      image.src = url;
    });
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      close: () => { image.removeAttribute("src"); URL.revokeObjectURL(url); },
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

export type DecodedPhoto = Awaited<ReturnType<typeof decodeProductPhoto>>;
