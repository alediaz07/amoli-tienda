import { describe, expect, it } from "vitest";
import { photoDimensions, PRODUCT_PHOTO_PROFILE } from "../product-photo-profile";
describe("high quality photo profile", () => {
  it("doubles the previous maximum side for portrait and landscape originals", () => {
    expect(photoDimensions(3200, 4000, PRODUCT_PHOTO_PROFILE.fullSide)).toEqual({width:1920,height:2400});
    expect(photoDimensions(4000, 3200, PRODUCT_PHOTO_PROFILE.fullSide)).toEqual({width:2400,height:1920});
  });
  it("does not upscale small photos and preserves proportions in thumbnails", () => {
    expect(photoDimensions(600, 800, 2400)).toEqual({width:600,height:800});
    expect(photoDimensions(3200, 4000, 600)).toEqual({width:480,height:600});
    expect(photoDimensions(1, 9999, 600)).toEqual({width:1,height:600});
  });
  it("preserves the quality floor and rejects invalid input", () => {
    expect(Math.min(...PRODUCT_PHOTO_PROFILE.fullQualities)).toBe(0.90);
    expect(() => photoDimensions(0, 800, 2400)).toThrow();
  });
});
