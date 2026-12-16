import { describe, expect, it } from "vitest";
import { canWarmPhoto, nextGalleryPhoto, nextPhotoRequest } from "../photo-prefetch";

describe("safe photo prefetch", () => {
  it("preloads only the next photo, optionally wraps, ignores duplicates", () => {
    expect(nextGalleryPhoto(["a","b","c"], 0)).toBe("b");
    expect(nextGalleryPhoto(["a","b","c"], 2)).toBeUndefined();
    expect(nextGalleryPhoto(["a","b","c"], 2, true)).toBe("a");
    expect(nextGalleryPhoto(["a","a"], 0)).toBeUndefined();
    expect(nextGalleryPhoto(["a"], 0, true)).toBeUndefined();
  });
  it("does not warm photos on slow, metered, mobile or low-memory devices", () => {
    expect(canWarmPhoto(1440, {effectiveType:"4g", downlink:15}, 8)).toBe(true);
    expect(canWarmPhoto(800)).toBe(false);
    expect(canWarmPhoto(1440, {saveData:true})).toBe(false);
    expect(canWarmPhoto(1440, {effectiveType:"3g"})).toBe(false);
    expect(canWarmPhoto(1440, {downlink:2})).toBe(false);
    expect(canWarmPhoto(1440, undefined, 2)).toBe(false);
    expect(canWarmPhoto(1440, undefined, 8, true)).toBe(false);
  });
  it("does not modify original URLs and rejects placeholders", () => {
    const a = "https://example.com/a.jpg", b = "https://example.com/b.jpg";
    expect(nextPhotoRequest(a, b, a)).toBe(b);
    expect(nextPhotoRequest(a, a, a)).toBeUndefined();
    expect(nextPhotoRequest(a, "ph:#fff", a)).toBeUndefined();
  });
});
