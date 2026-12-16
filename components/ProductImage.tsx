"use client";

import { ImageLoadFrame } from "./ImageLoadFrame";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { warmNextPhoto } from "@/lib/photo-prefetch";
import { Star } from "./ui";
import { galleryProductPhoto } from "@/lib/gallery-product-photos";
import { productPhotoSources } from "@/lib/product-photo-sources";

/** Imagen de producto: archivo, data-URL subida desde admin, o placeholder "ph:#hex". */
export function ProductImage({
  src,
  alt,
  sizes = "(max-width:768px) 50vw, 25vw",
  priority = false,
  className = "",
  fullQuality = false,
  galleryPreview = false,
  fit = "cover",
  eager = false,
  onLoad,
  nextSrc,
}: {
  src?: string;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  /** Large gallery images must never select the thumbnail. */
  fullQuality?: boolean;
  galleryPreview?: boolean;
  /** Use contain when the full garment must remain visible inside a shorter frame. */
  fit?: "cover" | "contain";
  eager?: boolean;
  onLoad?: () => void;
  nextSrc?: string;
}) {
  const cancelWarm = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => cancelWarm.current?.(), [src, nextSrc]);
  const ready = (image: HTMLImageElement) => {
    onLoad?.();
    cancelWarm.current?.();
    if (src && nextSrc && galleryPreview) cancelWarm.current = warmNextPhoto(image, src, nextSrc);
  };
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
  const preview = galleryPreview ? galleryProductPhoto(src) : undefined;
  const storage = productPhotoSources(src);
  if (preview || storage) {
    const srcSet = preview?.srcSet ?? (fullQuality ? undefined : storage?.srcSet);
    return (
      <ImageLoadFrame key={src} onReady={ready} immediate={priority || eager}>{(loadProps) => (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        {...loadProps}
        sizes={srcSet ? sizes : undefined}
        srcSet={srcSet}
        src={preview?.src ?? src}
        alt={alt}
        loading={priority || eager ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        className={`amoli-image-reveal absolute inset-0 h-full w-full ${fit === "contain" ? "object-contain" : "object-cover"} ${className}`}
      />
      )}</ImageLoadFrame>
    );
  }
  const unopt = src.startsWith("data:") || src.startsWith("blob:") || fullQuality;
  return (
    <ImageLoadFrame key={src} onReady={ready} immediate={priority || eager}>{(loadProps) => (
    <Image
      {...loadProps}
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      loading={priority || eager ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      unoptimized={unopt}
      className={`amoli-image-reveal ${fit === "contain" ? "object-contain" : "object-cover"} ${className}`}
    />
    )}</ImageLoadFrame>
  );
}
