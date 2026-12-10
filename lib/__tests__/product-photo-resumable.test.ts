import { describe, expect, it, vi } from "vitest";
import { RESUMABLE_CHUNK_BYTES, uploadResumablePhoto } from "../product-photo-resumable";

const calls = vi.hoisted(() => ({
  started: vi.fn(),
  resumed: vi.fn(),
  created: vi.fn(),
}));
vi.mock("tus-js-client", () => ({
  Upload: class {
    constructor(_file: Blob, private options: { onSuccess: () => void; onProgress?: (bytes: number) => void }) {
      calls.created(options);
    }
    findPreviousUploads() { return Promise.resolve([{ uploadUrl: "saved-upload" }]); }
    resumeFromPreviousUpload(upload: unknown) { calls.resumed(upload); }
    start() {
      calls.started();
      this.options.onProgress?.(128);
      this.options.onSuccess();
    }
  },
}));

describe("resumable photo upload", () => {
  it("reuses a partial upload and reports progress for the same immutable object path", async () => {
    const onProgress = vi.fn();
    const endpoint = "https://project.storage.supabase.co/storage/v1/upload/resumable";
    await uploadResumablePhoto({
      endpoint, token: "test-token", bucket: "amoli-product-photos",
      path: "user/photo/full.jpg", blob: new Blob(["photo"], { type: "image/jpeg" }), onProgress,
    });

    const options = calls.created.mock.calls[0][0];
    expect(options.chunkSize).toBe(RESUMABLE_CHUNK_BYTES);
    expect(options.metadata.objectName).toBe("user/photo/full.jpg");
    expect(await options.fingerprint()).toContain("user/photo/full.jpg");
    expect(calls.resumed).toHaveBeenCalledWith({ uploadUrl: "saved-upload" });
    expect(calls.started).toHaveBeenCalledOnce();
    expect(onProgress).toHaveBeenCalledWith(128);
  });
});
