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
  eager = false,
  onLoad,
  nextSrc,
  thumbnailOnly = false,
}: {
  src?: string;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  /** Large gallery images must never select the thumbnail. */
  fullQuality?: boolean;
  galleryPreview?: boolean;
  eager?: boolean;
  onLoad?: () => void;
  nextSrc?: string;
  /** Small gallery navigation buttons never request a full-size original. */
  thumbnailOnly?: boolean;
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
    const srcSet = thumbnailOnly && storage ? undefined : preview?.srcSet ?? (fullQuality ? undefined : storage?.srcSet);
    const imageSrc = thumbnailOnly && storage ? storage.thumb : preview?.src ?? src;
    const fallback = storage && imageSrc !== storage.thumb ? storage.thumb : undefined;
    return (
      <ImageLoadFrame key={src} onReady={ready} immediate={priority || eager} fallbackSrc={fallback} fallbackClassName={className}>{(loadProps) => (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        {...loadProps}
        sizes={srcSet ? sizes : undefined}
        srcSet={srcSet}
        src={imageSrc}
        alt={alt}
        loading="eager"
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        className={`amoli-image-reveal absolute inset-0 h-full w-full object-cover ${className}`}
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
      loading="eager"
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      unoptimized={unopt}
      className={`amoli-image-reveal object-cover ${className}`}
    />
    )}</ImageLoadFrame>
  );
}
