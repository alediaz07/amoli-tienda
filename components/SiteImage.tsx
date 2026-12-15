"use client";

import { ImageLoadFrame } from "./ImageLoadFrame";
import Image from "next/image";

const DEFAULT_HERO_PATH = "/catalog/portada.webp";
const HERO_BASE = "https://ucdpmpwnvwzujqlhldci.supabase.co/storage/v1/object/public/amoli-product-photos/3e7a1a2f-dccb-4a68-9030-5c3fe8bb514a/portada-b7d9e325";
const HERO_ORIGINAL = HERO_BASE + "-original.jpg";
const HERO_SRC_SET = [
  ...[800, 1440, 2400, 3840].map((width) => `${HERO_BASE}-${width}.webp ${width}w`),
  `${HERO_ORIGINAL} 5464w`,
].join(", ");

/** Imagen de sitio (archivo en /public o foto subida desde el panel como data-URL). */
export function SiteImage({
  src,
  alt,
  sizes = "100vw",
  priority = false,
  className = "",
  style,
}: {
  src: string;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  if (src === DEFAULT_HERO_PATH) {
    return (
      <ImageLoadFrame key={src} immediate={priority}>{(loadProps) => (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        {...loadProps}
        src={HERO_BASE + "-1440.webp"}
        srcSet={HERO_SRC_SET}
        sizes={sizes}
        alt={alt}
        fetchPriority={priority ? "high" : "auto"}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        className={`amoli-image-reveal absolute inset-0 h-full w-full object-cover ${className}`}
        style={{ ...style, ...loadProps.style }}
      />
      )}</ImageLoadFrame>
    );
  }

  return (
    <ImageLoadFrame key={src} immediate={priority}>{(loadProps) => (
    <Image
      {...loadProps}
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized={src.startsWith("data:") || src.startsWith("blob:")}
      className={`amoli-image-reveal object-cover ${className}`}
      style={{ ...style, ...loadProps.style }}
    />
    )}</ImageLoadFrame>
  );
}
