import { describe, it, expect } from "vitest";
import { productPhotoSources } from "../product-photo-sources";
const base = "https://project.supabase.co";
const full = base + "/storage/v1/object/public/amoli-product-photos/abc-def/123-456/1920-480/full.webp";
describe("product photo variants", () => {
  it("derives the thumbnail and actual widths without paid transformations", () => {
    const result = productPhotoSources(full, base)!;
    expect(result.thumb).toBe(full.replace("full.webp", "thumb.webp"));
    expect(result.srcSet).toBe(result.thumb + " 480w, " + full + " 1920w");
  });
  it("supports high-quality JPEG fallback for Safari", () => {
    const jpeg = full.replace(".webp", ".jpg");
    expect(productPhotoSources(jpeg, base)?.thumb).toBe(jpeg.replace("full.jpg", "thumb.jpg"));
  });
  it("supports preserved WebP with JPEG thumbnail on Safari", () => {
    const mixed = full.replace("1920-480", "1920-480-jpg");
    expect(productPhotoSources(mixed, base)?.thumb).toBe(mixed.replace("full.webp", "thumb.jpg"));
  });
  it("uses adaptive variants without tiny thumbnails in the gallery", () => {
    const src=full.replace("1920-480","1920-480-jpg-v640_jpg_960_jpg_1280_jpg");
    const result=productPhotoSources(src,base)!;
    expect(result.variantCount).toBe(3);
    expect(result.gallerySrcSet).toContain("w640.jpg 640w");
    expect(result.gallerySrcSet).not.toContain("thumb.");
    expect(result.srcSet).toContain("thumb.jpg 480w");
    expect(result.gallerySrcSet).toContain("full.webp 1920w");
    expect(productPhotoSources(src.replace("640_jpg","480_jpg"),base)).toBeNull();
  });
  it("preserves legacy inputs", () => {
    for (const src of ["data:image/jpeg;base64,abc", "/products/old.jpg", "ph:#123", "blob:x", "https://other.com/photo.webp"]) expect(productPhotoSources(src, base)).toBeNull();
  });
  it("does not accept another bucket, origin or invalid dimensions", () => {
    for (const src of [full.replace("project.", "other."), full.replace("amoli-product-photos", "other"), full.replace("1920-480", "480-600"), full + "?x=1"]) expect(productPhotoSources(src, base)).toBeNull();
  });
  it("supports original PNG above 2400 pixels and saved correction source", () => {
    const png=full.replace("1920-480","4032-600-jpg").replace("full.webp","full.png");
    expect(productPhotoSources(png,base)?.thumb).toBe(png.replace("full.png","thumb.jpg"));
    const corrected=full.replace("1920-480","1920-480-opng");
    expect(productPhotoSources(corrected,base)?.original).toBe(corrected.replace("full.webp","original.png"));
    expect(productPhotoSources(full,base)?.original).toBeNull();
  });
  it("does not advertise a duplicate width for a small source", () => {
    expect(productPhotoSources(full.replace("1920-480", "400-400"), base)?.srcSet).toBeUndefined();
  });
});
