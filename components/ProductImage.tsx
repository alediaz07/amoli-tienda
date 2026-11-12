import Image from "next/image";
import { Star } from "./ui";

/** Imagen de producto: archivo, data-URL subida desde admin, o placeholder "ph:#hex". */
export function ProductImage({
  src,
  alt,
  sizes = "(max-width:768px) 50vw, 25vw",
  priority = false,
  className = "",
}: {
  src?: string;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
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
  const unopt = src.startsWith("data:") || src.startsWith("blob:");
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
