import Image from "next/image";
import { Star } from "./ui";
import { desktopProductPhotoSrcSet } from "@/lib/desktop-product-photos";
import { productPhotoSources } from "@/lib/product-photo-sources";

/** Imagen de producto: archivo, data-URL subida desde admin, o placeholder "ph:#hex". */
export function ProductImage({
  src,
  alt,
  sizes = "(max-width:768px) 50vw, 25vw",
  priority = false,
  className = "",
  fullQuality = false,
  desktopPreview = false,
}: {
  src?: string;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  /** Large gallery images must never select the thumbnail. */
  fullQuality?: boolean;
  desktopPreview?: boolean;
}) {
  if (!src || src.startsWith("ph:")) {
    const hex = src?.startsWith("ph:") ? src.slice(3) : "#4A0F22";
    return (
      <div
        role="img"
        aria-label={alt}
        className={`relative flex h-full w-full items-center justify-center overflow-hidden ${className}`}
        style={{
          background: `radial-gradient(ellipse at 30% 20%, color-mix(in srgb, ${hex} 70%, white) 0%, ${hex} 60%, color-mix(in srgb, ${hex} 70%, black) 100%)`,
        }}
      >
        <Star size={72} className="twinkle relative" />
      </div>
    );
  }
  const storage = productPhotoSources(src);
  if (storage) {
    const desktopSrcSet = desktopPreview ? desktopProductPhotoSrcSet(src) : undefined;
    const originalImage = (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={storage.full} srcSet={fullQuality ? undefined : storage.srcSet} sizes={fullQuality ? undefined : sizes} alt={alt}
        loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"}
        decoding="async" className={`absolute inset-0 h-full w-full object-cover ${className}`} />
    );
    if (!desktopSrcSet) return originalImage;

    return (
      <picture>
        <source media="(min-width: 768px) and (hover: hover) and (pointer: fine)" srcSet={desktopSrcSet} sizes={sizes} />
        {originalImage}
      </picture>
    );
  }
  const unopt = src.startsWith("data:") || src.startsWith("blob:") || fullQuality;
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized={unopt}
      className={`object-cover ${className}`}
    />
  );
}
