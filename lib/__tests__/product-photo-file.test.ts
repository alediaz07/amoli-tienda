import { afterEach, describe, expect, it, vi } from "vitest";
import { decodeProductPhoto, MAX_PHOTO_BYTES, normalizeProductPhoto } from "../product-photo-file";

const { fakeHeic } = vi.hoisted(() => ({
  fakeHeic: vi.fn(async () => new Blob([new Uint8Array([255, 216, 255, 224])], { type: "image/jpeg" })),
}));
vi.mock("heic-to/csp", () => ({ heicTo: fakeHeic }));
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("product photo input", () => {
  it("identifies a JPEG selected without a MIME type and preserves its bytes", async () => {
    const bytes = new Uint8Array([255, 216, 255, 224, 1, 2, 3]);
    const result = await normalizeProductPhoto(new File([bytes], "IMG_1234"));
    expect(result.type).toBe("image/jpeg");
    expect(new Uint8Array(await result.arrayBuffer())).toEqual(bytes);
  });

  it("converts a HEIC file to a browser- and Storage-compatible JPEG", async () => {
    const input = new File([new Uint8Array([0, 0, 0, 20]), "ftypheic"], "IMG_1234.HEIC");
    const result = await normalizeProductPhoto(input);
    expect(fakeHeic).toHaveBeenCalledWith(expect.objectContaining({ blob: input, type: "image/jpeg" }));
    expect(result.name).toBe("IMG_1234.jpg");
    expect(result.type).toBe("image/jpeg");
  });

  it("rejects unreadable and oversized input before decoding", async () => {
    await expect(normalizeProductPhoto(new File(["invalid"], "falso.jpeg", { type: "image/jpeg" }))).rejects.toThrow("Formato no compatible");
    const oversized = new File([new Uint8Array(MAX_PHOTO_BYTES + 1)], "grande.png");
    await expect(normalizeProductPhoto(oversized)).rejects.toThrow("35 MB");
  });

  it("uses the ordinary image decoder if createImageBitmap fails and releases the URL", async () => {
    vi.stubGlobal("createImageBitmap", vi.fn().mockRejectedValue(new Error("Decode failed")));
    const revoke = vi.spyOn(URL, "revokeObjectURL");
    class FallbackImage {
      naturalWidth = 5464;
      naturalHeight = 8192;
      onload?: () => void;
      set src(_value: string) { this.onload?.(); }
      removeAttribute() {}
    }
    vi.stubGlobal("Image", FallbackImage);
    const photo = await decodeProductPhoto(new Blob(["photo"]));
    expect([photo.width, photo.height]).toEqual([5464, 8192]);
    photo.close();
    expect(revoke).toHaveBeenCalledOnce();
  });
});
