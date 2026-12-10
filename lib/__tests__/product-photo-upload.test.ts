import { afterEach, describe, expect, it, vi } from "vitest";
import { prepareProductPhoto } from "../product-photo-upload";

afterEach(() => vi.unstubAllGlobals());

describe("original product photos", () => {
  it.each([
    { mime: "image/jpeg", header: [0xff, 0xd8, 0xff, 0xe0] },
    { mime: "image/png", header: [0x89, 0x50, 0x4e, 0x47] },
    { mime: "image/webp", header: [...Buffer.from("RIFF0000WEBP")] },
  ])("stores the selected $mime bytes and renders a separate thumbnail", async ({ mime, header }) => {
    const original = new File([new Uint8Array(header)], "foto", { type: mime });
    const decode = vi.fn().mockResolvedValue({ width: 5464, height: 8192, close: vi.fn() });
    vi.stubGlobal("createImageBitmap", decode);
    vi.stubGlobal("document", {
      createElement: () => ({
        width: 0,
        height: 0,
        getContext: () => ({ drawImage: vi.fn() }),
        toBlob: (callback: (blob: Blob) => void, type: string) => callback(new Blob(["thumbnail"], { type })),
      }),
    });
    vi.stubGlobal("FileReader", class {
      result = "data:image/webp;base64,dGh1bWJuYWls";
      onload?: () => void;
      readAsDataURL() { this.onload?.(); }
    });

    const photo = await prepareProductPhoto(original);

    expect(photo.full).toBe(original);
    expect(photo.preserved).toBe(true);
    expect([photo.fullWidth, photo.fullHeight]).toEqual([5464, 8192]);
    expect(photo.thumb).not.toBe(photo.full);
    expect(photo.thumbWidth).toBe(400);
    expect(decode).toHaveBeenCalledOnce();
  });
});
